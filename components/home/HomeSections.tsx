// components/home/HomeSections.tsx
// Sezioni della home sotto la vetrina:
//  03 · Haul        → pacchi su un nastro trasportatore
//  04 · Coupon      → bigliettini sconto
import Link from "next/link";
import type { ReactNode } from "react";
import type { Haul } from "@/data/haulsFromSheet";
import { toProxyIfNeeded } from "@/src/lib/imgProxy";

const T = { haul: "251, 146, 60", coupon: "52, 211, 153" };
const TG_LINK = "https://t.me/addlist/o6IIDaHApiQ2MzM0";

/* ---------------- intestazione comune ---------------- */

function SectionHead({
  n, eyebrow, title, text, tone, children,
}: { n: string; eyebrow: string; title: string; text: string; tone: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div className="max-w-[640px]">
        <div className="flex items-center gap-3">
          <span
            className="grid h-9 w-9 place-items-center rounded-xl border text-[13px] font-extrabold tabular-nums"
            style={{ background: `rgba(${tone},0.16)`, borderColor: `rgba(${tone},0.45)`, color: `rgb(${tone})`, boxShadow: `0 0 20px rgba(${tone},0.3)` }}
          >
            {n}
          </span>
          <span className="text-[11px] font-bold uppercase tracking-[0.22em]" style={{ color: `rgb(${tone})` }}>{eyebrow}</span>
        </div>
        <h2 className="mt-4 text-[38px] font-extrabold leading-[1.02] tracking-[-0.035em] text-white sm:text-[50px]">{title}</h2>
        <p className="mt-3 text-[15.5px] leading-relaxed text-white/55">{text}</p>
      </div>
      {children ? <div className="flex flex-wrap gap-2.5">{children}</div> : null}
    </div>
  );
}

function Cta({ href, tone, children, external }: { href: string; tone: string; children: ReactNode; external?: boolean }) {
  const cls = "group inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14px] font-bold text-white transition hover:brightness-110";
  const style = { background: `linear-gradient(110deg, rgb(${tone}), rgba(${tone},0.65))`, boxShadow: `0 12px 36px rgba(${tone},0.3)` };
  const inner = (<>{children}<span className="transition-transform group-hover:translate-x-0.5">→</span></>);
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls} style={style}>{inner}</a>
  ) : (
    <Link href={href} prefetch={false} className={cls} style={style}>{inner}</Link>
  );
}

function GhostCta({ href, tone, children, external }: { href: string; tone: string; children: ReactNode; external?: boolean }) {
  const cls = "inline-flex h-11 items-center gap-2 rounded-full border px-5 text-[14px] font-semibold transition hover:bg-white/[0.06]";
  const style = { borderColor: `rgba(${tone},0.35)`, color: `rgb(${tone})`, background: `rgba(${tone},0.06)` };
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls} style={style}>{children}</a>
  ) : (
    <Link href={href} prefetch={false} className={cls} style={style}>{children}</Link>
  );
}

function SectionShell({ id, tone, children }: { id: string; tone: string; children: ReactNode }) {
  return (
    <section id={id} className="relative isolate overflow-x-clip py-24 sm:py-28 scroll-mt-16">
      {/* sfondo colorato che sfuma nel nero in alto e in basso: nessuna linea tra le sezioni */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" style={{ WebkitMaskImage: "linear-gradient(180deg, transparent 0%, #000 22%, #000 78%, transparent 100%)", maskImage: "linear-gradient(180deg, transparent 0%, #000 22%, #000 78%, transparent 100%)" }}>
        <div className="absolute left-1/2 top-[18%] h-[460px] w-[900px] -translate-x-1/2 rounded-full opacity-[0.16] blur-[110px]" style={{ background: `rgb(${tone})` }} />
      </div>
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">{children}</div>
    </section>
  );
}

/* ======================================================
   03 · HAUL — i pacchi
   ====================================================== */

function Barcode() {
  const w = [2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2];
  return (
    <div className="flex h-6 items-stretch gap-[1.5px]" aria-hidden="true">
      {w.map((x, i) => <span key={i} className="bg-neutral-900" style={{ width: x }} />)}
    </div>
  );
}

function Parcel({ h, i }: { h: Haul | null; i: number }) {
  const rot = [-4, 2.5, -1.5][i % 3];
  const cover = h?.cover ? toProxyIfNeeded(h.cover, "small") : "";
  const body = (
    <div
      className="group relative mx-auto w-full max-w-[330px] sm:max-w-none transition duration-500 hover:-translate-y-3"
      style={{ transform: `rotate(${rot}deg)` }}
    >
      {/* scatola */}
      <div
        className="relative aspect-[1/0.86] rounded-[14px] p-3 shadow-[0_30px_60px_rgba(0,0,0,0.55),inset_0_-10px_30px_rgba(0,0,0,0.25),inset_0_2px_0_rgba(255,255,255,0.15)]"
        style={{ background: "linear-gradient(160deg, #d29a5c, #b07440 60%, #8f5b30)" }}
      >
        {/* nastro adesivo */}
        <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-[18%] -translate-x-1/2 bg-[#e8c79a]/55 mix-blend-screen" />
        <span aria-hidden="true" className="absolute inset-x-0 top-[38%] h-[3px] bg-black/15" />

        {/* polaroid con la foto dell'haul */}
        <div className="absolute left-3 top-3 w-[44%] rotate-[-5deg] rounded-[4px] bg-[#f6f3ee] p-1.5 pb-4 shadow-[0_8px_20px_rgba(0,0,0,0.35)] transition duration-500 group-hover:rotate-[-9deg] group-hover:scale-105">
          <div className="aspect-square overflow-hidden rounded-[2px] bg-neutral-300">
            {cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full place-items-center text-[26px]">📸</div>
            )}
          </div>
          <span aria-hidden="true" className="absolute -top-2 left-1/2 h-4 w-10 -translate-x-1/2 rotate-[4deg] bg-amber-100/70" />
        </div>

        {/* etichetta di spedizione */}
        <div className="absolute bottom-3 right-3 w-[52%] rounded-[6px] bg-[#fbfaf7] p-2 text-neutral-900 shadow-[0_6px_16px_rgba(0,0,0,0.3)]">
          <div className="flex items-center justify-between text-[8.5px] font-black uppercase tracking-[0.12em]">
            <span>Cravatta Post</span>
            <span className="rounded bg-emerald-600 px-1 text-white">QC ✓</span>
          </div>
          <div className="mt-1 truncate text-[11px] font-extrabold leading-tight">{h?.title || "Il tuo haul"}</div>
          <div className="mt-1 grid grid-cols-2 gap-x-2 text-[9px] leading-tight">
            <span className="text-neutral-500">PESO</span>
            <span className="text-neutral-500">AGENT</span>
            <span className="truncate font-bold">{h?.weight || "—"}</span>
            <span className="truncate font-bold">{h?.agent || "—"}</span>
          </div>
          <div className="mt-1.5 flex items-end justify-between gap-2">
            <Barcode />
            <span className="text-[9px] font-bold tabular-nums">{h ? `${h.items.length || h.photos.length} pz` : ""}</span>
          </div>
        </div>

        {/* simbolo "fragile" */}
        <span aria-hidden="true" className="absolute right-3 top-3 flex gap-0.5 text-[15px] font-black leading-none text-black/35">↑↑</span>
      </div>
    </div>
  );
  return h ? (
    <Link href={`/hauls/${encodeURIComponent(h.id)}`} prefetch={false} aria-label={h.title}>{body}</Link>
  ) : (
    <Link href="/hauls" prefetch={false} aria-label="Haul">{body}</Link>
  );
}

export function HaulParcels({ hauls }: { hauls: Haul[] }) {
  const list: (Haul | null)[] = hauls.slice(0, 3);
  while (list.length < 3) list.push(null);
  return (
    <SectionShell id="hauls" tone={T.haul}>
      <style>{`
        @keyframes ccBelt { from { background-position: 0 0 } to { background-position: 48px 0 } }
        .cc-belt { animation: ccBelt 1.6s linear infinite }
        @media (prefers-reduced-motion: reduce) { .cc-belt { animation: none } }
      `}</style>
      <SectionHead
        n="03"
        eyebrow="Haul"
        title="Pacchi arrivati"
        text="Gli acquisti veri della community: foto, peso e agent usato. Così sai cosa aspettarti prima di ordinare."
        tone={T.haul}
      >
        <Cta href="/hauls" tone={T.haul}>Scopri gli Haul</Cta>
        <GhostCta href={TG_LINK} tone={T.haul} external>Condividi il tuo</GhostCta>
      </SectionHead>

      <div className="relative mt-14">
        <div className="grid grid-cols-1 gap-10 px-2 sm:grid-cols-3 sm:gap-8 sm:px-6">
          {list.map((h, i) => <Parcel key={h?.id || `p${i}`} h={h} i={i} />)}
        </div>
        {/* nastro trasportatore */}
        <div className="relative mt-6 hidden sm:block">
          <div
            className="cc-belt h-5 rounded-full border border-white/10"
            style={{ backgroundImage: "repeating-linear-gradient(90deg, #1c1c22 0 24px, #26262e 24px 48px)" }}
          />
          <div className="mx-6 flex justify-between">
            {Array.from({ length: 7 }).map((_, i) => (
              <span key={i} className="mt-1 h-3 w-3 rounded-full border border-white/15 bg-[#18181e]" />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-3 sm:grid-cols-3">
        {[
          ["📸", "Foto reali", "Come arriva davvero l'articolo, non le foto del seller."],
          ["⚖️", "Peso e dimensioni", "Per stimare la spedizione prima di ordinare."],
          ["🛫", "Agent usato", "Scopri quale agent ha usato la community."],
        ].map(([e, t, d]) => (
          <div key={t} className="flex items-start gap-3 rounded-2xl border p-4" style={{ borderColor: `rgba(${T.haul},0.18)`, background: `rgba(${T.haul},0.05)` }}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[17px]" style={{ background: `rgba(${T.haul},0.16)` }}>{e}</span>
            <div>
              <div className="text-[14px] font-bold text-white">{t}</div>
              <div className="text-[13px] text-white/50">{d}</div>
            </div>
          </div>
        ))}
      </div>
    </SectionShell>
  );
}

/* ======================================================
   04 · COUPON — i bigliettini
   ====================================================== */

const TICKETS = [
  { agent: "VigorBuy", logo: "/agents/vigorbuy.png", tone: "244, 63, 94", kind: "Benvenuto", title: "Coupon di benvenuto" },
  { agent: "BoonBuy", logo: "/agents/boonbuy.png", tone: "251, 191, 36", kind: "Spedizione", title: "Sconto spedizione" },
  { agent: "USFans", logo: "/agents/usfans.png", tone: "99, 102, 241", kind: "Nuovi utenti", title: "Coupon nuovi utenti" },
  { agent: "BBDBuy", logo: "/agents/bbdbuy.png", tone: "255, 90, 31", kind: "Primo ordine", title: "Sconto primo ordine" },
];

const TICKET_MASK =
  "radial-gradient(circle 11px at 0 50%, transparent 97%, #000) left / 51% 100% no-repeat, radial-gradient(circle 11px at 100% 50%, transparent 97%, #000) right / 51% 100% no-repeat";

function Ticket({ t, i }: { t: (typeof TICKETS)[number]; i: number }) {
  const rot = [-5, 3, -2, 4][i % 4];
  return (
    <div className="group relative transition duration-500 hover:z-10 hover:-translate-y-2 hover:rotate-0" style={{ transform: `rotate(${rot}deg)` }}>
      <div
        className="relative flex h-[132px] overflow-hidden shadow-[0_24px_50px_rgba(0,0,0,0.5)]"
        style={{
          WebkitMask: TICKET_MASK,
          mask: TICKET_MASK,
          background: `linear-gradient(120deg, rgba(${t.tone},0.95), rgba(${t.tone},0.55) 38%, #16161c 38.2%, #101015)`,
          borderRadius: 16,
        }}
      >
        {/* matrice con il logo */}
        <div className="flex w-[38%] flex-col items-center justify-center gap-1.5 px-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={t.logo} alt="" className="h-11 w-11 rounded-[12px] bg-white object-cover ring-2 ring-white/40" />
          <span className="text-[12px] font-extrabold text-white drop-shadow">{t.agent}</span>
        </div>

        {/* perforazione */}
        <span aria-hidden="true" className="my-3 w-0 border-l-2 border-dashed border-white/25" />

        {/* parte principale */}
        <div className="relative min-w-0 flex-1 px-4 py-3">
          <div className="text-[9.5px] font-bold uppercase tracking-[0.2em]" style={{ color: `rgb(${t.tone})` }}>Coupon · {t.kind}</div>
          <div className="mt-0.5 text-[16px] font-extrabold leading-tight text-white">{t.title}</div>
          <div className="mt-2.5 flex items-center gap-2">
            <span className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-dashed border-white/25 bg-white/[0.05] px-2.5 font-mono text-[12px] tracking-[0.12em] text-white/80">
              <span className="select-none blur-[3px]">CRAV-{t.agent.slice(0, 3).toUpperCase()}</span>
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-white/60" fill="none" aria-hidden="true"><rect x="4" y="9" width="12" height="8" rx="2" stroke="currentColor" strokeWidth="1.7" /><path d="M7 9V7a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="1.7" /></svg>
            </span>
          </div>
          {/* timbro */}
          <span
            className="absolute bottom-3 right-3 rotate-[-12deg] rounded-md border-2 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] opacity-80"
            style={{ borderColor: `rgb(${T.coupon})`, color: `rgb(${T.coupon})` }}
          >
            In arrivo
          </span>
        </div>
      </div>
    </div>
  );
}

export function CouponTickets() {
  return (
    <SectionShell id="coupons" tone={T.coupon}>
      <SectionHead
        n="04"
        eyebrow="Coupon"
        title="Bigliettini sconto"
        text="Qui raccoglieremo solo codici che funzionano davvero, per agent e spedizioni, con la data di scadenza. Niente spam."
        tone={T.coupon}
      >
        <Cta href={TG_LINK} tone={T.coupon} external>Avvisami su Telegram</Cta>
        <GhostCta href="/coupons" tone={T.coupon}>Apri i Coupon</GhostCta>
      </SectionHead>

      <div className="relative mt-14 grid gap-7 px-1 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-10 lg:px-10">
        {TICKETS.map((t, i) => <Ticket key={t.agent} t={t} i={i} />)}
      </div>

      <p className="mt-10 text-center text-[13px] text-white/40">
        I codici si sbloccano quando la sezione è pronta: entra nel gruppo Telegram per saperlo per primo.
      </p>
    </SectionShell>
  );
}
