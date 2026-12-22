"use client";

// Menu a tendina disegnato da noi (sostituisce <select>).
// Motivo: su Windows le tendine native mostravano la lista bianca con testo
// chiaro, quindi illeggibile. Questo componente è identico su ogni sistema.
import { useEffect, useId, useMemo, useRef, useState } from "react";

export type DropdownOption = { value: string; label: string };

type Props = {
  /** Etichetta fissa a sinistra (es. "Seller"). */
  label: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  /** Valore che significa "nessun filtro" (es. "all" o "default"). */
  neutralValue?: string;
  className?: string;
  align?: "left" | "right";
  /** "pill" = pulsante singolo; "segment" = segmento dentro la barra filtri. */
  variant?: "pill" | "segment";
  icon?: React.ReactNode;
  /** Colore del filtro come "r, g, b" (es. "167, 139, 250"). */
  tone?: string;
};

function norm(s: string) {
  return (s ?? "")
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export default function FilterDropdown({
  label,
  value,
  options,
  onChange,
  neutralValue,
  className = "",
  align = "left",
  variant = "pill",
  icon,
  tone = "167, 139, 250",
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hi, setHi] = useState(0);
  const [shiftX, setShiftX] = useState(0);
  const [vw, setVw] = useState(1200);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const listId = useId();

  const current = options.find((o) => o.value === value);
  const active = neutralValue !== undefined && value !== neutralValue;
  const needsSearch = options.length > 10;

  // Menu "stile Yupoo": con tante voci si allarga su più colonne.
  const wantedCols = options.length > 60 ? 4 : options.length > 30 ? 3 : options.length > 10 ? 2 : 1;
  const COL_W = 210;
  const maxColsFit = Math.max(1, Math.floor((vw - 32 - 16) / COL_W));
  const cols = Math.min(wantedCols, maxColsFit);
  const wide = cols > 1;
  const panelW = wide ? cols * COL_W + 16 : undefined;

  const filtered = useMemo(() => {
    const q = norm(query);
    return q ? options.filter((o) => norm(o.label).includes(q)) : options;
  }, [options, query]);

  // chiusura con click fuori / Esc
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  function openMenu() {
    // posiziona il pannello largo in modo che resti dentro lo schermo
    const w = window.innerWidth;
    setVw(w);
    const fit = Math.max(1, Math.floor((w - 32 - 16) / COL_W));
    const c = Math.min(wantedCols, fit);
    if (c > 1 && rootRef.current) {
      const r = rootRef.current.getBoundingClientRect();
      const pw = c * COL_W + 16;
      const desired = align === "right" ? r.right - pw : r.left;
      const clamped = Math.min(Math.max(16, desired), w - 16 - pw);
      setShiftX(clamped - r.left);
    } else {
      setShiftX(0);
    }
    setQuery("");
    setHi(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
    requestAnimationFrame(() => {
      searchRef.current?.focus();
      listRef.current?.querySelector<HTMLElement>("[data-selected='true']")?.scrollIntoView({ block: "nearest" });
    });
  }

  function choose(v: string) {
    setOpen(false);
    if (v !== value) onChange(v);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHi((h) => Math.min(filtered.length - 1, h + (wide ? cols : 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHi((h) => Math.max(0, h - (wide ? cols : 1)));
    } else if (wide && e.key === "ArrowRight" && document.activeElement !== searchRef.current) {
      e.preventDefault();
      setHi((h) => Math.min(filtered.length - 1, h + 1));
    } else if (wide && e.key === "ArrowLeft" && document.activeElement !== searchRef.current) {
      e.preventDefault();
      setHi((h) => Math.max(0, h - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const o = filtered[hi];
      if (o) choose(o.value);
    }
  }

  return (
    <div ref={rootRef} className={`relative ${className}`} onKeyDown={onKeyDown}>
      {variant === "segment" ? (
        <button
          type="button"
          onClick={() => (open ? setOpen(false) : openMenu())}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          style={{ ["--tone" as string]: tone } as React.CSSProperties}
          className={[
            "group h-[52px] w-full rounded-[14px] pl-2 pr-3 flex items-center gap-3 text-left transition duration-200",
            open || active
              ? "bg-[rgba(var(--tone),0.10)]"
              : "hover:bg-[rgba(var(--tone),0.07)]",
          ].join(" ")}
        >
          <span
            className={[
              "relative h-9 w-9 shrink-0 rounded-[11px] inline-flex items-center justify-center transition duration-200",
              "text-[rgb(var(--tone))] ring-1",
              active
                ? "bg-[rgba(var(--tone),0.28)] ring-[rgba(var(--tone),0.6)] shadow-[0_0_18px_rgba(var(--tone),0.45)]"
                : "bg-[rgba(var(--tone),0.13)] ring-[rgba(var(--tone),0.28)] group-hover:bg-[rgba(var(--tone),0.2)] group-hover:shadow-[0_0_14px_rgba(var(--tone),0.3)]",
            ].join(" ")}
          >
            {icon}
            {active ? (
              <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[rgb(var(--tone))] ring-2 ring-[#0c0c0f]" />
            ) : null}
          </span>
          <span className="flex-1 min-w-0 flex flex-col leading-tight">
            <span className="text-[10px] uppercase tracking-[0.16em] font-semibold text-[rgba(var(--tone),0.75)]">{label}</span>
            <span className={`truncate text-[13.5px] mt-0.5 ${active ? "text-white font-semibold" : "text-white/85"}`}>
              {current?.label ?? (value || "—")}
            </span>
          </span>
          <svg
            viewBox="0 0 20 20"
            className={`h-4 w-4 shrink-0 text-[rgba(var(--tone),0.6)] transition-transform duration-200 group-hover:text-[rgb(var(--tone))] ${open ? "rotate-180 text-[rgb(var(--tone))]" : ""}`}
            fill="none"
            aria-hidden="true"
          >
            <path d="M5 7.5 10 12.5 15 7.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      ) : (
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : openMenu())}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        className={[
          "group h-10 w-full rounded-full pl-4 pr-3 flex items-center gap-2 text-left transition",
          "border bg-white/[0.04] hover:bg-white/[0.07]",
          active
            ? "border-violet-300/40 shadow-[0_0_0_1px_rgba(196,181,253,0.12),0_8px_30px_rgba(139,92,246,0.15)]"
            : "border-white/10 hover:border-white/20",
          open ? "bg-white/[0.08] border-white/25" : "",
        ].join(" ")}
      >
        <span className="text-[11px] uppercase tracking-[0.16em] text-white/40 shrink-0">{label}</span>
        <span className={`flex-1 truncate text-[13px] ${active ? "text-white font-semibold" : "text-white/80"}`}>
          {current?.label ?? (value || "—")}
        </span>
        <svg
          viewBox="0 0 20 20"
          className={`h-4 w-4 shrink-0 text-white/50 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          aria-hidden="true"
        >
          <path d="M5 7.5 10 12.5 15 7.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      )}

      {open ? (
        <style>{`@keyframes fdPop{from{opacity:0;transform:translateY(-4px) scale(.98)}to{opacity:1;transform:none}}.fd-pop{animation:fdPop .14s ease-out}`}</style>
      ) : null}
      {open ? (
        <div
          className={[
            "absolute top-[calc(100%+10px)] z-[80] fd-pop",
            wide ? "left-0" : align === "right" ? "right-0 w-[max(100%,260px)]" : "left-0 w-[max(100%,260px)]",
            "rounded-2xl border border-white/12 bg-[#131316]",
            "shadow-[0_24px_80px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden",
          ].join(" ")}
          style={{
            ["--tone" as string]: tone,
            borderColor: `rgba(${tone}, 0.28)`,
            boxShadow: `0 24px 80px rgba(0,0,0,0.75), 0 0 40px rgba(${tone}, 0.12), inset 0 1px 0 rgba(255,255,255,0.06)`,
            ...(wide ? { width: panelW, transform: `translateX(${shiftX}px)` } : {}),
          } as React.CSSProperties}
        >
          {needsSearch ? (
            <div className="p-2 border-b border-white/10 flex items-center gap-2">
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHi(0);
                }}
                placeholder={`Cerca ${label.toLowerCase()}…`}
                className="h-9 w-full rounded-xl px-3 bg-white/[0.06] border border-white/10 text-[13px] text-white placeholder:text-white/35 outline-none focus:border-[rgba(var(--tone),0.6)]"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
              />
              {wide ? (
                <span className="shrink-0 px-2 text-[11px] text-white/35 tabular-nums">
                  {Math.max(0, filtered.filter((o) => o.value !== neutralValue).length)} {label.toLowerCase()}
                </span>
              ) : null}
            </div>
          ) : null}

          <div
            ref={listRef}
            id={listId}
            role="listbox"
            className={wide ? "max-h-[min(62vh,560px)] overflow-auto p-2 grid gap-x-1 gap-y-0.5 content-start" : "max-h-[320px] overflow-auto p-1.5"}
            style={wide ? { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined}
          >
            {filtered.map((o, i) => {
              const selected = o.value === value;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-selected={selected}
                  onMouseEnter={() => setHi(i)}
                  onClick={() => choose(o.value)}
                  title={o.label}
                  className={[
                    "w-full h-9 px-3 rounded-xl flex items-center justify-between gap-3 text-left text-[13px] transition",
                    wide && o.value === neutralValue ? "col-span-full mb-1" : "",
                    i === hi ? "bg-[rgba(var(--tone),0.14)]" : "",
                    selected ? "text-white font-semibold" : "text-white/75",
                  ].join(" ")}
                >
                  <span className="truncate">{o.label}</span>
                  {selected ? (
                    <svg viewBox="0 0 20 20" className="h-4 w-4 text-[rgb(var(--tone))] shrink-0" fill="none" aria-hidden="true">
                      <path d="m4.5 10.5 3.5 3.5 7.5-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : null}
                </button>
              );
            })}
            {filtered.length === 0 ? (
              <div className="col-span-full py-6 text-center text-[13px] text-white/40">Nessun risultato</div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
