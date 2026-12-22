// app/spreadsheet/page.tsx
import SpreadsheetClient from "./SpreadsheetClient";
import { getSpreadsheetPage } from "@/data/itemsFromSheet";
import { viewsEnabled } from "@/src/lib/views";
import { redirect } from "next/navigation";

// FIX: era 60 — allineato con TTL cache (300s)
export const revalidate = 300;
export const runtime = "nodejs";

type RawSearchParams = Record<string, string | string[] | undefined>;

type SheetItem = {
  id?: string;
  slug?: string;
  title?: string;
  brand?: string;
  category?: string;
  seller?: string;
  images?: string[];
  cover?: string;
  source_url?: string;
  price_eur?: number | null;
  tags?: string[];
  [key: string]: any;
};

const PAGE_SIZE = 54;

function cleanStr(v: any) {
  if (Array.isArray(v)) v = v[0];
  return (v ?? "").toString().trim();
}

function cleanFilter(v: any) {
  const s = cleanStr(v);
  return s ? s : "all";
}

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

function cleanSeed(v: string) {
  return (v || "").trim().slice(0, 64);
}

async function unwrapSearchParams(sp?: Promise<RawSearchParams>): Promise<RawSearchParams> {
  if (!sp) return {};
  return await sp;
}

export default async function Page({
  searchParams,
}: {
  searchParams?: Promise<RawSearchParams>;
}) {
  const sp = await unwrapSearchParams(searchParams);

  // La spreadsheet è sempre mescolata a caso: l'ordine si cambia con "Ordina".
  const order: "default" | "random" = "random";

  const q        = cleanStr(sp.q);
  const seller   = cleanFilter(sp.seller);
  const brand    = cleanFilter(sp.brand);
  const category = cleanFilter(sp.category);

  const pageRaw       = parseInt(cleanStr(sp.page) || "1", 10);
  const requestedPage = Number.isFinite(pageRaw) ? pageRaw : 1;
  let   shuffle       = cleanSeed(cleanStr(sp.shuffle));

  if (order === "random" && !shuffle) {
    shuffle = Date.now().toString(36);
    const params = new URLSearchParams();
    params.set("order", "random");
    params.set("shuffle", shuffle);
    if (requestedPage > 1)              params.set("page", String(requestedPage));
    if (q)                              params.set("q", q);
    if (seller   && seller   !== "all") params.set("seller", seller);
    if (brand    && brand    !== "all") params.set("brand", brand);
    if (category && category !== "all") params.set("category", category);
    redirect(`/spreadsheet?${params.toString()}`);
  }

  try {
    const res = await getSpreadsheetPage(requestedPage, PAGE_SIZE, {
      q, seller, brand, category, order,
      seed: order === "random" ? shuffle : undefined,
      sortByViews: viewsEnabled() && cleanStr(sp.sort) === "views",
      sortByName: cleanStr(sp.sort) === "name_asc" ? "asc" : cleanStr(sp.sort) === "name_desc" ? "desc" : undefined,
    });

    const page = clamp(res.page, 1, res.totalPages);

    return (
      <main className="ss-page">
        <SpreadsheetClient
          items={res.items as SheetItem[]}
          page={page}
          totalPages={res.totalPages}
          totalItems={res.totalItems}
          pageSize={PAGE_SIZE}
          facets={res.facets}
          initialFilters={{ q, seller, brand, category, order }}
          viewsEnabled={viewsEnabled()}
        />
      </main>
    );
  } catch (err: any) {
    const msg    = String(err?.message || "");
    const status = (err && (err.status || err.code)) ?? "";
    const isQuota =
      status === 429 ||
      msg.toLowerCase().includes("resource has been exhausted") ||
      msg.toLowerCase().includes("quota");

    return (
      <main className="ss-page" style={{ padding: 24 }}>
        <div style={{ maxWidth: 720, margin: "0 auto", borderRadius: 20, border: "1px solid rgba(255,255,255,0.10)", background: "rgba(255,255,255,0.04)", padding: 20 }}>
          <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>
            {isQuota ? "Spreadsheet temporaneamente occupato" : "Errore nel caricamento"}
          </div>
          <div style={{ opacity: 0.75, lineHeight: 1.5 }}>
            {isQuota
              ? "Il server ha raggiunto un limite di richieste verso Google Sheets. Riprova tra 30–60 secondi."
              : "Si è verificato un errore durante il caricamento della pagina."}
          </div>
          {msg ? <div style={{ marginTop: 14, opacity: 0.55, fontSize: 12 }}>Dettaglio: {msg}</div> : null}
        </div>
      </main>
    );
  }
}