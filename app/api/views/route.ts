// app/api/views/route.ts
// POST { slug } -> registra una visualizzazione e ritorna il totale
// GET  ?slug=   -> ritorna il totale senza contare
import { NextRequest, NextResponse } from "next/server";
import { getViews, recordView, viewKey, viewsEnabled } from "@/src/lib/views";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|curl|wget|python|headless/i;

function cleanSlug(v: unknown): string {
  const s = String(v ?? "").trim();
  if (!s || s.length > 200) return "";
  return viewKey(s);
}

export async function GET(req: NextRequest) {
  if (!viewsEnabled()) return NextResponse.json({ enabled: false, views: null });
  const slug = cleanSlug(req.nextUrl.searchParams.get("slug"));
  if (!slug) return NextResponse.json({ error: "slug mancante" }, { status: 400 });
  try {
    return NextResponse.json({ enabled: true, views: await getViews(slug) });
  } catch {
    return NextResponse.json({ enabled: true, views: null }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  if (!viewsEnabled()) return NextResponse.json({ enabled: false, views: null });

  let body: { slug?: unknown } = {};
  try {
    body = await req.json();
  } catch {}
  const slug = cleanSlug(body.slug);
  if (!slug) return NextResponse.json({ error: "slug mancante" }, { status: 400 });

  const ua = req.headers.get("user-agent") || "";
  try {
    // I bot leggono il totale ma non lo aumentano.
    if (!ua || BOT_RE.test(ua)) {
      return NextResponse.json({ enabled: true, views: await getViews(slug) });
    }
    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "";
    const views = await recordView(slug, `${ip}|${ua}`);
    return NextResponse.json({ enabled: true, views });
  } catch {
    return NextResponse.json({ enabled: true, views: null }, { status: 503 });
  }
}
