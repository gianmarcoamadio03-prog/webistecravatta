// data/homeData.ts
// Dati per la home "Vetrina": articoli più visti + numeri veri dallo Sheet.
import { getSpreadsheetPage, getItemsHead, type SheetItem } from "@/data/itemsFromSheet";
import { viewsEnabled } from "@/src/lib/views";
import { toProxyIfNeeded } from "@/src/lib/imgProxy";

export type ShowcaseCard = {
  slug: string;
  title: string;
  seller: string;
  cover: string;
  priceEur: number | null;
  views: number | null;
};

export type HomeData = {
  cards: ShowcaseCard[];
  /** true = ordinati per visualizzazioni reali; false = selezione "WEEKLY BEST" / prime righe. */
  byViews: boolean;
  totalItems: number;
  totalSellers: number;
};

const SHOWCASE_TAGS = (process.env.HOME_SHOWCASE_TAGS || process.env.HOME_SHOWCASE_TAG || "WEEKLY BEST")
  .split(/[,;|]+/g)
  .map((x) => x.trim().toLowerCase().replace(/\s+/g, "_"))
  .filter(Boolean);

function toCard(it: SheetItem): ShowcaseCard | null {
  const raw = String(it.cover || it.images?.[0] || "").trim();
  const slug = String(it.slug || "").trim();
  if (!raw || !slug) return null;
  return {
    slug,
    title: String(it.title || "").trim() || "Articolo",
    seller: String(it.seller || "").trim(),
    cover: toProxyIfNeeded(raw, "small"),
    priceEur: typeof it.price_eur === "number" && Number.isFinite(it.price_eur) ? it.price_eur : null,
    views: typeof it.views === "number" ? it.views : null,
  };
}

export async function getHomeData(limit = 9): Promise<HomeData> {
  let totalItems = 0;
  let totalSellers = 0;
  let cards: ShowcaseCard[] = [];
  let byViews = false;

  try {
    const useViews = viewsEnabled();
    const res = await getSpreadsheetPage(1, limit * 2, { order: "default", sortByViews: useViews });
    totalItems = res.totalItems;
    totalSellers = res.facets.sellers.length;

    if (useViews) {
      const withViews = res.items.filter((it) => (it.views ?? 0) > 0);
      // Usa i "più visti" solo se ci sono abbastanza dati reali.
      if (withViews.length >= Math.min(6, limit)) {
        cards = withViews.map(toCard).filter(Boolean) as ShowcaseCard[];
        byViews = true;
      }
    }
  } catch (e) {
    console.error("[homeData] getSpreadsheetPage failed:", e);
  }

  if (!cards.length) {
    try {
      const head = await getItemsHead(Math.max(limit * 8, 120));
      const tagged = head.filter((it) =>
        (it.tags || []).some((t) => SHOWCASE_TAGS.includes(String(t).trim().toLowerCase().replace(/\s+/g, "_")))
      );
      const pool = tagged.length >= Math.min(6, limit) ? tagged : head;
      cards = pool.map(toCard).filter(Boolean) as ShowcaseCard[];
    } catch (e) {
      console.error("[homeData] getItemsHead failed:", e);
    }
  }

  return { cards: cards.slice(0, limit), byViews, totalItems, totalSellers };
}

/* ---------------- 02 · carte dei seller ---------------- */

export type SellerCardData = {
  name: string;
  sheetSeller: string;
  officialUrl: string;
  brands: string[];
  categories: string[];
  itemCount: number;
  cover: string;
};

async function mapLimit<T, R>(arr: T[], limit: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(arr.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, arr.length) }, async () => {
    while (i < arr.length) {
      const k = i++;
      out[k] = await fn(arr[k]);
    }
  });
  await Promise.all(workers);
  return out;
}

/**
 * Seller per il mazzo di carte: dalla directory (brand, store) + spreadsheet
 * (numero di articoli, categorie, foto di copertina). Ordinati per articoli.
 */
export async function getSellerCards(
  directory: { name: string; spreadsheetSeller: string; officialUrl: string; brands: string[] }[],
  limit = 12
): Promise<SellerCardData[]> {
  type Base = { name: string; sheetSeller: string; officialUrl: string; brands: string[] };
  const base: Base[] = [];
  const seen = new Set<string>();
  for (const d of directory) {
    const key = (d.spreadsheetSeller || d.name).trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    base.push({ name: d.name, sheetSeller: d.spreadsheetSeller || d.name, officialUrl: d.officialUrl, brands: d.brands });
  }
  // senza directory: usa i seller della spreadsheet
  if (!base.length) {
    try {
      const res = await getSpreadsheetPage(1, 1, { order: "default" });
      for (const s of res.facets.sellers) base.push({ name: s, sheetSeller: s, officialUrl: "", brands: [] });
    } catch {}
  }

  const cards = await mapLimit(base.slice(0, 40), 6, async (b): Promise<SellerCardData> => {
    try {
      const res = await getSpreadsheetPage(1, 4, { order: "default", seller: b.sheetSeller });
      const raw = res.items.map((it) => String(it.cover || it.images?.[0] || "").trim()).find(Boolean) || "";
      return {
        ...b,
        brands: b.brands.length ? b.brands : res.facets.brands.slice(0, 6),
        categories: res.facets.categories,
        itemCount: res.totalItems,
        cover: raw ? toProxyIfNeeded(raw, "small") : "",
      };
    } catch {
      return { ...b, categories: [], itemCount: 0, cover: "" };
    }
  });

  // prima chi ha più articoli nella spreadsheet, a parità chi copre più brand
  return cards.sort((a, b) => b.itemCount - a.itemCount || b.brands.length - a.brands.length).slice(0, limit);
}
