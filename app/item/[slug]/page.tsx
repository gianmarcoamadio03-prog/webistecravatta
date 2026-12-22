import { notFound } from "next/navigation";

import Gallery from "./Gallery";
import SupportButton from "./SupportButton";
import BackLinkClient from "./BackLinkClient";
import FavoriteButton from "./FavoriteButton";
import ViewCounter from "./ViewCounter";

import Link from "next/link";
import { getItemBySlugOrId, getRelatedItems } from "@/data/itemsFromSheet";
import { toProxyIfNeeded } from "@/src/lib/imgProxy";
import { cardAccentStyle } from "@/src/lib/cardAccent";
import HomeButton from "@/components/HomeButton";
import { getPrimaryAgentHref, getOtherAgentLinks, OTHER_AGENTS } from "@/src/lib/agents";
import { parseCny, cnyToEur, formatEUR } from "@/src/lib/currency";
import { getMarketCnyEur, agentPricesEur, type AgentKey } from "@/src/lib/agentPrices";
import { normalizeSlug } from "@/src/lib/slug";

export const revalidate = 300;
export const runtime = "nodejs";

type SheetItem = {
  id?: string;
  slug?: string;
  title?: string;

  brand?: string;
  category?: string;
  seller?: string;

  rowNumber?: number;

  images?: string[] | string;
  pics?: string[] | string;

  source_url?: string;
  yupoo_url?: string;

  usfans?: string;
  usfans_link?: string;
  usfans_url?: string;

  mulebuy?: string;
  mulebuy_link?: string;
  mulebuy_url?: string;

  price_eur?: number | null;
  source_price_cny?: string | number | null;

  [key: string]: any;
};

function safeStr(v: any) {
  return (v ?? "").toString().trim();
}

function isValidUrl(v: any) {
  return typeof v === "string" && /^https?:\/\//i.test(v.trim());
}

function parsePics(input: any): string[] {
  const raw: string[] = Array.isArray(input)
    ? input
    : typeof input === "string"
      ? input.split(/\n|,|\s+/g)
      : [];

  return raw.map((x) => safeStr(x)).filter((x) => x.length > 0 && isValidUrl(x));
}

function pickPics(item: SheetItem): string[] {
  const a = parsePics(item.images);
  const b = parsePics(item.pics);
  return (a.length ? a : b).filter(Boolean);
}

function findFirstSourceUrl(item: SheetItem) {
  if (isValidUrl(item.source_url)) return safeStr(item.source_url);
  if (isValidUrl(item.yupoo_url)) return safeStr(item.yupoo_url);

  for (const [, v] of Object.entries(item)) {
    if (!isValidUrl(v)) continue;
    const s = (v as string).toLowerCase();
    if (s.includes("taobao.com") || s.includes("tmall.com") || s.includes("weidian.com")) {
      return safeStr(v);
    }
  }
  return "";
}

function MetaPill({ children }: { children: React.ReactNode }) {
  return (
    <span
      className={[
        "inline-flex items-center",
        "h-7 px-3 rounded-full",
        "border border-white/10 bg-white/5",
        "text-[11px] text-white/80",
        "tracking-[0.18em] uppercase leading-none",
        "max-w-full overflow-hidden text-ellipsis whitespace-nowrap",
      ].join(" ")}
    >
      {children}
    </span>
  );
}

function AgentBtn({
  href,
  label,
  iconSrc,
  variant = "secondary",
  size = "md",
  tone,
  price,
  best,
}: {
  href?: string;
  label: string;
  iconSrc: string;
  variant?: "primary" | "secondary";
  size?: "md" | "sm";
  tone?: string;
  /** Prezzo dell'articolo su questo agent (già formattato). */
  price?: string;
  /** Agent più conveniente: mostra il badge. */
  best?: boolean;
}) {
  const disabled = !href;
  const withPrice = !!price && !disabled;

  const h = size === "sm" ? "h-10" : "h-11";
  const px = size === "sm" ? "px-3.5" : "px-4";
  const text = size === "sm" ? "text-[13px]" : "text-sm";

  // Icona quadrata con angoli arrotondati (stile app iOS): il logo riempie tutto il riquadro.
  const icoBox = size === "sm" ? "h-6 w-6 rounded-[7px]" : "h-7 w-7 rounded-[8px]";
  const icoImg = "h-full w-full";

  const base = withPrice
    ? `relative inline-flex w-full min-w-0 items-center justify-start gap-2.5 h-[58px] pl-3 pr-3 rounded-[20px] border transition ${text} font-semibold whitespace-nowrap`
    : `inline-flex w-full min-w-0 items-center justify-center gap-2 ${h} ${px} rounded-full border transition ${text} font-semibold whitespace-nowrap`;
  const enabled =
    variant === "primary"
      ? "border-white/25 bg-gradient-to-r from-violet-300 to-emerald-200 text-black font-extrabold ring-1 ring-white/20 shadow-[0_12px_36px_rgba(160,140,255,0.35),0_0_0_1px_rgba(255,255,255,0.06)_inset] hover:brightness-105 hover:shadow-[0_14px_44px_rgba(160,140,255,0.5)] active:brightness-95"
      : tone || "border-white/12 bg-white/[0.06] text-white/90 hover:bg-white/10 hover:border-white/20 active:bg-white/12";
  const disabledCls = "opacity-40 cursor-not-allowed border-white/10 bg-white/5 text-white/60";

  return (
    <a
      href={disabled ? undefined : href}
      target={disabled ? undefined : "_blank"}
      rel={disabled ? undefined : "nofollow noreferrer"}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      className={[base, disabled ? disabledCls : enabled].join(" ")}
      title={disabled ? "Link non disponibile" : label}
    >
      <span className={`${icoBox} bg-white overflow-hidden shrink-0 ring-1 ring-black/10 shadow-[0_2px_6px_rgba(0,0,0,0.35)]`}>
        <img src={iconSrc} alt="" className={`${icoImg} object-cover block`} />
      </span>
      {withPrice ? (
        <span className="flex min-w-0 flex-col items-start gap-1">
          <span className="leading-none truncate text-[13px]">{label}</span>
          <span className="leading-none tabular-nums text-[15px] font-extrabold">{price}</span>
        </span>
      ) : (
        <span className="leading-none truncate">{label}</span>
      )}
      {best && withPrice ? (
        <span className="absolute -top-2 right-2.5 rounded-full bg-emerald-300 px-2 py-[3px] text-[9px] font-extrabold uppercase tracking-[0.08em] text-black shadow-[0_4px_14px_rgba(110,231,183,0.5)]">
          Più conveniente
        </span>
      ) : null}
    </a>
  );
}

export default async function ItemPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const wanted = normalizeSlug(decodeURIComponent(slug));

  const found = (await getItemBySlugOrId(wanted)) as SheetItem | null;
  if (!found) notFound();

  const title = safeStr(found.title) || "Articolo";
  const seller = safeStr(found.seller);
  const category = safeStr(found.category);
  const brand = safeStr(found.brand);

  const pics = pickPics(found);

  const eurFromSheet =
    typeof found.price_eur === "number" && Number.isFinite(found.price_eur)
      ? found.price_eur
      : null;

  const p = parseCny(found.source_price_cny);
  const eurFromCny = p != null ? cnyToEur(p) : null;

  // Confronto prezzi: stesso prezzo in yuan, cambio diverso per ogni agent.
  const marketRate = await getMarketCnyEur();
  const cnyBase = p ?? (eurFromSheet != null ? eurFromSheet / marketRate : null);
  const perAgent = cnyBase != null && cnyBase > 0 ? agentPricesEur(cnyBase, marketRate) : null;

  const baseEur = eurFromSheet ?? eurFromCny;
  const eurLabel0 = baseEur != null ? formatEUR(baseEur) : "—";
  const cnyLabel =
    p != null ? `¥ ${p.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "";

  const sourceUrl = findFirstSourceUrl(found);

  // Link agent già pronti dal foglio (R VigorBuy, U BoonBuy, V USFans, W BBDBuy).
  const vigorbuyUrl = getPrimaryAgentHref(found);
  const otherAgentLinks = getOtherAgentLinks(found);
  // Sempre 4 riquadri (2x2): VigorBuy + gli altri; se manca un link il riquadro resta disattivato.
  const agentTiles = [
    { key: "vigorbuy", label: "VigorBuy", icon: "/agents/vigorbuy.png", href: vigorbuyUrl, primary: true, tone: "" },
    ...OTHER_AGENTS.map((a) => ({
      key: a.key,
      label: a.label,
      icon: a.icon,
      href: otherAgentLinks.find((l) => l.key === a.key)?.href || "",
      primary: false,
      tone: a.tone || "",
    })),
  ];

  // Agent più conveniente tra quelli con il link disponibile.
  let bestKey: AgentKey | null = null;
  if (perAgent) {
    for (const a of agentTiles) {
      if (!a.href) continue;
      const v = perAgent[a.key as AgentKey];
      if (v == null) continue;
      if (bestKey == null || v < perAgent[bestKey]) bestKey = a.key as AgentKey;
    }
  }
  const bestTile = bestKey ? agentTiles.find((a) => a.key === bestKey) : null;
  const eur = perAgent && bestKey ? perAgent[bestKey] : baseEur;
  const eurLabel = perAgent && bestKey ? formatEUR(perAgent[bestKey]) : eurLabel0;
  const priceOf = (key: string) => (perAgent ? formatEUR(perAgent[key as AgentKey]) : undefined);

  const rowNumber =
    typeof found.rowNumber === "number" && Number.isFinite(found.rowNumber)
      ? found.rowNumber
      : null;

  const itemSlug = safeStr(found.slug) || wanted;
  const bottomPad = "pb-[calc(130px+env(safe-area-inset-bottom))] lg:pb-12";

  // Link originale del marketplace (colonna X).
  const originalUrl = isValidUrl(found.original_url) ? safeStr(found.original_url) : "";

  const related = seller ? await getRelatedItems(seller, rowNumber, 6).catch(() => []) : [];
  const sellerHref = seller
    ? `/spreadsheet?seller=${encodeURIComponent(seller)}`
    : "/spreadsheet";

  const favoriteProps = {
    slug: itemSlug,
    title,
    cover: pics[0] || undefined,
    seller: seller || undefined,
    brand: brand || undefined,
    category: category || undefined,
    price: eur,
    mulebuy: vigorbuyUrl || undefined,
  };

  const supportProps = {
    title,
    id: safeStr(found.id) || wanted,
    slug: itemSlug,
    brand: brand || undefined,
    category: category || undefined,
    seller: seller || undefined,
    rowNumber: rowNumber ?? undefined,
    sourceUrl: sourceUrl || undefined,
  };

  const sectionLabel = "text-[11px] tracking-[0.32em] uppercase text-white/45";

  // Pannello acquisto: identico su PC (colonna destra) e telefono (sotto la galleria).
  const renderBuyPanel = (opts: { withFavorite: boolean }) => (
    <div className="rounded-[28px] p-px bg-gradient-to-br from-violet-300/35 via-white/10 to-emerald-200/30 shadow-[0_30px_120px_rgba(0,0,0,0.6)]">
      <div className="rounded-[27px] bg-[#0b0b0e]/95 backdrop-blur-xl p-5">
        <div className="flex items-center justify-between gap-3">
          <div className={sectionLabel}>Acquisto tramite agent</div>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-white/45">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,0.9)]" />
            {agentTiles.filter((a) => a.href).length} agent
          </span>
        </div>

        <div className="mt-4 relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-violet-400/20 via-white/[0.03] to-emerald-200/10 p-4">
          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-violet-400/20 blur-3xl" />
          <div className="text-[11px] tracking-[0.28em] uppercase text-white/55">Prezzo stimato</div>
          <div className="mt-1 flex items-baseline justify-between gap-3">
            <div className="text-[34px] leading-none font-extrabold tracking-tight text-white tabular-nums">
              {eurLabel}
            </div>
            {cnyLabel ? <div className="text-xs text-white/50 tabular-nums">{cnyLabel}</div> : null}
          </div>
          <div className="mt-2 text-[11px] text-white/40">
            {bestTile ? <>Miglior prezzo con <span className="text-white/70 font-semibold">{bestTile.label}</span> · spedizione esclusa</> : "Prezzo articolo · spedizione esclusa"}
          </div>
        </div>

        <div className={`mt-5 mb-2 ${sectionLabel}`}>Scegli l&apos;agent</div>
        <div className={`grid grid-cols-2 ${perAgent ? "gap-x-2 gap-y-3 pt-1" : "gap-2"}`}>
          {agentTiles.map((a) => (
            <AgentBtn
              key={a.key}
              href={a.href || undefined}
              label={a.label}
              iconSrc={a.icon}
              variant={a.primary ? "primary" : "secondary"}
              tone={a.tone || undefined}
              price={priceOf(a.key)}
              best={a.key === bestKey}
            />
          ))}
        </div>
        {perAgent ? (
          <div className="mt-2 px-1 text-[10.5px] leading-snug text-white/35">
            Stima con il cambio di ogni agent, aggiornato ogni giorno. Spedizione in Cina e internazionale escluse.
          </div>
        ) : null}

        {opts.withFavorite ? (
          <div className="mt-2 grid">
            <FavoriteButton {...favoriteProps} />
          </div>
        ) : null}

        {originalUrl ? (
          <a
            href={originalUrl}
            target="_blank"
            rel="nofollow noreferrer"
            className="mt-2 inline-flex w-full items-center justify-center gap-2 h-11 px-4 rounded-full border border-dashed border-white/15 bg-transparent text-sm font-semibold text-white/70 transition hover:text-white hover:border-white/30 hover:bg-white/[0.04]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
              <path
                d="M10 14a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1 1M14 10a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1-1"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
            Original link
          </a>
        ) : null}

        <div className="mt-5 pt-5 border-t border-white/10">
          <div className={`mb-3 ${sectionLabel}`}>Assistenza</div>
          <SupportButton {...supportProps} />
        </div>
      </div>
    </div>
  );

  return (
    <main className={`min-h-screen w-full bg-black text-white ${bottomPad}`}>
      {/* backdrop */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(900px_420px_at_50%_0%,rgba(255,255,255,0.08),transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(700px_420px_at_15%_80%,rgba(160,255,220,0.06),transparent_65%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(700px_420px_at_85%_70%,rgba(185,130,255,0.07),transparent_65%)]" />
      </div>

      {/* Topbar */}
      <div className="sticky top-0 z-40 border-b border-white/10 bg-black/60 backdrop-blur-xl">
        <div
          className={[
            "mx-auto w-full max-w-6xl",
            "pl-[calc(16px+env(safe-area-inset-left))] pr-[calc(16px+env(safe-area-inset-right))]",
            "sm:px-6 py-3 flex items-center gap-3",
          ].join(" ")}
        >
          <HomeButton />
          <BackLinkClient
            className="inline-flex items-center justify-center h-10 px-4 rounded-full border border-white/12 bg-white/6 hover:bg-white/10 transition text-sm font-semibold"
          />

          {seller ? (
            <Link
              href={sellerHref}
              prefetch={false}
              className="ml-auto hidden sm:inline-flex items-center gap-1 text-[12px] text-white/50 hover:text-white/85 transition"
            >
              Seller: <span className="text-white/75 font-semibold">{seller}</span> <span aria-hidden>→</span>
            </Link>
          ) : null}
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 pt-6">
        <header className="mb-5">
          <h1 className="text-[26px] leading-[1.08] sm:text-4xl font-extrabold tracking-tight text-white/95">
            {title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {brand ? <MetaPill>Brand: {brand}</MetaPill> : null}
            {seller ? <MetaPill>Seller: {seller}</MetaPill> : null}
            {category ? <MetaPill>Categoria: {category}</MetaPill> : null}
            <MetaPill>Foto: {pics.length || 0}</MetaPill>
            <ViewCounter slug={itemSlug} />
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] items-start">
          <section className="min-w-0 space-y-5">
            <div className="rounded-[28px] border border-white/10 bg-white/[0.04] shadow-[0_30px_120px_rgba(0,0,0,0.55)] overflow-hidden">
              <Gallery images={pics} title={title} />
            </div>

            {/* Telefono: pannello acquisto (il pulsante "Altri agent" delle card porta qui) */}
            <div id="agenti" className="lg:hidden scroll-mt-24">
              {renderBuyPanel({ withFavorite: false })}
            </div>
          </section>

          <aside className="hidden lg:block">
            <div className="sticky top-24">{renderBuyPanel({ withFavorite: true })}</div>
          </aside>
        </div>

        {related.length ? (
          <section className="mt-12">
            <div className="flex items-end justify-between gap-3 mb-4">
              <div>
                <div className={sectionLabel}>Dallo stesso seller</div>
                <h2 className="mt-1 text-xl sm:text-2xl font-extrabold tracking-tight text-white/95">
                  Altri articoli di {seller}
                </h2>
              </div>
              <Link
                href={sellerHref}
                prefetch={false}
                className="shrink-0 inline-flex items-center gap-1 h-9 px-4 rounded-full border border-white/12 bg-white/[0.05] text-[13px] font-semibold text-white/80 hover:bg-white/10 transition"
              >
                Vedi tutti <span aria-hidden>→</span>
              </Link>
            </div>

            <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
              {related.map((r) => {
                const img = r.cover ? toProxyIfNeeded(r.cover, "small") : "";
                const price =
                  typeof r.price_eur === "number" && Number.isFinite(r.price_eur) ? formatEUR(r.price_eur) : "";
                return (
                  <Link
                    key={r.rowNumber}
                    href={`/item/${encodeURIComponent(r.slug)}`}
                    prefetch={false}
                    style={cardAccentStyle(r.slug)}
                    className="group flex flex-col rounded-2xl border border-[color:rgba(var(--accent),0.22)] bg-white/[0.03] overflow-hidden transition duration-300 hover:border-[color:rgba(var(--accent),0.5)] hover:-translate-y-[3px] hover:shadow-[0_20px_60px_rgba(var(--accent),0.2)]"
                  >
                    <div className="relative aspect-[4/3] bg-black/30 overflow-hidden">
                      {img ? (
                        <img
                          src={img}
                          alt={r.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                      ) : null}
                      {price ? (
                        <div className="absolute left-2 top-2 px-2 py-0.5 rounded-full text-[11px] font-semibold border border-white/15 bg-black/45 text-white/90 backdrop-blur">
                          {price}
                        </div>
                      ) : null}
                    </div>
                    <div
                      className="h-[2px] w-full opacity-70 group-hover:opacity-100 transition"
                      style={{ background: "linear-gradient(90deg, transparent, rgba(var(--accent),0.9), transparent)" }}
                    />
                    <div
                      className="p-2.5 flex-1"
                      style={{ background: "linear-gradient(180deg, rgba(var(--accent),0.10) 0%, transparent 100%)" }}
                    >
                      <div className="text-[12px] font-semibold leading-tight text-white/90 line-clamp-2 min-h-[2.5em]">
                        {r.title}
                      </div>
                      {r.category ? <div className="mt-1 text-[11px] text-white/45 truncate">{r.category}</div> : null}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null}
      </div>

      {/* Mobile bottom bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-black/72 backdrop-blur-xl">
        <div
          className={[
            "mx-auto w-full max-w-6xl",
            "pl-[calc(16px+env(safe-area-inset-left))] pr-[calc(16px+env(safe-area-inset-right))]",
            "pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]",
          ].join(" ")}
        >
          <div className="rounded-3xl border border-white/10 bg-white/[0.05] p-3 shadow-[0_20px_90px_rgba(0,0,0,0.55)]">
            <div className="flex items-baseline justify-between gap-3">
              <div className="text-[11px] text-white/55 tracking-[0.22em] uppercase">Prezzo stimato</div>
              <div className="text-[16px] font-extrabold text-white/95 tabular-nums">{eurLabel}</div>
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2">
              <AgentBtn
                href={vigorbuyUrl || undefined}
                label="VigorBuy"
                iconSrc="/agents/vigorbuy.png"
                variant="primary"
              />
              <div className="grid">
                <FavoriteButton {...favoriteProps} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
