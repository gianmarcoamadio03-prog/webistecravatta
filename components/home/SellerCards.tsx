"use client";

// 02 · Best Seller — "Seller"
// Mazzo a ventaglio: ogni seller è una carta con la foto di un suo articolo,
// i brand che tratta e statistiche vere (brand, articoli, categorie).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { SellerCardData } from "@/data/homeData";
import { cardAccentRgb } from "@/src/lib/cardAccent";

const TONE = "56, 189, 248";

/** Etichetta in alto: che tipo di seller è (dai dati veri). */
function kindOf(c: SellerCardData) {
  const n = c.brands.length;
  if (n > 0 && n <= 3) return "Specialista";
  if (n > 3) return "Multi-brand";
  return c.categories[0] || "Seller";
}

function subtitle(c: SellerCardData) {
  if (c.brands.length) return c.brands.slice(0, 2).join(" · ") + (c.brands.length > 2 ? ` +${c.brands.length - 2}` : "");
  if (c.categories.length) return c.categories.slice(0, 2).join(" · ");
  return "Seller della community";
}

function fmt(n: number) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function Card({ c, active }: { c: SellerCardData; active: boolean }) {
  const t = cardAccentRgb(c.name);
  // solo statistiche reali: niente "—"
  const all: [string, string][] = [];
  if (c.brands.length) all.push([String(c.brands.length), "Brand"]);
  if (c.itemCount) all.push([fmt(c.itemCount), "Articoli"]);
  if (c.categories.length) all.push([String(c.categories.length), "Categorie"]);
  if (c.officialUrl) all.push(["✓", "Sito"]);
  if (c.itemCount) all.push(["✓", "In sheet"]);
  const stats = all.slice(0, 3);
  return (
    <div
      className="rounded-[22px] p-[2px]"
      style={{
        background: `linear-gradient(150deg, rgb(${t}), rgba(${t},0.2) 40%, rgba(255,255,255,0.55) 50%, rgba(${t},0.2) 60%, rgb(${t}))`,
        boxShadow: active ? `0 34px 80px rgba(0,0,0,0.65), 0 0 60px rgba(${t},0.45)` : `0 24px 60px rgba(0,0,0,0.6), 0 0 30px rgba(${t},0.2)`,
      }}
    >
      <div className="relative overflow-hidden rounded-[20px] p-3.5 sm:p-4" style={{ background: `radial-gradient(260px 180px at 50% 0%, rgba(${t},0.42), transparent 70%), #0f0f15` }}>
        {/* riflesso olografico */}
        {active ? (
          <span aria-hidden="true" className="cc-holo pointer-events-none absolute inset-0 opacity-40 mix-blend-screen" style={{ background: "linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.35) 45%, rgba(125,211,252,0.25) 50%, transparent 62%)", backgroundSize: "250% 100%" }} />
        ) : null}

        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-[0.2em]" style={{ color: `rgb(${t})` }}>{kindOf(c)}</span>
          {c.officialUrl ? (
            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: `rgba(${t},0.16)`, color: `rgb(${t})` }}>
              <svg viewBox="0 0 20 20" className="h-3 w-3" fill="currentColor" aria-hidden="true"><path d="M10 1.5 12.2 3l2.6-.2.9 2.5 2.2 1.4-.8 2.5.8 2.5-2.2 1.4-.9 2.5-2.6-.2L10 16.9 7.8 15.4l-2.6.2-.9-2.5L2.1 11.7l.8-2.5-.8-2.5 2.2-1.4.9-2.5 2.6.2z" /></svg>
              Store
            </span>
          ) : null}
        </div>

        <div className="relative mt-2.5 aspect-[4/3] overflow-hidden rounded-[14px] border border-white/12" style={{ background: `linear-gradient(160deg, rgba(${t},0.5), #1a1a22)` }}>
          {c.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.cover} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <span className="absolute inset-0 grid place-items-center text-[56px] font-black text-white/90">{c.name.slice(0, 1).toUpperCase()}</span>
          )}
          <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
          <span
            className="absolute bottom-2 left-2 grid h-9 w-9 place-items-center rounded-xl text-[15px] font-black text-white"
            style={{ background: `rgba(${t},0.85)`, boxShadow: `0 0 16px rgba(${t},0.6)` }}
          >
            {c.name.slice(0, 1).toUpperCase()}
          </span>
        </div>

        <div className="mt-3 truncate text-[19px] font-extrabold leading-tight text-white">{c.name}</div>
        <div className="truncate text-[12px] text-white/55">{subtitle(c)}</div>

        <div className="mt-3 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.max(stats.length, 1)}, minmax(0, 1fr))` }}>
          {stats.map(([v, l]) => (
            <div key={l} className="rounded-[10px] px-1 py-1.5 text-center" style={{ background: `rgba(${t},0.13)` }}>
              <div className="text-[15px] font-extrabold tabular-nums text-white">{v}</div>
              <div className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-white/50">{l}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function SellerCards({ cards }: { cards: SellerCardData[] }) {
  const router = useRouter();
  const [idx, setIdx] = useState(0);
  const [narrow, setNarrow] = useState(false);
  const touch = useRef<number | null>(null);
  const n = cards.length;

  useEffect(() => {
    const onR = () => setNarrow(window.innerWidth < 768);
    onR();
    window.addEventListener("resize", onR);
    return () => window.removeEventListener("resize", onR);
  }, []);

  const go = useCallback((d: number) => setIdx((i) => (n ? (i + d + n) % n : 0)), [n]);

  const cur = cards[idx];
  const sheetHref = cur ? `/spreadsheet?order=default&seller=${encodeURIComponent(cur.sheetSeller)}` : "/spreadsheet";

  // posizione di ogni carta rispetto a quella centrale (ventaglio)
  function layout(i: number): CSSProperties {
    let off = i - idx;
    if (off > n / 2) off -= n;
    if (off < -n / 2) off += n;
    const a = Math.abs(off);
    const visible = a <= (narrow ? 1 : 2);
    const gap = narrow ? 118 : 190;
    const x = off * gap - Math.sign(off) * (a > 1 ? (narrow ? 0 : 20) : 0);
    const y = a * a * (narrow ? 10 : 14);
    const rot = off * (narrow ? 7 : 6);
    const scale = off === 0 ? 1 : a === 1 ? 0.88 : 0.8;
    return {
      transform: `translate(-50%, 0) translateX(${x}px) translateY(${y}px) rotate(${rot}deg) scale(${scale})`,
      zIndex: 10 - a,
      opacity: visible ? (a === 0 ? 1 : a === 1 ? 0.92 : 0.7) : 0,
      pointerEvents: visible ? "auto" : "none",
      filter: a === 0 ? "none" : `brightness(${a === 1 ? 0.8 : 0.6})`,
    };
  }

  return (
    <section id="sellers" className="relative isolate overflow-x-clip py-24 sm:py-28 scroll-mt-16">
      <style>{`
        @keyframes ccHolo { 0% { background-position: 120% 0 } 100% { background-position: -120% 0 } }
        .cc-holo { animation: ccHolo 3.5s ease-in-out infinite }
        @media (prefers-reduced-motion: reduce) { .cc-holo { animation: none } .cc-card { transition: none !important } }
      `}</style>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" style={{ WebkitMaskImage: "linear-gradient(180deg, transparent 0%, #000 22%, #000 78%, transparent 100%)", maskImage: "linear-gradient(180deg, transparent 0%, #000 22%, #000 78%, transparent 100%)" }}>
        <div className="absolute left-1/2 top-[14%] h-[420px] w-[900px] -translate-x-1/2 rounded-full opacity-[0.16] blur-[110px]" style={{ background: `rgb(${TONE})` }} />
        <div className="absolute left-1/2 top-[55%] h-[360px] w-[520px] -translate-x-1/2 rounded-full opacity-[0.14] blur-[100px]" style={{ background: `rgb(${cur ? cardAccentRgb(cur.name) : TONE})`, transition: "background .5s" }} />
      </div>

      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        {/* intestazione */}
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-[640px]">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl border text-[13px] font-extrabold" style={{ background: `rgba(${TONE},0.16)`, borderColor: `rgba(${TONE},0.45)`, color: `rgb(${TONE})`, boxShadow: `0 0 20px rgba(${TONE},0.3)` }}>02</span>
              <span className="text-[11px] font-bold uppercase tracking-[0.22em]" style={{ color: `rgb(${TONE})` }}>Best Seller</span>
            </div>
            <h2 className="mt-4 text-[44px] font-extrabold leading-[1.0] tracking-[-0.04em] text-white sm:text-[60px]">
              Seller
            </h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-white/55">
              Dietro ogni articolo c&apos;è un seller. Qui trovi quelli che la community usa davvero: cosa vendono, quanti brand coprono e un clic per aprire il loro catalogo.
            </p>
          </div>
          <Link
            href="/sellers"
            prefetch={false}
            className="group inline-flex h-11 w-fit items-center gap-2 rounded-full px-5 text-[14px] font-bold text-white transition hover:brightness-110"
            style={{ background: `linear-gradient(110deg, rgb(${TONE}), rgba(${TONE},0.65))`, boxShadow: `0 12px 36px rgba(${TONE},0.3)` }}
          >
            Tutti i seller <span className="transition-transform group-hover:translate-x-0.5">→</span>
          </Link>
        </div>

        {n ? (
          <>
            {/* mazzo */}
            <div
              className="relative mx-auto mt-12 h-[360px] max-w-[1000px] select-none sm:mt-14 sm:h-[460px]"
              onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touch.current == null) return;
                const dx = e.changedTouches[0].clientX - touch.current;
                if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
                touch.current = null;
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") go(1);
                if (e.key === "ArrowLeft") go(-1);
              }}
              role="region"
              aria-roledescription="carosello"
              aria-label="Carte dei seller"
            >
              {cards.map((c, i) => {
                const active = i === idx;
                return (
                  <button
                    key={c.sheetSeller + i}
                    type="button"
                    onClick={() => (active ? router.push(`/spreadsheet?order=default&seller=${encodeURIComponent(c.sheetSeller)}`) : setIdx(i))}
                    aria-label={active ? `Vedi gli articoli di ${c.name}` : `Mostra la carta di ${c.name}`}
                    className="cc-card absolute left-1/2 top-0 w-[220px] text-left outline-none transition-[transform,opacity,filter] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] focus-visible:ring-2 focus-visible:ring-sky-300/60 rounded-[22px] sm:w-[260px]"
                    style={layout(i)}
                  >
                    <div className={active ? "transition-transform duration-300 hover:-translate-y-2" : ""}>
                      <Card c={c} active={active} />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* comandi */}
            {cur ? (
              <div className="mt-2 flex items-center justify-center gap-2 sm:gap-2.5">
                <button type="button" onClick={() => go(-1)} aria-label="Carta precedente" className="grid h-11 w-11 place-items-center rounded-full border border-white/12 bg-white/[0.04] text-[18px] text-white/80 transition hover:bg-white/[0.1]">‹</button>
                <Link
                  href={sheetHref}
                  prefetch={false}
                  className="group inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14px] font-bold text-white transition hover:brightness-110"
                  style={{ background: `linear-gradient(110deg, rgb(${TONE}), rgba(${TONE},0.65))`, boxShadow: `0 12px 36px rgba(${TONE},0.3)` }}
                >
                  <span className="sm:hidden">Vedi articoli</span>
                  <span className="hidden sm:inline">Vedi gli articoli di {cur.name}</span>
                  <span className="transition-transform group-hover:translate-x-0.5">→</span>
                </Link>
                {cur.officialUrl ? (
                  <a href={cur.officialUrl} target="_blank" rel="noopener noreferrer" aria-label={`Store ufficiale di ${cur.name}`} className="inline-flex h-11 items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 sm:px-4 text-[13px] font-semibold text-white/80 transition hover:bg-white/[0.1]">
                    <span className="hidden sm:inline">Store</span> ↗
                  </a>
                ) : null}
                <button type="button" onClick={() => go(1)} aria-label="Carta successiva" className="grid h-11 w-11 place-items-center rounded-full border border-white/12 bg-white/[0.04] text-[18px] text-white/80 transition hover:bg-white/[0.1]">›</button>
              </div>
            ) : null}

            {/* puntini + legenda */}
            <div className="mt-5 flex justify-center gap-1.5" aria-hidden="true">
              {cards.map((c, i) => (
                <span key={i} className="h-1.5 rounded-full transition-all duration-300" style={{ width: i === idx ? 22 : 6, background: i === idx ? `rgb(${TONE})` : "rgba(255,255,255,0.2)" }} />
              ))}
            </div>
          </>
        ) : (
          <div className="mt-12 rounded-[26px] border border-white/10 bg-white/[0.025] p-10 text-center text-white/55">
            Il mazzo dei seller è in aggiornamento.
          </div>
        )}
      </div>
    </section>
  );
}
