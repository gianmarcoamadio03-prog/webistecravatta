"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toUsFansProductUrl } from "../../data/affiliate";
import { imgProxy, type ImgSize } from "@/src/lib/imgProxy";
import { toggleFavorite, isFavorite, getFavoritesCount, subscribeFavorites } from "@/src/lib/favorites";
import { getPrimaryAgentHref } from "@/src/lib/agents";
import FilterDropdown from "@/components/FilterDropdown";
import HomeButton from "@/components/HomeButton";
import { cardAccentStyle } from "@/src/lib/cardAccent";

type SheetItemLite = {
  id?: string;
  slug?: string;
  title?: string;
  brand?: string;
  category?: string;
  seller?: string;
  cover?: string;
  source_url?: string;
  price_eur?: number | null;
  rowNumber?: number;
  [key: string]: any;
};

type SortMode = "default" | "price_desc" | "price_asc" | "views" | "name_asc" | "name_desc";
type PickerKind = "sort" | "seller" | "brand" | "category";

function norm(s: string) {
  return (s ?? "")
    .toString()
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function cleanFilter(v: any) {
  const s = (v ?? "").toString().trim();
  return s ? s : "all";
}

function normalizeSlug(s: string) {
  return norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function isValidUrl(v: any) {
  return typeof v === "string" && /^https?:\/\//i.test(v.trim());
}

function isVigorBuyUrl(v: any) {
  if (!isValidUrl(v)) return false;

  try {
    const host = new URL(String(v).trim()).hostname.toLowerCase();

    return (
      host === "vigorbuy.cc" ||
      host === "vigorbuy.com" ||
      host.endsWith(".vigorbuy.com")
    );
  } catch {
    return false;
  }
}

function pickTitle(x: SheetItemLite) {
  return x?.title?.trim() ? x.title.trim() : "Articolo";
}

function pickCover(x: SheetItemLite) {
  const explicit = (x.cover ?? (x as any).img1 ?? "").toString().trim();
  return explicit || "";
}

function findFirstSourceUrl(item: SheetItemLite) {
  if (isValidUrl(item?.source_url)) return item.source_url!.trim();

  for (const [, v] of Object.entries(item)) {
    if (!isValidUrl(v)) continue;
    const s = (v as string).toLowerCase();
    if (s.includes("taobao.com") || s.includes("tmall.com") || s.includes("weidian.com")) {
      return (v as string).trim();
    }
  }
  return "";
}

function getDirectAgentUrl(item: SheetItemLite, agent: "usfans" | "mulebuy") {
  const keys =
    agent === "usfans"
      ? ["usfans", "usfansLink", "usfans_link", "usfansUrl", "usfans_url"]
      : ["mulebuy", "mulebuyLink", "mulebuy_link", "mulebuyUrl", "mulebuy_url"];

  const domainCheck =
    agent === "usfans" ? (s: string) => s.includes("usfans.com") : (s: string) => s.includes("mulebuy.com");

  for (const k of keys) {
    const v = (item as any)?.[k];
    if (!isValidUrl(v)) continue;
    const s = (v as string).toLowerCase();
    if (domainCheck(s)) return (v as string).trim();
  }

  for (const [, v] of Object.entries(item)) {
    if (!isValidUrl(v)) continue;
    const s = (v as string).toLowerCase();
    if (domainCheck(s)) return (v as string).trim();
  }

  return "";
}

function buildUsFansLink(item: SheetItemLite) {
  const direct = getDirectAgentUrl(item, "usfans");
  if (direct) return direct;

  const source = findFirstSourceUrl(item);
  if (!source) return "";

  return toUsFansProductUrl(source) ?? "";
}

function buildVigorBuyLink(item: SheetItemLite) {
  const source = findFirstSourceUrl(item);

  if (!source) return "";

  // Lo scraper salva già il link ufficiale VigorBuy in source_url.
  // NON riconvertiamo più il prodotto tramite MuleBuy.
  return isVigorBuyUrl(source) ? source : "";
}

function formatEur(n: number) {
  return `${n.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}

function isYupooUrl(raw: string) {
  try {
    const u = new URL(raw);
    return u.hostname.toLowerCase().includes("yupoo.com");
  } catch {
    return raw.toLowerCase().includes("yupoo.com");
  }
}

function forceApiImgSize(raw: string, size: ImgSize = "small") {
  const s = (raw ?? "").trim();
  if (!s) return "";
  if (!s.includes("/api/img?url=")) return s;

  try {
    const base = s.startsWith("http") ? undefined : "http://localhost";
    const u = new URL(s, base);
    if (u.pathname.endsWith("/api/img")) {
      u.searchParams.set("size", size);
      if (!s.startsWith("http")) return `${u.pathname}?${u.searchParams.toString()}`;
      return u.toString();
    }
    return s;
  } catch {
    if (!s.includes("size=")) return `${s}${s.includes("?") ? "&" : "?"}size=${size}`;
    return s;
  }
}

function coverSrc(raw: string, size: ImgSize = "small") {
  const s = (raw ?? "").trim();
  if (!s) return "";
  if (s.startsWith("data:")) return s;

  if (s.includes("/api/img?url=")) return forceApiImgSize(s, size);
  if (isYupooUrl(s)) return imgProxy(s, size);
  return s;
}

function makeShuffleSeed() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

const chipBase =
  "inline-flex items-center justify-center h-8 sm:h-7 px-3 sm:px-2.5 rounded-full border border-white/10 bg-white/[0.04] hover:bg-white/[0.07] text-[12px] sm:text-[11px] text-white/80 transition whitespace-nowrap";

function FilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <button type="button" onClick={onClear} className={chipBase} title="Rimuovi filtro">
      <span className="whitespace-nowrap">{label}</span>
      <span className="ml-1 text-white/45 hover:text-white/80">×</span>
    </button>
  );
}

function AgentButton({
  href,
  label,
  accent = false,
}: {
  href?: string;
  label: string;
  accent?: boolean;
}) {
  const disabled = !href;

  return (
    <a
      href={disabled ? undefined : href}
      target={disabled ? undefined : "_blank"}
      rel={disabled ? undefined : "nofollow noreferrer"}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      onClick={(e) => e.stopPropagation()}
      className={[
        "inline-flex items-center justify-center h-9 px-3 rounded-full text-xs font-semibold border transition",
        disabled
          ? "opacity-40 cursor-not-allowed border-white/10 bg-white/5"
          : accent
          ? "border-white/15 bg-gradient-to-r from-violet-300/90 to-emerald-200/90 text-black hover:brightness-105"
          : "border-white/15 bg-white/10 text-white/90 hover:bg-white/12 hover:border-white/25",
      ].join(" ")}
      title={disabled ? "Link non disponibile" : label}
    >
      {label}
    </a>
  );
}

function ShuffleIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none">
      <path d="M3 7h4.5c1.2 0 2.3.5 3.1 1.3l2.1 2.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 17h4.5c1.2 0 2.3-.5 3.1-1.3l2.1-2.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 7h3.5c.6 0 1.1.2 1.5.6L21 9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M21 9.5V6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M21 9.5h-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 17h3.5c.6 0 1.1.2 1.5-.6L21 14.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M21 14.5V18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M21 14.5h-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const FI = { viewBox: "0 0 24 24", fill: "none", className: "h-[17px] w-[17px]", "aria-hidden": true } as const;
const FS = { stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const SortIcon = () => (
  <svg {...FI}><path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3" {...FS} /></svg>
);
const StoreIcon = () => (
  <svg {...FI}><path d="M4 9.5 5.5 4.5h13L20 9.5M4 9.5c0 1.4 1.1 2.5 2.5 2.5S9 10.9 9 9.5c0 1.4 1.1 2.5 2.5 2.5h1c1.4 0 2.5-1.1 2.5-2.5 0 1.4 1.1 2.5 2.5 2.5S20 10.9 20 9.5M5.5 12v7.5h13V12M10 19.5v-4h4v4" {...FS} /></svg>
);
const TagIcon = () => (
  <svg {...FI}><path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1l8 8a1.4 1.4 0 0 1 0 2l-7 7a1.4 1.4 0 0 1-2 0z" {...FS} /><circle cx="8" cy="8" r="1.4" fill="currentColor" /></svg>
);
const GridIcon = () => (
  <svg {...FI}><rect x="4" y="4" width="6.5" height="6.5" rx="1.6" {...FS} /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6" {...FS} /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6" {...FS} /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6" {...FS} /></svg>
);
const ResetIcon = ({ className = "h-[17px] w-[17px]" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v3.7h3.7" {...FS} /></svg>
);


/* Bordo sfumato viola→smeraldo per il pulsante Shuffle */
const SHUFFLE_STYLE: CSSProperties = {
  background:
    "linear-gradient(180deg, rgba(24,22,32,0.96), rgba(12,12,16,0.96)) padding-box, linear-gradient(110deg, #c4b5fd, #a78bfa 35%, #6ee7b7) border-box",
  border: "1px solid transparent",
};

function ChevronDown({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
      <path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function HeartIcon({ filled, className = "h-4 w-4" }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? "currentColor" : "none"} aria-hidden="true">
      <path
        d="M12 20.5s-7.5-4.6-9.8-9.1C.6 8 2 4.7 5.2 3.7 7.6 3 9.9 4 12 6.4 14.1 4 16.4 3 18.8 3.7c3.2 1 4.6 4.3 3 7.7-2.3 4.5-9.8 9.1-9.8 9.1z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function SpreadsheetClient({
  items,
  page,
  totalPages,
  totalItems,
  pageSize,
  facets,
  initialFilters,
  viewsEnabled = false,
}: {
  items: SheetItemLite[];
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  facets: { brands: string[]; categories: string[]; sellers: string[] };
  initialFilters: {
    q: string;
    brand: string;
    category: string;
    seller: string;
    order: "default" | "random";
  };
  viewsEnabled?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [q, setQ] = useState(initialFilters?.q ?? "");
  const [sellerFilter, setSellerFilter] = useState<string>(cleanFilter(initialFilters?.seller));
  const [brandFilter, setBrandFilter] = useState<string>(cleanFilter(initialFilters?.brand));
  const [categoryFilter, setCategoryFilter] = useState<string>(cleanFilter(initialFilters?.category));
  const [sortMode, setSortMode] = useState<SortMode>(() => {
  const s = searchParams?.get("sort");
  return s === "price_desc" || s === "price_asc" || s === "views" || s === "name_asc" || s === "name_desc" ? s : "default";
});
  const [showTop, setShowTop] = useState(false);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState<PickerKind | null>(null);

  // Ingresso morbido quando si arriva dalla vetrina della home (swipe).
  const rootRef = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    try {
      if (sessionStorage.getItem("cc_swipe_to_sheet") === "1") {
        sessionStorage.removeItem("cc_swipe_to_sheet");
        rootRef.current?.classList.add("cc-sheet-in");
      }
    } catch {}
  }, []);
  const [pickerQuery, setPickerQuery] = useState("");

  const [favCount, setFavCount] = useState(0);
  const [, setFavTick] = useState(0);

  useEffect(() => {
    setFavCount(getFavoritesCount());
    const unsub = subscribeFavorites((list) => {
      setFavCount(list.length);
      setFavTick((n) => n + 1);
    });
    return unsub;
  }, []);

  const order: "default" | "random" = "random";
  const shuffleKey = searchParams?.get("shuffle") ?? "";

  const composingRef = useRef(false);
  const ignoreNextChangeRef = useRef(false);
  const pendingQRef = useRef<string | null>(null);
  const lastEditAtRef = useRef(0);

  const qTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function buildHref(nextPage: number, next?: Partial<{ q: string; seller: string; brand: string; category: string; sort: SortMode }>) {
    const params = new URLSearchParams();

    const qv   = (next?.q        ?? q).trim();
    const sv   = (next?.seller   ?? sellerFilter).trim();
    const bv   = (next?.brand    ?? brandFilter).trim();
    const cv   = (next?.category ?? categoryFilter).trim();
    const sort = next?.sort ?? sortMode;

    if (nextPage > 1) params.set("page", String(nextPage));

    if (order === "default") params.set("order", "default");
    else {
      params.set("order", "random");
      params.set("shuffle", shuffleKey || makeShuffleSeed());
    }

    if (qv) params.set("q", qv);
    if (sv && sv !== "all") params.set("seller", sv);
    if (bv && bv !== "all") params.set("brand", bv);
    if (cv && cv !== "all") params.set("category", cv);
    if (sort !== "default") params.set("sort", sort);

    const qs = params.toString();
    return qs ? `/spreadsheet?${qs}` : "/spreadsheet";
  }

  function go(
    nextPage: number,
    next?: Partial<{ q: string; seller: string; brand: string; category: string; sort: SortMode }>,
    mode: "push" | "replace" = "push"
  ) {
    const href = buildHref(nextPage, next);
    if (mode === "replace") router.replace(href);
    else router.push(href);
  }

  function clearQuery() {
    if (qTimer.current) clearTimeout(qTimer.current);
    qTimer.current = null;
    setQ("");
    go(1, { q: "" }, "replace");
  }

  function scheduleSearch(nextQ: string) {
    if (composingRef.current) {
      pendingQRef.current = nextQ;
      return;
    }

    if (qTimer.current) clearTimeout(qTimer.current);
    qTimer.current = setTimeout(() => {
      go(1, { q: nextQ }, "replace");
    }, 350);
  }

  function resetFiltersKeepOrder(mode: "push" | "replace" = "replace") {
    if (qTimer.current) clearTimeout(qTimer.current);
    qTimer.current = null;

    setQ("");
    setSellerFilter("all");
    setBrandFilter("all");
    setCategoryFilter("all");
    setSortMode("default");

    const params = new URLSearchParams();
    if (order === "default") {
      params.set("order", "default");
    } else {
      params.set("order", "random");
      params.set("shuffle", shuffleKey || makeShuffleSeed());
    }

    const qs = params.toString();
    const href = qs ? `/spreadsheet?${qs}` : "/spreadsheet";
    if (mode === "replace") router.replace(href);
    else router.push(href);
  }

  useEffect(() => {
    if (order === "random" && !shuffleKey) {
      const params = new URLSearchParams(searchParams?.toString() ?? "");
      params.set("order", "random");
      params.set("shuffle", makeShuffleSeed());
      router.replace(`/spreadsheet?${params.toString()}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, shuffleKey]);

  useEffect(() => {
    const now = Date.now();
    const isFocused = typeof document !== "undefined" && document.activeElement === inputRef.current;
    const recentlyEdited = now - lastEditAtRef.current < 900;

    if (!(isFocused && recentlyEdited)) {
      setQ(initialFilters?.q ?? "");
    }

    setSellerFilter(cleanFilter(initialFilters?.seller));
    setBrandFilter(cleanFilter(initialFilters?.brand));
    setCategoryFilter(cleanFilter(initialFilters?.category));
  }, [initialFilters?.q, initialFilters?.seller, initialFilters?.brand, initialFilters?.category]);

  useEffect(() => {
    if (!pickerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [pickerOpen]);

  const backQS = searchParams?.toString() ?? "";
  const backParam = backQS ? `?back=${encodeURIComponent(backQS)}` : "";
  function itemHref(slug: string) {
    return `/item/${encodeURIComponent(slug)}${backParam}`;
  }

  const baseList = useMemo(() => {
    return (items ?? []).map((it, idx) => {
      const title = pickTitle(it);
      const base = normalizeSlug(it.slug ?? it.id ?? title ?? String(idx));
      const cover = pickCover(it);

      const usfans = buildUsFansLink(it);
      // Link dal foglio (colonna R); fallback sulla logica precedente per righe vecchie.
      const vigorbuy = getPrimaryAgentHref(it) || buildVigorBuyLink(it);

      const priceRaw = (it as any)?.price_eur;
      const price = typeof priceRaw === "number" && Number.isFinite(priceRaw) ? priceRaw : null;

      return {
        idx,
        title,
        baseSlug: base || String(idx),
        cover,
        seller: (it.seller ?? "").trim(),
        brand: ((it as any)?.brand ?? "").toString().trim(),
        category: (it.category ?? "").trim(),
        price,
        usfans,
        vigorbuy,
        views: typeof (it as any)?.views === "number" ? ((it as any).views as number) : null,
      };
    });
  }, [items]);

  const normalized = useMemo(() => {
    const count = new Map<string, number>();
    for (const x of baseList) count.set(x.baseSlug, (count.get(x.baseSlug) ?? 0) + 1);

    return baseList.map((x) => {
      const dup = (count.get(x.baseSlug) ?? 0) > 1;
      const slug = dup ? `${x.baseSlug}-${x.idx}` : x.baseSlug;
      return { ...x, slug };
    });
  }, [baseList]);

  const sellers = useMemo(() => facets?.sellers ?? [], [facets?.sellers]);
  const brands = useMemo(() => facets?.brands ?? [], [facets?.brands]);
  const categories = useMemo(() => facets?.categories ?? [], [facets?.categories]);

  const filtered = useMemo(() => {
    let out = normalized;

    // "Più visti" arriva già ordinato dal server (ordine globale).
    if (sortMode === "price_desc" || sortMode === "price_asc") {
      out = [...out].sort((a, b) => {
        const pa = a.price;
        const pb = b.price;
        if (pa == null && pb == null) return 0;
        if (pa == null) return 1;
        if (pb == null) return -1;
        return sortMode === "price_desc" ? pb - pa : pa - pb;
      });
    }

    return out;
  }, [normalized, sortMode]);

  const activeFilterCount =
    (sellerFilter !== "all" ? 1 : 0) +
    (brandFilter !== "all" ? 1 : 0) +
    (categoryFilter !== "all" ? 1 : 0) +
    (sortMode !== "default" ? 1 : 0);

  const hasFilters =
    q.trim().length > 0 ||
    sellerFilter !== "all" ||
    brandFilter !== "all" ||
    categoryFilter !== "all" ||
    sortMode !== "default";

  const sortLabel =
    sortMode === "price_desc"
      ? "Prezzo decrescente"
      : sortMode === "price_asc"
        ? "Prezzo crescente"
        : sortMode === "views"
          ? "Più visti"
          : sortMode === "name_asc"
            ? "Nome A → Z"
            : sortMode === "name_desc"
              ? "Nome Z → A"
              : "";

  const container = "mx-auto w-full max-w-[1700px] px-4 sm:px-5";

  function shuffleNow() {
    const params = new URLSearchParams();
    params.set("order", "random");
    params.set("shuffle", makeShuffleSeed());

    const qv = (q ?? "").trim();
    const sv = (sellerFilter ?? "").trim();
    const bv = (brandFilter ?? "").trim();
    const cv = (categoryFilter ?? "").trim();

    if (qv) params.set("q", qv);
    if (sv && sv !== "all") params.set("seller", sv);
    if (bv && bv !== "all") params.set("brand", bv);
    if (cv && cv !== "all") params.set("category", cv);

    router.push(`/spreadsheet?${params.toString()}`);
  }

  function resetAll() {
    if (qTimer.current) clearTimeout(qTimer.current);
    qTimer.current = null;

    setQ("");
    setSellerFilter("all");
    setBrandFilter("all");
    setCategoryFilter("all");
    setSortMode("default");

    const seed = makeShuffleSeed();
    router.push(`/spreadsheet?order=random&shuffle=${seed}`);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !(e.metaKey || e.ctrlKey || e.altKey)) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 800);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const hrefBase = {
    q:        q.trim(),
    seller:   sellerFilter,
    brand:    brandFilter,
    category: categoryFilter,
    sort:     sortMode,
  };

  const prevHref = page > 1 ? buildHref(page - 1, hrefBase) : null;
  const nextHref = page < totalPages ? buildHref(page + 1, hrefBase) : null;

  const totalLabel = hasFilters ? "Risultati" : "Totale";

  const btnCompact =
    "h-9 px-3 rounded-full border border-white/10 bg-white/5 hover:bg-white/8 text-[12px] text-white/85 transition leading-none whitespace-nowrap";

  const noResults = filtered.length === 0;

  const shufflePrimaryClass = [
    "group relative h-10 px-4 rounded-full inline-flex items-center justify-center gap-2",
    "text-[13px] font-semibold tracking-[0.01em] text-white",
    "shadow-[0_10px_40px_rgba(167,139,250,0.22),inset_0_1px_0_rgba(255,255,255,0.08)]",
    "hover:shadow-[0_14px_50px_rgba(110,231,183,0.28),inset_0_1px_0_rgba(255,255,255,0.12)]",
    "hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.98]",
    "transition duration-200 whitespace-nowrap",
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/50",
  ].join(" ");

  const favoritesPillClass = [
    "group h-10 pl-1.5 pr-4 rounded-full inline-flex items-center justify-center gap-2.5",
    "border border-white/10 bg-white/[0.04] hover:bg-white/[0.07] hover:border-rose-300/30",
    "shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]",
    "text-[13px] font-medium text-white/85 hover:text-white transition duration-200 whitespace-nowrap",
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/40",
  ].join(" ");

  const homePillClass = [
    "group h-10 pl-1.5 pr-4 rounded-full inline-flex items-center gap-2.5",
    "border border-white/10 bg-white/[0.04] hover:bg-white/[0.07] hover:border-white/20",
    "shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]",
    "text-[13px] font-medium text-white/80 hover:text-white transition duration-200",
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30",
  ].join(" ");

  const pagerClass =
    "flex items-center h-11 rounded-full border border-white/10 bg-black/45 backdrop-blur-xl overflow-hidden shadow-[0_20px_90px_rgba(0,0,0,0.45)]";

  const mobileWrap = "sm:hidden mx-auto w-full max-w-[520px]";

  const searchInput =
    "h-10 w-full rounded-full pl-10 pr-10 bg-[linear-gradient(100deg,rgba(139,92,246,0.10),rgba(56,189,248,0.06),rgba(52,211,153,0.08))] border border-violet-300/25 text-[16px] text-white/90 placeholder:text-white/35 outline-none transition focus:border-violet-300/50 focus:bg-white/[0.07] focus:shadow-[0_0_0_4px_rgba(167,139,250,0.14)]";

  const pillSecondary =
    "h-10 w-full rounded-full border border-white/10 bg-white/5 hover:bg-white/8 text-[13px] text-white/85 transition inline-flex items-center justify-center gap-1.5";
  const panel =
    "rounded-3xl border border-white/10 bg-white/[0.03] shadow-[0_20px_90px_rgba(0,0,0,0.45)] overflow-hidden";
  const panelInner = "p-3";
  const pickerBtn =
    "h-11 w-full rounded-full pl-1.5 pr-3 gap-2 bg-[rgba(var(--tone),0.08)] border border-[rgba(var(--tone),0.3)] text-[13px] text-white/90 outline-none hover:bg-[rgba(var(--tone),0.14)] transition flex items-center justify-between";
  const resetMobile =
    "h-11 w-full rounded-full border border-white/10 bg-white/5 hover:bg-white/8 text-[13px] text-white/85 transition inline-flex items-center justify-center";

  function openPicker(kind: PickerKind) {
    setPickerQuery("");
    setPickerOpen(kind);
  }
  function closePicker() {
    setPickerOpen(null);
    setPickerQuery("");
  }
  function labelFor(kind: PickerKind) {
    if (kind === "sort") return sortMode === "default" ? "Ordina" : sortLabel;
    if (kind === "seller") return sellerFilter === "all" ? "Seller: Tutti" : `Seller: ${sellerFilter}`;
    if (kind === "brand") return brandFilter === "all" ? "Brand: Tutti" : `Brand: ${brandFilter}`;
    return categoryFilter === "all" ? "Categoria: Tutte" : `Categoria: ${categoryFilter}`;
  }

  const pickerData = useMemo(() => {
    const base = { title: "", options: [] as Array<{ value: string; label: string }> };

    if (pickerOpen === "sort") {
      return {
        title: "Ordina",
        options: [
          { value: "default", label: "🎲 Casuale" },
          { value: "name_asc", label: "Nome A → Z" },
          { value: "name_desc", label: "Nome Z → A" },
          { value: "price_asc", label: "Prezzo crescente" },
          { value: "price_desc", label: "Prezzo decrescente" },
          ...(viewsEnabled ? [{ value: "views", label: "Più visti" }] : []),
        ],
      };
    }
    if (pickerOpen === "seller") {
      return {
        title: "Seller",
        options: [{ value: "all", label: "Seller: Tutti" }, ...sellers.map((s) => ({ value: s, label: s }))],
      };
    }
    if (pickerOpen === "brand") {
      return {
        title: "Brand",
        options: [{ value: "all", label: "Brand: Tutti" }, ...brands.map((b) => ({ value: b, label: b }))],
      };
    }
    if (pickerOpen === "category") {
      return {
        title: "Categoria",
        options: [{ value: "all", label: "Categoria: Tutte" }, ...categories.map((c) => ({ value: c, label: c }))],
      };
    }
    return base;
  }, [pickerOpen, sellers, brands, categories, viewsEnabled]);

  const pickerNeedsSearch = (pickerData?.options?.length ?? 0) > 12;

  const pickerFilteredOptions = useMemo(() => {
    const qn = norm(pickerQuery);
    if (!qn) return pickerData.options;
    return pickerData.options.filter((o) => norm(o.label).includes(qn));
  }, [pickerData.options, pickerQuery]);

  function pickerCurrentValue(kind: PickerKind) {
    if (kind === "sort") return sortMode;
    if (kind === "seller") return sellerFilter;
    if (kind === "brand") return brandFilter;
    return categoryFilter;
  }

  function applyPickerValue(kind: PickerKind, value: string) {
    if (kind === "sort") {
      const s = value as SortMode;
      setSortMode(s);
      go(1, { sort: s }, "push");
      closePicker();
      return;
    }

    if (kind === "seller") {
      setSellerFilter(value);
      setBrandFilter("all");
      setCategoryFilter("all");
      go(1, { seller: value, brand: "all", category: "all" }, "push");
      closePicker();
      return;
    }

    if (kind === "brand") {
      setBrandFilter(value);
      go(1, { brand: value }, "push");
      closePicker();
      return;
    }

    setCategoryFilter(value);
    go(1, { category: value }, "push");
    closePicker();
  }

  const onSearchChange = (v: string) => {
    lastEditAtRef.current = Date.now();
    setQ(v);

    if (ignoreNextChangeRef.current) {
      ignoreNextChangeRef.current = false;
      return;
    }

    if (composingRef.current) return;

    if (v.length === 0) {
      clearQuery();
      return;
    }

    scheduleSearch(v);
  };

  const onSearchCompositionStart = () => {
    composingRef.current = true;
  };

  const onSearchCompositionEnd = (e: React.CompositionEvent<HTMLInputElement>) => {
    composingRef.current = false;
    ignoreNextChangeRef.current = true;

    const v = e.currentTarget.value;
    pendingQRef.current = null;

    if (v.length === 0) clearQuery();
    else scheduleSearch(v);
  };

  const onSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      if (q.trim()) clearQuery();
      else resetFiltersKeepOrder("replace");
    }
    if (e.key === "Enter") {
      go(1, { q }, "replace");
    }
  };

  function handleToggleFavorite(
    e: React.MouseEvent,
    x: { slug: string; title: string; cover?: string; seller?: string; brand?: string; category?: string; price?: number | null; vigorbuy?: string }
  ) {
    e.stopPropagation();
    toggleFavorite({
      slug: x.slug,
      title: x.title,
      cover: x.cover,
      seller: x.seller,
      brand: x.brand,
      category: x.category,
      price: x.price ?? null,
      mulebuy: x.vigorbuy || undefined,
    });
    setFavCount(getFavoritesCount());
    setFavTick((n) => n + 1);
  }

  return (
    <div ref={rootRef} className="min-h-screen w-full">
      <style>{`@keyframes ccSheetIn{from{opacity:0;transform:translateX(-28px)}to{opacity:1;transform:none}}.cc-sheet-in{animation:ccSheetIn .45s cubic-bezier(.2,.7,.2,1) both}`}</style>
      {/* STICKY TOP */}
      <div className="sticky top-0 z-50 border-b border-white/10 bg-black/55 backdrop-blur-xl">
        <div className={`${container} pt-3 pb-3 sm:pt-7 sm:pb-5`}>
          {/* ✅ MOBILE HEADER */}
          <div className={mobileWrap}>
            <div className="mb-2 flex">
              <HomeButton className="h-9" />
            </div>
            <div className="grid grid-cols-[1fr] gap-2 items-center">

              <div className="relative">
                <input
                  ref={inputRef}
                  value={q}
                  onChange={(e) => onSearchChange(e.target.value)}
                  onCompositionStart={onSearchCompositionStart}
                  onCompositionEnd={onSearchCompositionEnd}
                  onKeyDown={onSearchKeyDown}
                  placeholder="Cerca articoli…"
                  className={searchInput}
                  inputMode="search"
                  enterKeyHint="search"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                />

                <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-[17px] w-[17px] text-violet-300" fill="none" aria-hidden="true">
                  <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2" />
                  <path d="m20 20-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>

                {q && (
                  <button
                    type="button"
                    onClick={clearQuery}
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-white/70 text-sm transition"
                    title="Svuota"
                    aria-label="Svuota"
                  >
                    ×
                  </button>
                )}
              </div>

            </div>

            <div className="mt-2 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setFiltersOpen((v) => !v)}
                className={pillSecondary}
                title={filtersOpen ? "Chiudi filtri" : "Apri filtri"}
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
                  <path d="M4 6.5h16M7 12h10M10 17.5h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                {filtersOpen ? "Chiudi" : "Filtri"}
                {activeFilterCount > 0 ? (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-violet-400 text-[10px] font-bold text-white tabular-nums">
                    {activeFilterCount}
                  </span>
                ) : null}
              </button>

              <Link href="/favorites" className={`${pillSecondary} hover:border-rose-300/30`} title="I tuoi preferiti">
                <HeartIcon filled={favCount > 0} className="h-4 w-4 text-rose-300" />
                <span>Preferiti</span>
                {favCount > 0 ? (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-rose-400 text-[10px] font-bold text-white tabular-nums">
                    {favCount}
                  </span>
                ) : null}
              </Link>

              <button type="button" onClick={shuffleNow} className={shufflePrimaryClass} style={SHUFFLE_STYLE} title="Mischia articoli">
                <ShuffleIcon className="h-[17px] w-[17px] text-emerald-200 transition-transform duration-300 group-hover:rotate-180" />
                <span className="bg-gradient-to-r from-violet-200 to-emerald-200 bg-clip-text text-transparent">Shuffle</span>
              </button>
            </div>

            {filtersOpen && (
              <div className={`mt-3 ${panel}`}>
                <div className={panelInner}>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" className={pickerBtn} style={{ ["--tone" as string]: "167, 139, 250" } as CSSProperties} onClick={() => openPicker("sort")}>
                      <span className="h-8 w-8 shrink-0 rounded-full inline-flex items-center justify-center bg-[rgba(var(--tone),0.18)] text-[rgb(var(--tone))]"><SortIcon /></span>
                      <span className="flex-1 truncate text-left">{labelFor("sort")}</span>
                      <span className="text-white/55">
                        <ChevronDown />
                      </span>
                    </button>

                    <button type="button" className={pickerBtn} style={{ ["--tone" as string]: "56, 189, 248" } as CSSProperties} onClick={() => openPicker("seller")}>
                      <span className="h-8 w-8 shrink-0 rounded-full inline-flex items-center justify-center bg-[rgba(var(--tone),0.18)] text-[rgb(var(--tone))]"><StoreIcon /></span>
                      <span className="flex-1 truncate text-left">{labelFor("seller")}</span>
                      <span className="text-white/55">
                        <ChevronDown />
                      </span>
                    </button>

                    <button type="button" className={pickerBtn} style={{ ["--tone" as string]: "251, 146, 60" } as CSSProperties} onClick={() => openPicker("brand")}>
                      <span className="h-8 w-8 shrink-0 rounded-full inline-flex items-center justify-center bg-[rgba(var(--tone),0.18)] text-[rgb(var(--tone))]"><TagIcon /></span>
                      <span className="flex-1 truncate text-left">{labelFor("brand")}</span>
                      <span className="text-white/55">
                        <ChevronDown />
                      </span>
                    </button>

                    <button type="button" className={pickerBtn} style={{ ["--tone" as string]: "52, 211, 153" } as CSSProperties} onClick={() => openPicker("category")}>
                      <span className="h-8 w-8 shrink-0 rounded-full inline-flex items-center justify-center bg-[rgba(var(--tone),0.18)] text-[rgb(var(--tone))]"><GridIcon /></span>
                      <span className="flex-1 truncate text-left">{labelFor("category")}</span>
                      <span className="text-white/55">
                        <ChevronDown />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={resetAll}
                      className={`col-span-2 ${resetMobile} ${hasFilters ? "border-white/12 bg-white/[0.06]" : "opacity-70"}`}
                      title="Pulisci filtri"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </div>
            )}

            {hasFilters ? (
              <div className="mt-3">
                <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap px-1 [-webkit-overflow-scrolling:touch]">
                  {q.trim() ? <FilterChip label={`Ricerca: ${q.trim()}`} onClear={clearQuery} /> : null}

                  {sellerFilter !== "all" ? (
                    <FilterChip
                      label={`Seller: ${sellerFilter}`}
                      onClear={() => {
                        setSellerFilter("all");
                        setBrandFilter("all");
                        setCategoryFilter("all");
                        go(1, { seller: "all", brand: "all", category: "all" }, "push");
                      }}
                    />
                  ) : null}

                  {brandFilter !== "all" ? (
                    <FilterChip
                      label={`Brand: ${brandFilter}`}
                      onClear={() => {
                        setBrandFilter("all");
                        go(1, { brand: "all" }, "push");
                      }}
                    />
                  ) : null}

                  {categoryFilter !== "all" ? (
                    <FilterChip
                      label={`Categoria: ${categoryFilter}`}
                      onClear={() => {
                        setCategoryFilter("all");
                        go(1, { category: "all" }, "push");
                      }}
                    />
                  ) : null}

                  {sortMode !== "default" ? <FilterChip label={sortLabel} onClear={() => { setSortMode("default"); go(1, { sort: "default" }, "replace"); }} /> : null}
                </div>
              </div>
            ) : null}

            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="text-[12px] text-white/55">
                {totalLabel}: <span className="text-white/90 font-semibold">{totalItems}</span>
              </div>
              <div className="text-[12px] text-white/35 whitespace-nowrap">
                Pag {page}/{totalPages}
              </div>
            </div>
          </div>

          {/* ✅ DESKTOP HEADER */}
          <div className="hidden sm:block">
            <div className="relative flex items-center justify-center">
              <Link
                href="/"
                className={`${homePillClass} absolute left-0 top-1/2 -translate-y-1/2 hidden sm:inline-flex`}
                title="Torna alla home"
              >
                <span className="h-7 w-7 rounded-full bg-white/[0.08] ring-1 ring-white/10 inline-flex items-center justify-center transition group-hover:bg-white/[0.14]">
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5">
                    <path d="M12 4.5 6.5 10l5.5 5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                Torna alla home
              </Link>

              <div className="group/search relative w-full max-w-[780px] px-10 sm:px-12 md:px-0">
                {/* alone dietro la barra quando è attiva */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-10 sm:inset-x-12 md:inset-x-0 -inset-y-2 rounded-full opacity-40 blur-2xl transition duration-300 group-focus-within/search:opacity-100"
                  style={{ background: "linear-gradient(90deg, rgba(167,139,250,0.28), rgba(56,189,248,0.18), rgba(244,114,182,0.16), rgba(110,231,183,0.22))" }}
                />
                {/* bordo sfumato: si accende quando scrivi */}
                <div className="relative rounded-full p-px">
                  {/* bordo sfumato sempre visibile (tenue) */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full opacity-60 transition duration-300 group-hover/search:opacity-90 group-focus-within/search:opacity-0"
                    style={{ background: "linear-gradient(100deg, rgba(196,181,253,0.7), rgba(56,189,248,0.55) 35%, rgba(244,114,182,0.5) 65%, rgba(110,231,183,0.7))" }}
                  />
                  {/* bordo pieno quando scrivi */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full opacity-0 transition duration-300 group-focus-within/search:opacity-100"
                    style={{ background: "linear-gradient(100deg, #c4b5fd, #38bdf8 35%, #f472b6 65%, #6ee7b7)" }}
                  />
                  <div
                    className="relative rounded-full"
                    style={{ background: "linear-gradient(100deg, #141320, #0e1117 50%, #0f1614)" }}
                  >
                    <input
                      ref={inputRef}
                      value={q}
                      onChange={(e) => onSearchChange(e.target.value)}
                      onCompositionStart={onSearchCompositionStart}
                      onCompositionEnd={onSearchCompositionEnd}
                      onKeyDown={onSearchKeyDown}
                      placeholder="Cerca brand, seller, categoria o titolo…"
                      className="h-[52px] w-full rounded-full pl-[60px] pr-28 bg-transparent text-[15px] text-white placeholder:text-white/45 outline-none caret-violet-300"
                      inputMode="search"
                      enterKeyHint="search"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                    />

                    <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full inline-flex items-center justify-center bg-gradient-to-br from-violet-500/40 via-sky-400/25 to-emerald-400/30 ring-1 ring-white/15 text-white shadow-[0_0_18px_rgba(167,139,250,0.35)] transition duration-300 group-focus-within/search:from-violet-500/70 group-focus-within/search:via-sky-400/50 group-focus-within/search:to-emerald-400/60 group-focus-within/search:shadow-[0_0_24px_rgba(110,231,183,0.45)]">
                      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" aria-hidden="true">
                        <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2" />
                        <path d="m20 20-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                    </span>

                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                      {q ? (
                        <button
                          type="button"
                          onClick={clearQuery}
                          className="h-9 pl-2.5 pr-3 rounded-full inline-flex items-center gap-1.5 bg-white/[0.07] hover:bg-white/[0.12] text-[12px] text-white/75 hover:text-white transition"
                          title="Svuota ricerca"
                        >
                          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                            <path d="m5.5 5.5 9 9m0-9-9 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                          </svg>
                          Svuota
                        </button>
                      ) : (
                        <span className="pointer-events-none hidden md:inline-flex items-center gap-1.5 pr-2 text-[11px] text-white/35">
                          premi
                          <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-violet-300/30 border-b-violet-300/50 bg-violet-400/10 px-1.5 text-[11px] text-violet-200 font-sans shadow-[0_1px_0_rgba(196,181,253,0.15)]">
                            /
                          </kbd>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex justify-center">
              <div
                className="w-full max-w-[1040px] flex items-center gap-1 rounded-[18px] border border-transparent p-1 shadow-[0_20px_60px_rgba(0,0,0,0.45),0_0_50px_rgba(139,92,246,0.08)]"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(20,19,26,0.97), rgba(12,12,16,0.97)) padding-box, linear-gradient(90deg, rgba(167,139,250,0.55), rgba(56,189,248,0.45), rgba(251,146,60,0.45), rgba(52,211,153,0.55)) border-box",
                }}
              >
                <FilterDropdown
                  variant="segment"
                  icon={<SortIcon />}
                  className="flex-1 min-w-0"
                  tone="167, 139, 250"
                  label="Ordina"
                  value={sortMode}
                  neutralValue="default"
                  options={[
                    { value: "default", label: "🎲 Casuale" },
                    { value: "name_asc", label: "Nome A → Z" },
                    { value: "name_desc", label: "Nome Z → A" },
                    { value: "price_asc", label: "Prezzo crescente" },
                    { value: "price_desc", label: "Prezzo decrescente" },
                    ...(viewsEnabled ? [{ value: "views", label: "Più visti" }] : []),
                  ]}
                  onChange={(v) => {
                    const s = v as SortMode;
                    setSortMode(s);
                    go(1, { sort: s }, "replace");
                  }}
                />

                <span aria-hidden="true" className="h-8 w-px shrink-0 bg-white/10" />
                <FilterDropdown
                  variant="segment"
                  icon={<StoreIcon />}
                  className="flex-1 min-w-0"
                  tone="56, 189, 248"
                  label="Seller"
                  value={sellerFilter}
                  neutralValue="all"
                  options={[{ value: "all", label: "Tutti" }, ...sellers.map((x) => ({ value: x, label: x }))]}
                  onChange={(v) => {
                    setSellerFilter(v);
                    setBrandFilter("all");
                    setCategoryFilter("all");
                    go(1, { seller: v, brand: "all", category: "all" }, "push");
                  }}
                />

                <span aria-hidden="true" className="h-8 w-px shrink-0 bg-white/10" />
                <FilterDropdown
                  variant="segment"
                  icon={<TagIcon />}
                  className="flex-1 min-w-0"
                  tone="251, 146, 60"
                  label="Brand"
                  value={brandFilter}
                  neutralValue="all"
                  options={[{ value: "all", label: "Tutti" }, ...brands.map((x) => ({ value: x, label: x }))]}
                  onChange={(v) => {
                    setBrandFilter(v);
                    go(1, { brand: v }, "push");
                  }}
                />

                <span aria-hidden="true" className="h-8 w-px shrink-0 bg-white/10" />
                <FilterDropdown
                  variant="segment"
                  icon={<GridIcon />}
                  className="flex-1 min-w-0"
                  tone="52, 211, 153"
                  label="Categoria"
                  value={categoryFilter}
                  neutralValue="all"
                  align="right"
                  options={[{ value: "all", label: "Tutte" }, ...categories.map((x) => ({ value: x, label: x }))]}
                  onChange={(v) => {
                    setCategoryFilter(v);
                    go(1, { category: v }, "push");
                  }}
                />

                <span aria-hidden="true" className="h-8 w-px shrink-0 bg-white/10" />
                <button
                  type="button"
                  onClick={resetAll}
                  disabled={!hasFilters}
                  className="group h-[52px] shrink-0 rounded-[14px] px-3.5 inline-flex items-center gap-2 text-[12.5px] font-medium transition text-rose-200/90 hover:bg-rose-400/10 hover:text-rose-100 disabled:text-white/25 disabled:hover:bg-transparent disabled:cursor-default"
                  title="Azzera tutti i filtri"
                >
                  <ResetIcon className="h-[17px] w-[17px] transition-transform duration-300 group-enabled:group-hover:-rotate-180" />
                  <span className="hidden lg:inline">Azzera</span>
                </button>
              </div>
            </div>

            {hasFilters ? (
              <div className="mt-3 flex justify-center">
                <div className="w-full max-w-[1200px] flex items-center gap-2 overflow-x-auto whitespace-nowrap px-1 [-webkit-overflow-scrolling:touch]">
                  {q.trim() ? <FilterChip label={`Ricerca: ${q.trim()}`} onClear={clearQuery} /> : null}
                  {sellerFilter !== "all" ? (
                    <FilterChip
                      label={`Seller: ${sellerFilter}`}
                      onClear={() => {
                        setSellerFilter("all");
                        setBrandFilter("all");
                        setCategoryFilter("all");
                        go(1, { seller: "all", brand: "all", category: "all" }, "push");
                      }}
                    />
                  ) : null}
                  {brandFilter !== "all" ? (
                    <FilterChip
                      label={`Brand: ${brandFilter}`}
                      onClear={() => {
                        setBrandFilter("all");
                        go(1, { brand: "all" }, "push");
                      }}
                    />
                  ) : null}
                  {categoryFilter !== "all" ? (
                    <FilterChip
                      label={`Categoria: ${categoryFilter}`}
                      onClear={() => {
                        setCategoryFilter("all");
                        go(1, { category: "all" }, "push");
                      }}
                    />
                  ) : null}
                  {sortMode !== "default" ? <FilterChip label={sortLabel} onClear={() => { setSortMode("default"); go(1, { sort: "default" }, "replace"); }} /> : null}
                </div>
              </div>
            ) : null}

            <div className="mt-4 flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-3">
                <div className="text-[13px] text-white/55">
                  <span className="text-white font-semibold tabular-nums">{totalItems.toLocaleString("it-IT")}</span>{" "}
                  {hasFilters ? (totalItems === 1 ? "risultato" : "risultati") : totalItems === 1 ? "articolo" : "articoli"}
                </div>
                {totalPages > 1 ? (
                  <div className="text-[12px] text-white/35 tabular-nums">
                    Pagina {page} di {totalPages}
                  </div>
                ) : null}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Link href="/favorites" className={favoritesPillClass} title="I tuoi preferiti">
                  <span className="h-7 w-7 rounded-full bg-rose-400/15 ring-1 ring-rose-300/25 inline-flex items-center justify-center transition group-hover:bg-rose-400/25 group-hover:scale-105">
                    <HeartIcon filled={favCount > 0} className="h-[14px] w-[14px] text-rose-300" />
                  </span>
                  Preferiti
                  {favCount > 0 ? (
                    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-rose-400 text-[11px] font-bold text-white tabular-nums shadow-[0_0_12px_rgba(251,113,133,0.5)]">
                      {favCount}
                    </span>
                  ) : null}
                </Link>

                <button type="button" onClick={shuffleNow} className={shufflePrimaryClass} style={SHUFFLE_STYLE} title="Mischia articoli">
                  <ShuffleIcon className="h-[17px] w-[17px] text-emerald-200 transition-transform duration-300 group-hover:rotate-180" />
                  <span className="bg-gradient-to-r from-violet-200 to-emerald-200 bg-clip-text text-transparent">Shuffle</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* GRID + PAGINAZIONE */}
      <div className={`${container} pt-6 pb-14`}>
        {noResults ? (
          <div className="mx-auto max-w-[520px] text-center rounded-3xl border border-white/10 bg-white/[0.04] p-8">
            <div className="text-white/90 font-semibold text-lg">Nessun risultato</div>
            <div className="mt-2 text-sm text-white/55">Prova a cambiare filtri o cercare un termine diverso.</div>

            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                onClick={resetAll}
                className="inline-flex items-center justify-center h-10 px-5 rounded-full border border-white/10 bg-white/5 hover:bg-white/8 text-sm text-white/85 transition leading-none"
              >
                Reset filtri
              </button>

              <button
                onClick={() => inputRef.current?.focus()}
                className="inline-flex items-center justify-center h-10 px-5 rounded-full border border-white/10 bg-white/5 hover:bg-white/8 text-sm text-white/85 transition leading-none"
              >
                Cerca
              </button>
            </div>
          </div>
        ) : (
          <>
            <div
              className={[
                "grid gap-4",
                "grid-cols-1 min-[420px]:grid-cols-2",
                "sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7",
              ].join(" ")}
            >
              {filtered.map((x) => {
                const meta = [x.seller, x.category].filter(Boolean).join(" • ");
                const img = x.cover ? coverSrc(x.cover, "small") : "";
                const fav = isFavorite(x.slug);

                return (
                  <div
                    key={x.slug}
                    role="link"
                    tabIndex={0}
                    onClick={() => router.push(itemHref(x.slug))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        router.push(itemHref(x.slug));
                      }
                    }}
                    style={cardAccentStyle(x.slug)}
                    className={[
                      "relative group cursor-pointer rounded-3xl border overflow-hidden cv-auto",
                      "flex flex-col h-full bg-white/[0.03]",
                      "border-[color:rgba(var(--accent),0.22)]",
                      "shadow-[0_30px_100px_rgba(0,0,0,0.55)] transition duration-300",
                      "hover:border-[color:rgba(var(--accent),0.5)] hover:-translate-y-[3px]",
                      "hover:shadow-[0_24px_70px_rgba(var(--accent),0.22)]",
                      "focus:outline-none focus:ring-2 focus:ring-[color:rgba(var(--accent),0.5)]",
                    ].join(" ")}
                  >
                    <button
                      type="button"
                      onClick={(e) => handleToggleFavorite(e, x)}
                      className="absolute right-3 top-3 z-10 h-8 w-8 rounded-full border border-white/15 bg-black/40 backdrop-blur flex items-center justify-center text-white/80 hover:text-rose-300 hover:bg-black/55 transition"
                      title="Aggiungi/Rimuovi dai preferiti"
                      aria-label="Preferiti"
                    >
                      <HeartIcon filled={fav} className={fav ? "h-4 w-4 text-rose-300" : "h-4 w-4"} />
                    </button>

                    <div
                      className="absolute inset-0 opacity-0 group-hover:opacity-100 transition duration-300 pointer-events-none"
                      style={{
                        background:
                          "radial-gradient(600px circle at 50% 120%, rgba(var(--accent),0.20), transparent 60%)",
                      }}
                    />

                    <div className="relative w-full aspect-[4/3] bg-black/20 overflow-hidden">
                      {img ? (
                        <img
                          src={img}
                          alt={x.title}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                          draggable={false}
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/30 text-sm">
                          No image
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent pointer-events-none" />

                      {typeof x.price === "number" ? (
                        <div className="absolute left-3 top-3 px-2.5 py-1 rounded-full text-[11px] font-semibold border border-white/15 bg-black/40 text-white/90 backdrop-blur">
                          {formatEur(x.price)}
                        </div>
                      ) : null}
                    </div>

                    {/* linea d'accento tra foto e testo */}
                    <div
                      className="h-[2px] w-full opacity-70 group-hover:opacity-100 transition"
                      style={{ background: "linear-gradient(90deg, transparent, rgba(var(--accent),0.9), transparent)" }}
                    />

                    <div
                      className="relative p-3 flex flex-col flex-1"
                      style={{ background: "linear-gradient(180deg, rgba(var(--accent),0.10) 0%, rgba(var(--accent),0.02) 60%, transparent 100%)" }}
                    >
                      <div className="text-white/92 font-semibold leading-tight line-clamp-2 min-h-[2.5em] text-[13px] tracking-[0.01em]">
                        {x.title}
                      </div>

                      <div className="mt-2 flex items-center gap-2 text-[11px] text-white/55 min-h-[16px]">
                        {meta ? (
                          <span className="inline-flex items-center gap-1.5 min-w-0">
                            <span
                              className="h-1.5 w-1.5 rounded-full shrink-0"
                              style={{ background: "rgb(var(--accent))", boxShadow: "0 0 8px rgba(var(--accent),0.8)" }}
                            />
                            <span className="truncate">{meta}</span>
                          </span>
                        ) : null}
                        {typeof x.views === "number" ? (
                          <span className="ml-auto shrink-0 inline-flex items-center gap-1 text-white/60 tabular-nums" title="Visualizzazioni">
                            <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" aria-hidden="true">
                              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                              <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
                            </svg>
                            {x.views.toLocaleString("it-IT")}
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-auto pt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={!x.vigorbuy}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();

                            if (x.vigorbuy) {
                              window.open(
                                x.vigorbuy,
                                "_blank",
                                "noopener,noreferrer"
                              );
                            }
                          }}
                          className="
                            inline-flex items-center justify-center
                            h-8 w-full
                            rounded-full
                            border border-[#ff6a86]/40
                            bg-gradient-to-r
                            from-[#ff4f70]
                            to-[#f80046]
                            px-2
                            text-[11px] font-extrabold text-white whitespace-nowrap
                            shadow-[0_8px_24px_rgba(248,0,70,0.24)]
                            transition-all duration-200
                            hover:brightness-110
                            hover:shadow-[0_10px_30px_rgba(248,0,70,0.34)]
                            disabled:cursor-not-allowed
                            disabled:opacity-35
                          "
                        >
                          VigorBuy
                        </button>

                        {/* Porta alla pagina prodotto, dove ci sono tutti gli agent */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            router.push(`${itemHref(x.slug)}#agenti`);
                          }}
                          className="
                            inline-flex items-center justify-center
                            h-8 w-full
                            rounded-full
                            border border-white/15
                            bg-white/[0.07]
                            px-2
                            text-[11px] font-extrabold text-white/90 whitespace-nowrap
                            transition-all duration-200
                            hover:bg-white/[0.12]
                            hover:border-white/25
                          "
                        >
                          Altri agent
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {totalPages > 1 ? (
              <div className="mt-10 flex justify-center">
                <div className={pagerClass}>
                  <Link
                    aria-disabled={!prevHref}
                    tabIndex={prevHref ? 0 : -1}
                    href={prevHref ?? "#"}
                    prefetch={false}
                    className={[
                      "h-11 w-12 inline-flex items-center justify-center transition",
                      prevHref ? "text-white/85 hover:bg-white/8" : "text-white/35 pointer-events-none",
                    ].join(" ")}
                    title="Pagina precedente"
                  >
                    ←
                  </Link>

                  <div className="px-4 h-11 inline-flex items-center text-[12px] text-white/70 whitespace-nowrap border-x border-white/10">
                    Pag {page}/{totalPages}
                  </div>

                  <Link
                    aria-disabled={!nextHref}
                    tabIndex={nextHref ? 0 : -1}
                    href={nextHref ?? "#"}
                    prefetch={false}
                    className={[
                      "h-11 w-12 inline-flex items-center justify-center transition",
                      nextHref ? "text-white/85 hover:bg-white/8" : "text-white/35 pointer-events-none",
                    ].join(" ")}
                    title="Pagina successiva"
                  >
                    →
                  </Link>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>

      {showTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-6 right-6 z-40 inline-flex items-center justify-center h-11 px-4 rounded-full border border-white/10 bg-black/55 backdrop-blur-xl hover:bg-black/70 text-sm text-white/85 transition leading-none"
          title="Torna su"
        >
          ↑ Su
        </button>
      )}

      {/* ✅ MOBILE CUSTOM PICKER */}
      {pickerOpen ? (
        <div className="sm:hidden fixed inset-0 z-[100]">
          <button
            type="button"
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={closePicker}
            aria-label="Chiudi"
          />
          <div className="absolute inset-x-0 bottom-0">
            <div className="mx-auto w-full max-w-[520px] rounded-t-3xl border border-white/10 bg-black/85 backdrop-blur-xl shadow-[0_-30px_120px_rgba(0,0,0,0.65)]">
              <div className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-white/90 font-semibold text-[15px]">{pickerData.title}</div>
                  <button
                    type="button"
                    onClick={closePicker}
                    className="h-9 w-9 rounded-full border border-white/10 bg-white/5 hover:bg-white/8 text-white/80 transition"
                    aria-label="Chiudi"
                    title="Chiudi"
                  >
                    ×
                  </button>
                </div>

                {pickerNeedsSearch ? (
                  <div className="mt-3">
                    <input
                      value={pickerQuery}
                      onChange={(e) => setPickerQuery(e.target.value)}
                      placeholder="Cerca…"
                      className="h-11 w-full rounded-full px-4 bg-white/5 border border-white/10 text-[16px] text-white/90 outline-none focus:border-white/25"
                      inputMode="search"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                    />
                  </div>
                ) : null}

                <div
                  className={[
                    "mt-3 max-h-[60vh] overflow-auto -mx-2 px-2 pb-2 [-webkit-overflow-scrolling:touch]",
                    pickerFilteredOptions.length > 10 ? "grid grid-cols-2 gap-1.5 content-start" : "",
                  ].join(" ")}
                >
                  {pickerFilteredOptions.map((opt) => {
                    const current = pickerCurrentValue(pickerOpen);
                    const selected = String(current) === String(opt.value);
                    return (
                      <button
                        key={`${pickerOpen}:${opt.value}`}
                        type="button"
                        onClick={() => applyPickerValue(pickerOpen, opt.value)}
                        className={[
                          "w-full h-12 px-4 rounded-2xl flex items-center justify-between gap-2 text-left transition",
                          pickerFilteredOptions.length > 10 && (opt.value === "all" || opt.value === "default") ? "col-span-2" : "",
                          pickerFilteredOptions.length > 10 ? "h-11 px-3" : "",
                          "border border-transparent",
                          selected ? "bg-white/10 border-white/10" : "hover:bg-white/7",
                        ].join(" ")}
                      >
                        <span className={`${pickerFilteredOptions.length > 10 ? "text-[13.5px]" : "text-[15px]"} text-white/90 truncate`}>{opt.label}</span>
                        {selected ? <span className="text-white/70 text-[14px]">✓</span> : null}
                      </button>
                    );
                  })}

                  {pickerFilteredOptions.length === 0 ? (
                    <div className="col-span-2 py-10 text-center text-white/45 text-sm">Nessun risultato</div>
                  ) : null}
                </div>

                <div className="h-4" />
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
