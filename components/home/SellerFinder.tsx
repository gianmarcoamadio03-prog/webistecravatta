"use client";

// 02 · Best Seller — "Trova il seller giusto"
// Scegli un brand → vedi quali seller lo fanno, chi è specializzato,
// e apri i loro articoli nella spreadsheet o lo store ufficiale.
import Link from "next/link";
import { useMemo, useState, type CSSProperties } from "react";
import { cardAccentRgb } from "@/src/lib/cardAccent";

export type FinderSeller = { name: string; spreadsheetSeller: string; officialUrl: string; brandCount: number; brands: string[] };
export type FinderBrand = { id: string; name: string; cover: string; sellers: FinderSeller[] };

const TONE = "56, 189, 248";

function norm(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

function SellerRow({ s, brand, i }: { s: FinderSeller; brand: string; i: number }) {
  const tone = cardAccentRgb(s.name);
  const specialist = s.brandCount > 0 && s.brandCount <= 3;
  const others = s.brands.filter((b) => norm(b) !== norm(brand));
  const sheetHref = `/spreadsheet?seller=${encodeURIComponent(s.spreadsheetSeller || s.name)}`;
  return (
    <div
      className="cc-row relative flex min-w-0 items-center gap-3 rounded-2xl border p-3 sm:p-3.5 transition duration-300 hover:-translate-y-0.5"
      style={{ borderColor: `rgba(${tone},0.25)`, background: `linear-gradient(100deg, rgba(${tone},0.10), rgba(255,255,255,0.02) 60%)`, animationDelay: `${i * 55}ms` } as CSSProperties}
    >
      {/* nodo di arrivo della linea */}
      <span aria-hidden="true" className="absolute -left-[7px] top-1/2 hidden h-3 w-3 -translate-y-1/2 rounded-full border-2 border-[#0b0b10] lg:block" style={{ background: `rgb(${tone})`, boxShadow: `0 0 10px rgba(${tone},0.8)` }} />

      <span
        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-[17px] font-extrabold"
        style={{ background: `rgba(${tone},0.2)`, color: `rgb(${tone})`, boxShadow: `inset 0 0 0 1px rgba(${tone},0.45)` }}
      >
        {s.name.slice(0, 1).toUpperCase()}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
          <span className="truncate text-[15px] font-bold text-white">{s.name}</span>
          {specialist ? (
            <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-amber-300">★ Specialista</span>
          ) : (
            <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-white/50">Multi-brand</span>
          )}
        </div>
        <div className="mt-0.5 truncate text-[12px] text-white/45">
          {others.length ? `Fa anche: ${others.slice(0, 3).join(", ")}${others.length > 3 ? ` +${others.length - 3}` : ""}` : `Solo ${brand}`}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <Link
          href={sheetHref}
          prefetch={false}
          aria-label={`Articoli di ${s.name}`}
          className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-[12.5px] font-bold text-white transition hover:brightness-110"
          style={{ background: `linear-gradient(110deg, rgb(${TONE}), rgba(${TONE},0.65))` }}
        >
          <span className="hidden sm:inline">Articoli</span> <span aria-hidden="true">→</span>
        </Link>
        {s.officialUrl ? (
          <a
            href={s.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Store ufficiale"
            aria-label={`Store ufficiale di ${s.name}`}
            className="grid h-9 w-9 place-items-center rounded-full border border-white/12 bg-white/[0.04] text-white/70 transition hover:bg-white/[0.1] hover:text-white"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true"><path d="M8 4H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-3M11 4h5v5M16 4 9 11" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </a>
        ) : null}
      </div>
    </div>
  );
}

export default function SellerFinder({ brands, totalSellers }: { brands: FinderBrand[]; totalSellers: number }) {
  // brand con più seller per primi
  const sorted = useMemo(() => [...brands].filter((b) => b.sellers.length).sort((a, b) => b.sellers.length - a.sellers.length), [brands]);
  const [selId, setSelId] = useState(sorted[0]?.id ?? "");
  const [q, setQ] = useState("");

  const shown = useMemo(() => {
    const n = norm(q);
    const list = n ? sorted.filter((b) => norm(b.name).includes(n)) : sorted;
    return list.slice(0, n ? 40 : 12);
  }, [sorted, q]);

  const sel = sorted.find((b) => b.id === selId) ?? shown[0] ?? sorted[0];
  const sellers = useMemo(
    () => (sel ? [...sel.sellers].sort((a, b) => (a.brandCount <= 3 ? 0 : 1) - (b.brandCount <= 3 ? 0 : 1) || a.brandCount - b.brandCount) : []),
    [sel]
  );

  return (
    <section id="sellers" className="relative isolate overflow-hidden py-24 sm:py-28 scroll-mt-16">
      <style>{`
        @keyframes ccRowIn { from { opacity: 0; transform: translateX(14px) } to { opacity: 1; transform: none } }
        .cc-row { animation: ccRowIn .4s cubic-bezier(.2,.8,.2,1) both }
        @keyframes ccDash { to { stroke-dashoffset: -24 } }
        .cc-wire { animation: ccDash 1.2s linear infinite }
        @media (prefers-reduced-motion: reduce) { .cc-row, .cc-wire { animation: none } }
      `}</style>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/12 to-transparent" />
        <div className="absolute left-1/2 top-10 h-[420px] w-[900px] -translate-x-1/2 rounded-full opacity-[0.16] blur-[110px]" style={{ background: `rgb(${TONE})` }} />
      </div>

      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        {/* intestazione */}
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-[660px]">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl border text-[13px] font-extrabold" style={{ background: `rgba(${TONE},0.16)`, borderColor: `rgba(${TONE},0.45)`, color: `rgb(${TONE})`, boxShadow: `0 0 20px rgba(${TONE},0.3)` }}>02</span>
              <span className="text-[11px] font-bold uppercase tracking-[0.22em]" style={{ color: `rgb(${TONE})` }}>Best Seller</span>
            </div>
            <h2 className="mt-4 text-[38px] font-extrabold leading-[1.02] tracking-[-0.035em] text-white sm:text-[50px]">Trova il seller giusto</h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-white/55">
              Scegli il brand che cerchi: ti mostriamo quali seller lo fanno, chi è specializzato e dove vedere i loro articoli.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex">
              <div className="pr-5">
                <div className="text-[21px] font-extrabold text-white tabular-nums">{sorted.length}</div>
                <div className="text-[11px] uppercase tracking-[0.08em] text-white/45">Brand</div>
              </div>
              <div className="border-l border-white/10 px-5">
                <div className="text-[21px] font-extrabold text-white tabular-nums">{totalSellers}</div>
                <div className="text-[11px] uppercase tracking-[0.08em] text-white/45">Seller</div>
              </div>
            </div>
            <Link
              href="/sellers"
              prefetch={false}
              className="group inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14px] font-bold text-white transition hover:brightness-110"
              style={{ background: `linear-gradient(110deg, rgb(${TONE}), rgba(${TONE},0.65))`, boxShadow: `0 12px 36px rgba(${TONE},0.3)` }}
            >
              Guida completa <span className="transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
          </div>
        </div>

        {sorted.length ? (
          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-0">
            {/* SINISTRA: scegli il brand */}
            <div className="min-w-0 rounded-[26px] border border-white/10 bg-white/[0.025] p-4 sm:p-5 lg:rounded-r-none lg:border-r-0">
              <div className="flex items-center justify-between gap-3">
                <div className="text-[13px] font-bold text-white/80">1 · Scegli il brand</div>
                <div className="relative w-[200px] max-w-[55%]">
                  <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-300" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2" /><path d="m20 20-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Cerca brand…"
                    className="h-9 w-full rounded-full border border-sky-300/25 bg-sky-400/[0.06] pl-9 pr-3 text-[16px] sm:text-[13px] text-white placeholder:text-white/35 outline-none focus:border-sky-300/60"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                  />
                </div>
              </div>

              <div className="-mx-4 mt-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:max-h-[420px] sm:grid-cols-3 sm:overflow-y-auto sm:overflow-x-visible sm:px-0 sm:pr-1 [scrollbar-width:none]">
                {shown.map((b) => {
                  const on = sel?.id === b.id;
                  const tone = cardAccentRgb(b.name);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelId(b.id)}
                      aria-pressed={on}
                      className="group relative h-[86px] w-[150px] shrink-0 snap-start overflow-hidden rounded-2xl border text-left transition duration-300 outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 sm:w-auto"
                      style={{
                        borderColor: on ? `rgba(${TONE},0.85)` : "rgba(255,255,255,0.1)",
                        boxShadow: on ? `0 0 0 1px rgba(${TONE},0.6), 0 12px 34px rgba(${TONE},0.3)` : "none",
                        background: `linear-gradient(135deg, rgba(${tone},0.28), #101015 70%)`,
                      }}
                    >
                      {b.cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={b.cover} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-45 transition duration-500 group-hover:scale-105 group-hover:opacity-60" />
                      ) : null}
                      <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                      <span className="absolute bottom-2.5 left-3 right-3">
                        <span className="block truncate text-[14px] font-extrabold uppercase tracking-tight text-white">{b.name}</span>
                        <span className="text-[11px] text-white/60">{b.sellers.length} {b.sellers.length === 1 ? "seller" : "seller"}</span>
                      </span>
                      {on ? <span className="absolute right-2.5 top-2.5 grid h-6 w-6 place-items-center rounded-full bg-sky-400 text-[12px] font-black text-[#071018]">✓</span> : null}
                    </button>
                  );
                })}
                {!shown.length ? <div className="col-span-full py-8 text-center text-[13px] text-white/45">Nessun brand trovato.</div> : null}
              </div>
            </div>

            {/* DESTRA: i seller del brand scelto */}
            <div className="relative min-w-0 rounded-[26px] border p-4 sm:p-5 lg:rounded-l-none" style={{ borderColor: `rgba(${TONE},0.3)`, background: `linear-gradient(160deg, rgba(${TONE},0.10), rgba(10,10,14,0.9) 55%)` }}>
              {/* fili che collegano il brand ai seller */}
              <svg aria-hidden="true" className="pointer-events-none absolute -left-px top-0 hidden h-full w-10 lg:block" viewBox="0 0 40 100" preserveAspectRatio="none">
                <path d="M0 50 C 20 50, 20 20, 40 20 M0 50 C 20 50, 20 50, 40 50 M0 50 C 20 50, 20 80, 40 80" stroke={`rgba(${TONE},0.5)`} strokeWidth="0.6" fill="none" strokeDasharray="3 3" className="cc-wire" vectorEffect="non-scaling-stroke" />
              </svg>

              <div className="flex items-center justify-between gap-3">
                <div className="text-[13px] font-bold text-white/80">2 · Chi lo fa</div>
                {sel ? (
                  <span className="truncate rounded-full px-3 py-1 text-[12px] font-bold uppercase tracking-[0.06em]" style={{ background: `rgba(${TONE},0.16)`, color: `rgb(${TONE})` }}>
                    {sel.name}
                  </span>
                ) : null}
              </div>

              <div key={sel?.id} className="mt-4 grid max-h-[420px] gap-2.5 overflow-auto lg:pl-3 pr-1">
                {sellers.map((s, i) => <SellerRow key={s.name} s={s} brand={sel?.name || ""} i={i} />)}
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-xl bg-white/[0.03] px-3 py-2.5 text-[12px] leading-snug text-white/50">
                <span className="text-amber-300">★</span>
                <span><b className="text-white/75">Specialista</b> = fa pochi brand, quindi di solito li cura meglio. <b className="text-white/75">Multi-brand</b> = ha più scelta.</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-12 rounded-[26px] border border-white/10 bg-white/[0.025] p-10 text-center">
            <p className="text-white/55">La guida dei seller è in aggiornamento.</p>
            <Link href="/sellers" prefetch={false} className="mt-4 inline-flex h-10 items-center rounded-full border border-sky-300/35 px-4 text-[13px] font-semibold text-sky-300">
              Apri la guida →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
