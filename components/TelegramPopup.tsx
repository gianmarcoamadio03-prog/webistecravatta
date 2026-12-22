"use client";

// Popup Telegram della home.
// 1) dopo qualche secondo si apre la card grande
// 2) chiudendola diventa una pillola in basso a destra ("Telegram · Entra →")
// 3) dopo qualche secondo la pillola si riduce a una bolla con onda luminosa
//    e badge "1"; passandoci sopra col mouse torna pillola.
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const TG_LINK = "https://t.me/addlist/o6IIDaHApiQ2MzM0";
const SEEN_KEY = "cc_tg_clicked_v1";

function PlaneIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 2 11 13" />
      <path d="M22 2 15 22l-4-9-9-4 20-7z" />
    </svg>
  );
}

function XIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

const BENEFITS = [
  { emoji: "📦", text: "Nuovi drop ogni giorno", tone: "52, 211, 153" },
  { emoji: "🏷️", text: "Coupon esclusivi per gli agent", tone: "251, 146, 60" },
  { emoji: "✅", text: "QC e consigli della community", tone: "167, 139, 250" },
];

const TG_GRAD = "linear-gradient(135deg, #38bdf8 0%, #2563eb 100%)";
const BORDER_GRAD = "linear-gradient(150deg, #7dd3fc, #3b82f6 45%, rgba(139,92,246,0.7))";

export default function TelegramPopup({
  delayMs = 3000,
  collapseAfterMs = 4000,
}: {
  delayMs?: number;
  collapseAfterMs?: number;
}) {
  const pathname = usePathname();
  const isHome = pathname === "/";

  const [open, setOpen] = useState(false);
  const [pillVisible, setPillVisible] = useState(false);
  const [compact, setCompact] = useState(true);
  const [hover, setHover] = useState(false);
  const [clicked, setClicked] = useState(false);

  const tPopup = useRef<number | null>(null);
  const tCollapse = useRef<number | null>(null);

  const clearTimers = () => {
    if (tPopup.current) window.clearTimeout(tPopup.current);
    if (tCollapse.current) window.clearTimeout(tCollapse.current);
    tPopup.current = null;
    tCollapse.current = null;
  };

  useEffect(() => {
    try {
      setClicked(localStorage.getItem(SEEN_KEY) === "1");
    } catch {}
  }, []);

  useEffect(() => {
    clearTimers();
    if (!isHome) {
      setOpen(false);
      setPillVisible(false);
      return;
    }
    tPopup.current = window.setTimeout(() => {
      setOpen(true);
      setPillVisible(false);
    }, delayMs);
    return clearTimers;
  }, [isHome, delayMs]);

  // Esc chiude la card grande
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closePopup();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function collapseLater() {
    if (tCollapse.current) window.clearTimeout(tCollapse.current);
    tCollapse.current = window.setTimeout(() => setCompact(true), collapseAfterMs);
  }

  function closePopup() {
    setOpen(false);
    setPillVisible(true);
    setCompact(false);
    collapseLater();
  }

  function join() {
    setOpen(false);
    setPillVisible(true);
    setCompact(true);
    setClicked(true);
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {}
    window.open(TG_LINK, "_blank", "noopener,noreferrer");
  }

  if (!isHome) return null;

  const wide = !compact || hover;

  return (
    <>
      <style>{`
        @keyframes tgIn { from { opacity: 0; transform: translateY(14px) scale(.97) } to { opacity: 1; transform: none } }
        @keyframes tgFade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes tgRing { 0% { transform: scale(1); opacity: .55 } 100% { transform: scale(1.65); opacity: 0 } }
        .tg-in { animation: tgIn .38s cubic-bezier(.2,.8,.2,1) both }
        .tg-fade { animation: tgFade .3s ease both }
        .tg-ring { animation: tgRing 2.4s ease-out infinite }
        @media (prefers-reduced-motion: reduce) { .tg-in, .tg-fade, .tg-ring { animation: none } }
      `}</style>

      {/* CARD GRANDE */}
      {open && (
        <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-3 sm:p-4" role="dialog" aria-modal="true" aria-label="Gruppo Telegram">
          <button aria-label="Chiudi popup" className="tg-fade absolute inset-0 bg-black/55 backdrop-blur-[3px]" onClick={closePopup} />

          <div
            className="tg-in relative w-full max-w-[470px] rounded-[30px] p-px shadow-[0_40px_120px_rgba(37,99,235,0.35)]"
            style={{ background: BORDER_GRAD }}
          >
            <div
              className="relative overflow-hidden rounded-[29px] p-6"
              style={{ background: "radial-gradient(520px 260px at 50% -10%, rgba(56,189,248,0.28), transparent 70%), #0b0e16" }}
            >
              <button
                onClick={closePopup}
                aria-label="Chiudi"
                className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/[0.06] text-white/70 transition hover:bg-white/[0.12] hover:text-white"
              >
                <XIcon className="h-[18px] w-[18px]" />
              </button>

              <div className="grid h-[68px] w-[68px] place-items-center rounded-[22px] text-white shadow-[0_0_40px_rgba(56,189,248,0.6)]" style={{ background: TG_GRAD }}>
                <PlaneIcon className="h-8 w-8 translate-y-[1px]" />
              </div>

              <div className="mt-5 text-[11px] font-bold uppercase tracking-[0.22em] text-sky-300">Community</div>
              <div className="mt-1.5 text-[26px] sm:text-[28px] font-extrabold leading-tight tracking-[-0.02em] text-white">
                Entra nel gruppo Telegram
              </div>
              <p className="mt-2 text-[14px] leading-relaxed text-white/55">
                Resta aggiornato sugli articoli migliori e chiedi consiglio prima di comprare.
              </p>

              <div className="mt-5 grid gap-2">
                {BENEFITS.map((b) => (
                  <div
                    key={b.text}
                    className="flex items-center gap-3 rounded-2xl border px-3 py-2.5"
                    style={{ background: `rgba(${b.tone},0.08)`, borderColor: `rgba(${b.tone},0.22)` }}
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[16px]" style={{ background: `rgba(${b.tone},0.18)` }}>
                      {b.emoji}
                    </span>
                    <span className="text-[14px] text-white/90">{b.text}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={join}
                className="group mt-5 flex h-14 w-full items-center justify-center gap-2.5 rounded-full text-[16px] font-extrabold text-white shadow-[0_14px_40px_rgba(59,130,246,0.45)] transition hover:brightness-110 active:scale-[0.99]"
                style={{ background: "linear-gradient(110deg, #38bdf8, #3b82f6 60%, #6366f1)" }}
              >
                <PlaneIcon className="h-5 w-5" />
                Entra ora — è gratis
                <span className="transition-transform group-hover:translate-x-1">→</span>
              </button>
              <button onClick={closePopup} className="mt-3 w-full text-center text-[12.5px] text-white/40 transition hover:text-white/70">
                Più tardi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PILLOLA / BOLLA */}
      {pillVisible && !open && (
        <div
          className="tg-in fixed z-[9998]"
          style={{ bottom: "calc(18px + env(safe-area-inset-bottom))", right: "calc(18px + env(safe-area-inset-right))" }}
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
        >
          {/* onde luminose (solo bolla) */}
          {!wide ? (
            <>
              <span aria-hidden="true" className="tg-ring pointer-events-none absolute inset-0 rounded-full border-2 border-sky-400/60" />
              <span aria-hidden="true" className="tg-ring pointer-events-none absolute inset-0 rounded-full border border-sky-400/40" style={{ animationDelay: "1.2s" }} />
            </>
          ) : null}

          <button
            onClick={join}
            aria-label="Entra nel gruppo Telegram"
            className="relative block rounded-full p-px shadow-[0_20px_60px_rgba(56,189,248,0.3)] transition-all duration-300"
            style={{ background: "linear-gradient(110deg, #7dd3fc, #3b82f6 60%, #8b5cf6)" }}
          >
            <span
              className={[
                "flex items-center rounded-full transition-all duration-300 ease-out",
                wide ? "h-[60px] gap-3 pl-2 pr-2" : "h-[56px] w-[56px] justify-center",
              ].join(" ")}
              style={{ background: wide ? "linear-gradient(110deg, #0d1622, #0b0e16)" : TG_GRAD }}
            >
              <span
                className={[
                  "relative grid shrink-0 place-items-center rounded-full text-white",
                  wide ? "h-11 w-11 shadow-[0_0_22px_rgba(56,189,248,0.55)]" : "h-[56px] w-[56px] shadow-[0_0_34px_rgba(56,189,248,0.6)]",
                ].join(" ")}
                style={{ background: TG_GRAD }}
              >
                <PlaneIcon className={wide ? "h-5 w-5 translate-y-[1px]" : "h-6 w-6 translate-y-[1px]"} />
                {wide ? (
                  <span className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-[#0b0e16] bg-emerald-400" />
                ) : null}
              </span>

              {wide ? (
                <>
                  <span className="text-left leading-tight">
                    <span className="block text-[14px] font-bold text-white">Telegram</span>
                    <span className="block text-[12px] text-white/55">Drop e coupon ogni giorno</span>
                  </span>
                  <span className="ml-1 inline-flex h-11 items-center rounded-full px-4 text-[14px] font-bold text-white" style={{ background: "linear-gradient(110deg, #38bdf8, #3b82f6)" }}>
                    Entra →
                  </span>
                </>
              ) : null}
            </span>
          </button>

          {/* badge "1" finché non si è mai cliccato */}
          {!wide && !clicked ? (
            <span className="pointer-events-none absolute -right-1 -top-1 grid h-[22px] min-w-[22px] place-items-center rounded-full border-2 border-black bg-rose-500 px-1 text-[11px] font-extrabold text-white">
              1
            </span>
          ) : null}
        </div>
      )}
    </>
  );
}
