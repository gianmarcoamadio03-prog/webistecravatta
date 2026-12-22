// src/lib/views.ts
// Contatore visualizzazioni per articolo, salvato su Upstash Redis (REST API, nessuna dipendenza).
//
// Variabili d'ambiente (le crea Vercel quando colleghi Upstash dal Marketplace):
//   KV_REST_API_URL + KV_REST_API_TOKEN   oppure   UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
// Se mancano, il contatore è disattivato e il sito funziona come prima.
//
// Struttura dati:
//   ZSET  views:items           -> membro = slug normalizzato, punteggio = visualizzazioni
//   KEY   views:seen:<hash>     -> blocca lo stesso visitatore sullo stesso articolo per VIEW_DEDUP_SECONDS
import "server-only";
import { createHash } from "node:crypto";
import { normalizeSlug } from "./slug";

const REST_URL = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
const REST_TOKEN = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
const ZSET_KEY = (process.env.VIEWS_KEY || "views:items").trim();
const DEDUP_SECONDS = Math.max(60, Number(process.env.VIEW_DEDUP_SECONDS || "21600") || 21600); // 6 ore
const SCORES_TTL_MS = 60_000;

export function viewsEnabled(): boolean {
  return Boolean(REST_URL && REST_TOKEN);
}

export function viewKey(slug: string): string {
  return normalizeSlug(String(slug || "")).slice(0, 160);
}

type RedisCmd = (string | number)[];

async function pipeline(cmds: RedisCmd[]): Promise<unknown[]> {
  const res = await fetch(`${REST_URL}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${REST_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Redis HTTP ${res.status}`);
  const data = (await res.json()) as { result?: unknown; error?: string }[];
  return data.map((d) => {
    if (d?.error) throw new Error(d.error);
    return d?.result;
  });
}

function toNum(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : 0;
}

/**
 * Registra una visualizzazione. Lo stesso visitatore (IP + browser) conta
 * al massimo una volta per articolo ogni DEDUP_SECONDS.
 * Ritorna il totale aggiornato, oppure null se il contatore è disattivato.
 */
export async function recordView(slug: string, visitorFingerprint: string): Promise<number | null> {
  if (!viewsEnabled()) return null;
  const member = viewKey(slug);
  if (!member) return null;

  const hash = createHash("sha256").update(`${visitorFingerprint}|${member}`).digest("hex").slice(0, 32);
  const [setResult] = await pipeline([["SET", `views:seen:${hash}`, "1", "NX", "EX", DEDUP_SECONDS]]);

  if (setResult === "OK") {
    const [score] = await pipeline([["ZINCRBY", ZSET_KEY, 1, member]]);
    invalidateScores();
    return toNum(score);
  }
  const [score] = await pipeline([["ZSCORE", ZSET_KEY, member]]);
  return toNum(score);
}

export async function getViews(slug: string): Promise<number | null> {
  if (!viewsEnabled()) return null;
  const member = viewKey(slug);
  if (!member) return 0;
  const [score] = await pipeline([["ZSCORE", ZSET_KEY, member]]);
  return toNum(score);
}

/* ---- tutte le visualizzazioni (per l'ordinamento "Più visti"), cache 60s ---- */

type ScoresCache = { at: number; data: Map<string, number> };
const g = globalThis as unknown as { __CRAVATTA_VIEWS?: ScoresCache | null };

function invalidateScores() {
  g.__CRAVATTA_VIEWS = null;
}

export async function getAllViewScores(): Promise<Map<string, number>> {
  if (!viewsEnabled()) return new Map();
  const c = g.__CRAVATTA_VIEWS;
  if (c && Date.now() - c.at < SCORES_TTL_MS) return c.data;

  try {
    const [flat] = await pipeline([["ZRANGE", ZSET_KEY, 0, -1, "WITHSCORES"]]);
    const arr = Array.isArray(flat) ? flat : [];
    const map = new Map<string, number>();
    for (let i = 0; i + 1 < arr.length; i += 2) map.set(String(arr[i]), toNum(arr[i + 1]));
    g.__CRAVATTA_VIEWS = { at: Date.now(), data: map };
    return map;
  } catch {
    return c?.data ?? new Map();
  }
}
