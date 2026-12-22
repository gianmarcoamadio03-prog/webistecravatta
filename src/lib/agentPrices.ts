// src/lib/agentPrices.ts
// Confronto prezzi tra agent.
// Il prezzo in yuan è lo stesso per tutti: cambia solo il cambio CNY→EUR che ogni
// agent applica. Lo esprimiamo come ricarico sul cambio ufficiale (BCE), così i
// prezzi seguono da soli l'andamento del cambio.
//
// Misurati il 22/12/2026 con lo stesso articolo da ¥100 (cambio BCE 0,13931):
//   VigorBuy €14,93 · USFans €15,75 · BBDBuy €15,75 · BoonBuy €16,03
//
// Per correggerli senza toccare il codice, su Vercel/.env.local:
//   AGENT_PRICE_MARKUPS="vigorbuy=1.0717,usfans=1.1306,bbdbuy=1.1306,boonbuy=1.1507"

import { CNY_TO_EUR } from "@/src/lib/currency";

export type AgentKey = "vigorbuy" | "boonbuy" | "usfans" | "bbdbuy";

const DEFAULT_MARKUPS: Record<AgentKey, number> = {
  vigorbuy: 1.0717, // 14,93 / 13,931
  usfans: 1.1306, //   15,75 / 13,931
  bbdbuy: 1.1306, //   15,75 / 13,931
  boonbuy: 1.1507, //  16,03 / 13,931
};

function markups(): Record<AgentKey, number> {
  const out = { ...DEFAULT_MARKUPS };
  const raw = process.env.AGENT_PRICE_MARKUPS || "";
  for (const part of raw.split(/[,;]+/)) {
    const [k, v] = part.split("=").map((x) => x?.trim().toLowerCase());
    const n = Number(v);
    if (k && k in out && Number.isFinite(n) && n > 0.5 && n < 2) out[k as AgentKey] = n;
  }
  return out;
}

/** Cambio ufficiale CNY→EUR (BCE via frankfurter.dev), aggiornato ogni 12 ore. */
export async function getMarketCnyEur(): Promise<number> {
  const fixed = Number(process.env.CNY_EUR_RATE);
  if (Number.isFinite(fixed) && fixed > 0) return fixed;
  try {
    const res = await fetch("https://api.frankfurter.dev/v1/latest?from=CNY&to=EUR", {
      next: { revalidate: 43200 },
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const j: any = await res.json();
      const r = Number(j?.rates?.EUR);
      if (Number.isFinite(r) && r > 0.05 && r < 0.5) return r;
    }
  } catch {}
  return CNY_TO_EUR;
}

/** Prezzo dell'articolo (spedizione esclusa) su ogni agent, in euro. */
export function agentPricesEur(cny: number, marketRate: number): Record<AgentKey, number> {
  const m = markups();
  const out = {} as Record<AgentKey, number>;
  for (const k of Object.keys(m) as AgentKey[]) {
    out[k] = Math.round(cny * marketRate * m[k] * 100) / 100;
  }
  return out;
}
