"use client";

// Home "Vetrina": hero con ricerca, numeri, sezioni colorate e vetrina
// obliqua/sfumata della spreadsheet che al clic "swipa" verso destra.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { HomeData } from "@/data/homeData";
import { cardAccentStyle } from "@/src/lib/cardAccent";

export const SWIPE_FLAG = "cc_swipe_to_sheet";

const T = {
  sheet: "167, 139, 250",
  seller: "56, 189, 248",
  haul: "251, 146, 60",
  coupon: "52, 211, 153",
};

const ico = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const SheetIcon = ({ c = "h-5 w-5" }: { c?: string }) => (
  <svg {...ico} className={c} aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6" /></svg>
);
const StoreIcon = ({ c = "h-5 w-5" }: { c?: string }) => (
  <svg {...ico} className={c} aria-hidden="true"><path d="M4 9.5 5.5 4.5h13L20 9.5M4 9.5c0 1.4 1.1 2.5 2.5 2.5S9 10.9 9 9.5c0 1.4 1.1 2.5 2.5 2.5h1c1.4 0 2.5-1.1 2.5-2.5 0 1.4 1.1 2.5 2.5 2.5S20 10.9 20 9.5M5.5 12v7.5h13V12M10 19.5v-4h4v4" /></svg>
);
const BoxIcon = ({ c = "h-5 w-5" }: { c?: string }) => (
  <svg {...ico} className={c} aria-hidden="true"><path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z" /><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" /></svg>
);
const TicketIcon = ({ c = "h-5 w-5" }: { c?: string }) => (
  <svg {...ico} className={c} aria-hidden="true"><path d="M3.5 8V6.5a1 1 0 0 1 1-1h15a1 1 0 0 1 1 1V8a2.5 2.5 0 0 0 0 5v1.5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V13a2.5 2.5 0 0 0 0-5z" /></svg>
);
const EyeIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" className="h-3 w-3" aria-hidden="true"><path d="M1.5 10s3-5.5 8.5-5.5S18.5 10 18.5 10 15.5 15.5 10 15.5 1.5 10 1.5 10Z" stroke="currentColor" strokeWidth="1.6" /><circle cx="10" cy="10" r="2.4" stroke="currentColor" strokeWidth="1.6" /></svg>
);

const SECTIONS = [
  { id: "top", label: "Spreadsheet", tone: T.sheet, Icon: SheetIcon },
  { id: "sellers", label: "Best Seller", tone: T.seller, Icon: StoreIcon },
  { id: "hauls", label: "Haul", tone: T.haul, Icon: BoxIcon },
  { id: "coupons", label: "Coupon", tone: T.coupon, Icon: TicketIcon },
];

function fmtEur(n: number | null) {
  if (n == null) return "";
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(n);
}
function fmtCompact(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(".", ",")}k`;
  return String(n);
}
function fmtCount(n: number) {
  const dots = (x: number) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  if (n >= 1000) return `${dots(Math.floor(n / 100) * 100)}+`;
  return dots(n);
}

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

/* ---------------- navigazione sezioni + pallini laterali ---------------- */

function useActiveSection() {
  const [active, setActive] = useState("top");
  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        // attiva la sezione che attraversa la linea centrale dello schermo
        for (const e of entries) if (e.isIntersecting && e.target.id) setActive(e.target.id);
      },
      { threshold: 0, rootMargin: "-48% 0px -50% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return active;
}

/** Menu delle sezioni che segue lo scroll (fisso in alto). */
function FollowNav({ active, onSheet }: { active: string; onSheet: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    // funziona anche se a scorrere è un contenitore e non la finestra
    const onScroll = () => {
      const top = document.getElementById("top");
      const y = top ? -top.getBoundingClientRect().top : window.scrollY;
      setScrolled(y > 120);
    };
    onScroll();
    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("resize", onScroll);
    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true } as EventListenerOptions);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <nav
      aria-label="Sezioni della home"
      className={[
        "fixed z-[60] left-1/2 -translate-x-1/2 max-md:left-3 max-md:translate-x-0 transition-all duration-300",
        "top-[calc(12px+env(safe-area-inset-top))] md:top-[17px]",
        // su telefono compare solo dopo aver iniziato a scorrere (in alto c'è il logo)
        scrolled ? "opacity-100" : "max-md:pointer-events-none max-md:-translate-y-3 max-md:opacity-0",
      ].join(" ")}
    >
      <div
        className={[
          "flex items-center gap-1 rounded-full border p-1 transition-all duration-300",
          scrolled
            ? "border-white/14 bg-[#0c0c11]/80 shadow-[0_14px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl"
            : "border-white/10 bg-white/[0.03] backdrop-blur",
        ].join(" ")}
      >
        {SECTIONS.map((s) => {
          const on = s.id === active;
          const Icon = s.Icon;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => (s.id === "top" ? (active === "top" ? onSheet() : scrollToId("top")) : scrollToId(s.id))}
              aria-current={on ? "true" : undefined}
              title={s.id === "top" && active === "top" ? "Apri la Spreadsheet" : s.label}
              className="inline-flex h-9 items-center gap-2 rounded-full px-3 md:px-3.5 text-[13px] transition outline-none focus-visible:ring-2 focus-visible:ring-white/30"
              style={{ color: on ? "#fff" : "rgba(255,255,255,0.65)", background: on ? `rgba(${s.tone},0.2)` : "transparent", boxShadow: on ? `inset 0 0 0 1px rgba(${s.tone},0.35)` : "none" }}
            >
              <span className="md:hidden" style={{ color: `rgb(${s.tone})` }}><Icon c="h-[17px] w-[17px]" /></span>
              <span className="hidden md:inline-block h-[7px] w-[7px] rounded-full" style={{ background: `rgb(${s.tone})`, boxShadow: on ? `0 0 8px rgb(${s.tone})` : "none" }} />
              <span className={on ? "inline" : "hidden md:inline"}>{s.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function SideDots({ active }: { active: string }) {
  return (
    <nav aria-label="Sezioni" className="hidden lg:flex fixed right-5 top-1/2 -translate-y-1/2 z-40 flex-col gap-2.5">
      {SECTIONS.map((s) => {
        const on = s.id === active;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => scrollToId(s.id)}
            title={s.label}
            aria-label={s.label}
            aria-current={on ? "true" : undefined}
            className="group relative flex items-center justify-end"
          >
            <span className="pointer-events-none absolute right-5 whitespace-nowrap rounded-full bg-black/70 px-2.5 py-1 text-[11px] text-white/85 opacity-0 transition group-hover:opacity-100">
              {s.label}
            </span>
            <span
              className="block w-2 rounded-full transition-all duration-300"
              style={{
                height: on ? 26 : 8,
                background: on ? `rgb(${s.tone})` : `rgba(${s.tone},0.45)`,
                boxShadow: on ? `0 0 12px rgba(${s.tone},0.7)` : "none",
              }}
            />
          </button>
        );
      })}
    </nav>
  );
}

/* ---------------- riquadri funzioni ---------------- */

function FeatureTile({
  href, tone, icon, badge, title, text,
}: { href: string; tone: string; icon: ReactNode; badge: string; title: string; text: string }) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="group relative block rounded-[22px] p-px transition duration-300 hover:-translate-y-1"
      style={{ background: `linear-gradient(160deg, rgba(${tone},0.75), rgba(${tone},0.12) 60%)`, ["--t" as string]: tone } as CSSProperties}
    >
      <div
        className="relative h-full rounded-[21px] p-4 sm:p-[18px] overflow-hidden transition duration-300 group-hover:shadow-[0_20px_60px_rgba(var(--t),0.25)]"
        style={{ background: `linear-gradient(180deg, rgba(${tone},0.16), rgba(12,12,16,0.97) 72%)` }}
      >
        <div className="flex items-center gap-3">
          <span
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] border transition group-hover:scale-105"
            style={{ background: `rgba(${tone},0.2)`, borderColor: `rgba(${tone},0.45)`, color: `rgb(${tone})`, boxShadow: `0 0 22px rgba(${tone},0.35)` }}
          >
            {icon}
          </span>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: `rgb(${tone})` }}>{badge}</div>
            <div className="text-[17px] font-bold leading-tight text-white">{title}</div>
          </div>
        </div>
        <p className="mt-3 pr-9 text-[13px] leading-snug text-white/55">{text}</p>
        <span
          className="absolute bottom-4 right-4 grid h-8 w-8 place-items-center rounded-full transition duration-300 group-hover:translate-x-0.5"
          style={{ background: `rgba(${tone},0.16)`, color: `rgb(${tone})` }}
        >
          →
        </span>
      </div>
    </Link>
  );
}

/* ---------------- vetrina obliqua + swipe ---------------- */

function GhostCard({ i }: { i: number }) {
  const tones = ["167,139,250", "56,189,248", "52,211,153", "251,146,60", "244,114,182", "94,234,212"];
  const t = tones[i % tones.length];
  return (
    <div
      aria-hidden="true"
      className={["overflow-hidden rounded-[16px] border", i >= 4 ? "hidden sm:block" : ""].join(" ")}
      style={{ borderColor: `rgba(${t},0.22)`, background: `linear-gradient(160deg, rgba(${t},0.16), #0e0e12 70%)` }}
    >
      <div className="cc-ghost relative aspect-[4/3.4]" style={{ background: `linear-gradient(160deg, rgba(${t},0.22), rgba(255,255,255,0.02))` }}>
        <span className="absolute left-2 top-2 h-5 w-14 rounded-full bg-white/10" />
      </div>
      <div className="space-y-1.5 px-2.5 pb-3 pt-2.5">
        <div className="h-2.5 w-4/5 rounded-full bg-white/10" />
        <div className="h-2 w-1/2 rounded-full bg-white/[0.07]" />
      </div>
    </div>
  );
}

function Showcase({ data, onOpen, leaving }: { data: HomeData; onOpen: () => void; leaving: boolean }) {
  // Rimescola nel browser: a ogni ricarica della home, 9 articoli diversi.
  const [cards, setCards] = useState(() => data.cards.slice(0, 9));
  const [ready, setReady] = useState(data.cards.length <= 9);
  useEffect(() => {
    const a = [...data.cards];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    setCards(a.slice(0, 9));
    setReady(true);
  }, [data.cards]);
  // la griglia è sempre piena (9 posti): se gli articoli sono pochi, il resto sono carte sfumate
  const ghosts = Math.max(0, 9 - cards.length);
  const fadeMask =
    "linear-gradient(90deg, transparent 0%, #000 14%, #000 80%, transparent 100%), linear-gradient(180deg, transparent 0%, #000 12%, #000 74%, transparent 100%)";

  return (
    <div className="relative">
      <style>{GHOST_CSS}</style>
      {/* intestazione (non inclinata) */}
      <div className="relative z-10 mb-3 flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2.5">
          <span
            className="grid h-9 w-9 place-items-center rounded-xl border"
            style={{ background: `rgba(${T.sheet},0.2)`, borderColor: `rgba(${T.sheet},0.45)`, color: `rgb(${T.sheet})`, boxShadow: `0 0 18px rgba(${T.sheet},0.35)` }}
          >
            <SheetIcon />
          </span>
          <div className="leading-tight">
            <div className="text-[15px] font-bold text-white">Spreadsheet</div>
            <div className="text-[12px] text-white/50">{data.byViews ? "🔥 Più visti questa settimana" : "🎲 Articoli a caso dal catalogo"}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpen}
          className="group/open inline-flex h-10 items-center gap-2 rounded-full px-4 text-[13px] font-bold text-white shadow-[0_10px_30px_rgba(139,92,246,0.35)] transition hover:brightness-110"
          style={{ background: "linear-gradient(110deg, #8b5cf6, #38bdf8)" }}
        >
          Apri
          <span className="transition-transform group-hover/open:translate-x-0.5">→</span>
        </button>
      </div>

      {/* griglia obliqua sfumata: tutta l'area apre la spreadsheet */}
      <button
        type="button"
        onClick={onOpen}
        aria-label="Apri la Spreadsheet"
        className="group/vt relative block w-full text-left [perspective:1400px] focus:outline-none"
      >
        <div
          className={[
            "relative max-h-[470px] sm:max-h-[600px] overflow-hidden transition-[transform,opacity,filter] ease-[cubic-bezier(.7,0,.25,1)]",
            "[transform:rotateY(-8deg)_rotateX(5deg)_rotateZ(-3deg)] lg:[transform:rotateY(-14deg)_rotateX(7deg)_rotateZ(-4deg)]",
            "group-hover/vt:lg:[transform:rotateY(-10deg)_rotateX(5deg)_rotateZ(-3deg)]",
            leaving ? "duration-[650ms]" : "duration-700",
          ].join(" ")}
          style={{
            transform: leaving ? "translateX(70vw) rotateY(-4deg) rotateZ(0deg) scale(1.25)" : undefined,
            opacity: leaving ? 0 : 1,
            filter: leaving ? "blur(6px)" : "none",
            WebkitMaskImage: fadeMask,
            maskImage: fadeMask,
            WebkitMaskComposite: "source-in",
            maskComposite: "intersect",
          }}
        >
          <div
            className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-3.5 p-6 sm:p-8 transition-[transform,opacity] duration-700 group-hover/vt:translate-x-2"
            style={{ opacity: ready ? 1 : 0 }}
          >
            {cards.map((c, i) => (
              <div
                key={c.slug + i}
                style={cardAccentStyle(c.slug)}
                className={[
                  "rounded-[16px] border overflow-hidden bg-[#0e0e12]",
                  "border-[color:rgba(var(--accent),0.35)] shadow-[0_18px_50px_rgba(0,0,0,0.5)]",
                  i >= 4 ? "hidden sm:block" : "",
                ].join(" ")}
              >
                <div className="relative aspect-[4/3.4] bg-black/40">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.cover} alt="" loading={i < 6 ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                  {c.priceEur != null ? (
                    <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-1 text-[11px] font-bold text-white backdrop-blur">{fmtEur(c.priceEur)}</span>
                  ) : null}
                  {data.byViews && c.views ? (
                    <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[10px] text-white/85 backdrop-blur">
                      <EyeIcon /> {fmtCompact(c.views)}
                    </span>
                  ) : null}
                </div>
                <div className="px-2.5 pb-2.5 pt-2" style={{ background: "linear-gradient(180deg, rgba(var(--accent),0.12), transparent)" }}>
                  <div className="truncate text-[12px] font-semibold text-white">{c.title}</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-white/50">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: "rgb(var(--accent))" }} />
                    <span className="truncate">{c.seller}</span>
                  </div>
                </div>
              </div>
            ))}
            {Array.from({ length: ghosts }).map((_, k) => <GhostCard key={`g${k}`} i={cards.length + k} />)}
          </div>
        </div>

        {/* bagliore + freccia sul bordo destro: invita allo swipe */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 top-0 bottom-0 w-64 opacity-70 transition group-hover/vt:opacity-100"
          style={{ background: "radial-gradient(closest-side at 70% 50%, rgba(139,92,246,0.28), transparent)" }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border text-[22px] transition duration-300 group-hover/vt:translate-x-1.5 group-hover/vt:scale-110"
          style={{ background: `rgba(${T.sheet},0.25)`, borderColor: `rgba(196,181,253,0.55)`, color: "#ede9fe", boxShadow: `0 0 30px rgba(${T.sheet},0.5)` }}
        >
          ›
        </span>
      </button>
    </div>
  );
}

const GHOST_CSS = `@keyframes ccGhost{0%,100%{opacity:.55}50%{opacity:.9}}.cc-ghost{animation:ccGhost 2.8s ease-in-out infinite}@media (prefers-reduced-motion: reduce){.cc-ghost{animation:none}}`;

function SwipeOverlay() {
  return (
    <div className="pointer-events-none fixed inset-0 z-[300] overflow-hidden" aria-hidden="true">
      <style>{`
        @keyframes ccSwipe { from { transform: translateX(-102%) } to { transform: translateX(0) } }
        .cc-swipe { animation: ccSwipe .62s cubic-bezier(.7,0,.25,1) forwards }
      `}</style>
      <div className="cc-swipe absolute inset-0" style={{ background: "#060609" }}>
        <div
          className="absolute inset-y-0 right-0 w-3"
          style={{ background: "linear-gradient(180deg,#a78bfa,#38bdf8,#34d399)", boxShadow: "0 0 70px 26px rgba(139,92,246,0.45)" }}
        />
        <div className="absolute inset-0 grid place-items-center">
          <div className="flex items-center gap-3 text-[28px] sm:text-[40px] font-extrabold tracking-tight text-white/80">
            <SheetIcon c="h-8 w-8 sm:h-10 sm:w-10" /> Spreadsheet →
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- pagina ---------------- */

export default function HomeVetrina({ data }: { data: HomeData }) {
  const router = useRouter();
  const active = useActiveSection();
  const [leaving, setLeaving] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    router.prefetch("/spreadsheet");
  }, [router]);

  function openSheet(href = "/spreadsheet") {
    if (leaving) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      router.push(href);
      return;
    }
    try { sessionStorage.setItem(SWIPE_FLAG, "1"); } catch {}
    setLeaving(true);
    window.setTimeout(() => router.push(href), 620);
    // sicurezza: se la navigazione non parte, apre comunque la pagina
    window.setTimeout(() => {
      if (window.location.pathname === "/") window.location.href = href;
    }, 6000);
  }

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const s = q.trim();
    openSheet(s ? `/spreadsheet?q=${encodeURIComponent(s)}` : "/spreadsheet");
  }

  const stats = [
    { v: data.totalItems ? fmtCount(data.totalItems) : "—", l: "Articoli" },
    { v: data.totalSellers ? String(data.totalSellers) : "—", l: "Seller" },
    { v: "4", l: "Agent" },
  ];

  return (
    <>
      <section
        id="top"
        className="relative isolate overflow-hidden"
        style={{ minHeight: "min(calc(100dvh - 64px), 860px)" }}
      >
        {/* sfondo: bagliori colorati */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{ WebkitMaskImage: "linear-gradient(180deg, #000 70%, transparent 100%)", maskImage: "linear-gradient(180deg, #000 70%, transparent 100%)" }}
        >
          <div className="absolute inset-0" style={{ background: "radial-gradient(1000px 640px at 55% 35%, #1b1926 0%, #07070a 62%, #000 100%)" }} />
          <div className="absolute -left-40 top-24 h-[460px] w-[460px] rounded-full opacity-50 blur-[100px]" style={{ background: "#7c3aed" }} />
          <div className="absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full opacity-30 blur-[100px]" style={{ background: "#0ea5e9" }} />
          <div className="absolute right-40 -bottom-56 h-[380px] w-[380px] rounded-full opacity-25 blur-[100px]" style={{ background: "#10b981" }} />
        </div>

        {/* barra alta */}
        <div className="relative z-20 mx-auto flex h-[78px] max-w-[1360px] items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5 text-[19px] font-extrabold tracking-tight text-white">
            <span className="h-8 w-8 rounded-[10px]" style={{ background: "linear-gradient(135deg,#a78bfa,#38bdf8 50%,#34d399)" }} />
            Cravatta
          </Link>
          {/* spazio per il menu lingua (fisso in alto a destra) */}
          <span className="w-[150px] hidden md:block" />
        </div>

        <div className="relative z-10 mx-auto grid max-w-[1360px] items-center gap-10 px-5 pb-16 pt-2 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-8 lg:pt-6">
          {/* colonna sinistra */}
          <div className="min-w-0">
            <span className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-[13px]" style={{ borderColor: `rgba(${T.sheet},0.35)`, background: `rgba(${T.sheet},0.08)`, color: "#c4b5fd" }}>
              ✦ La spreadsheet italiana
            </span>
            <h1 className="mt-5 text-[46px] font-extrabold leading-[0.98] tracking-[-0.045em] text-white sm:text-[60px] xl:text-[68px]">
              Tutto il{" "}
              <span className="bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(100deg,#c4b5fd,#7dd3fc 55%,#6ee7b7)" }}>rep</span>
              <br />in un solo posto.
            </h1>
            <p className="mt-4 max-w-[560px] text-[15.5px] leading-relaxed text-white/55">
              Articoli, seller verificati, haul e coupon, con i link per VigorBuy, BoonBuy, USFans e BBDBuy.
            </p>

            {/* ricerca */}
            <form onSubmit={onSearch} className="group/s relative mt-6 max-w-[580px]">
              <div aria-hidden="true" className="pointer-events-none absolute -inset-3 rounded-full opacity-50 blur-2xl transition group-focus-within/s:opacity-100" style={{ background: "linear-gradient(90deg, rgba(167,139,250,0.35), rgba(56,189,248,0.2), rgba(244,114,182,0.18), rgba(110,231,183,0.3))" }} />
              <div className="relative rounded-full p-px" style={{ background: "linear-gradient(100deg, rgba(196,181,253,0.8), rgba(56,189,248,0.6) 35%, rgba(244,114,182,0.55) 65%, rgba(110,231,183,0.8))" }}>
                <div className="flex h-[58px] items-center gap-3 rounded-full pl-2 pr-2" style={{ background: "linear-gradient(100deg, #141320, #0e1117 50%, #0f1614)" }}>
                  <span className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-full border border-white/15 text-white shadow-[0_0_20px_rgba(167,139,250,0.4)]" style={{ background: "linear-gradient(135deg, rgba(139,92,246,0.55), rgba(56,189,248,0.35), rgba(52,211,153,0.45))" }}>
                    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2" /><path d="m20 20-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                  </span>
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Cerca brand, seller, categoria o titolo…"
                    className="min-w-0 flex-1 bg-transparent text-[16px] text-white placeholder:text-white/45 outline-none caret-violet-300"
                    enterKeyHint="search"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                  />
                  <button type="submit" className="h-[42px] shrink-0 rounded-full px-5 text-[14px] font-bold text-white transition hover:brightness-110" style={{ background: "linear-gradient(110deg,#8b5cf6,#38bdf8)" }}>
                    Cerca
                  </button>
                </div>
              </div>
            </form>

            {/* numeri */}
            <div className="mt-6 flex">
              {stats.map((s, i) => (
                <div key={s.l} className={i ? "border-l border-white/10 px-6" : "pr-6"}>
                  <div className="text-[21px] font-extrabold text-white tabular-nums">{s.v}</div>
                  <div className="text-[11px] uppercase tracking-[0.08em] text-white/45">{s.l}</div>
                </div>
              ))}
            </div>

            {/* vetrina su telefono/tablet: subito dopo i numeri */}
            <div className="mt-8 lg:hidden">
              <Showcase data={data} onOpen={() => openSheet()} leaving={leaving} />
            </div>

            {/* funzioni */}
            <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FeatureTile href="/sellers" tone={T.seller} icon={<StoreIcon />} badge="Verificati" title="Best Seller" text="I seller migliori, verificati dalla community." />
              <FeatureTile href="/hauls" tone={T.haul} icon={<BoxIcon />} badge="Ispirazione" title="Haul" text="Gli acquisti della community con foto reali." />
              <FeatureTile href="/coupons" tone={T.coupon} icon={<TicketIcon />} badge="In arrivo" title="Coupon" text="Sconti su agent e spedizione." />
            </div>
          </div>

          {/* colonna destra: vetrina */}
          <div className="hidden lg:block min-w-0">
            <Showcase data={data} onOpen={() => openSheet()} leaving={leaving} />
          </div>
        </div>

        {/* invito a scorrere: si vede che sotto ci sono altre sezioni */}
        <div className="absolute inset-x-0 bottom-0 z-10">
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => scrollToId("sellers")}
              className="group -translate-y-1/2 inline-flex h-11 items-center gap-3 rounded-full border border-white/14 bg-[#0d0d12] pl-4 pr-2 text-[13px] text-white/80 shadow-[0_10px_40px_rgba(0,0,0,0.6)] transition hover:text-white"
            >
              <span className="hidden sm:inline">Scorri:</span>
              {SECTIONS.slice(1).map((s) => (
                <span key={s.id} className="inline-flex items-center gap-1.5">
                  <span className="h-[7px] w-[7px] rounded-full" style={{ background: `rgb(${s.tone})` }} />
                  {s.label}
                </span>
              ))}
              <span className="grid h-7 w-7 place-items-center rounded-full bg-white/[0.08] transition group-hover:translate-y-0.5">↓</span>
            </button>
          </div>
        </div>
      </section>

      <FollowNav active={active} onSheet={() => openSheet()} />
      <SideDots active={active} />
      {leaving ? <SwipeOverlay /> : null}
    </>
  );
}
