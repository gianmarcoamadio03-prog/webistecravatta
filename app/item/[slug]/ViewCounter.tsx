"use client";

// Registra la visita all'apertura della pagina e mostra il totale.
// Se il contatore non è configurato (niente Redis) non mostra nulla.
import { useEffect, useState } from "react";

export default function ViewCounter({ slug }: { slug: string }) {
  const [views, setViews] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
      keepalive: true,
    })
      .then((r) => r.json())
      .then((j) => {
        if (alive && typeof j?.views === "number") setViews(j.views);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [slug]);

  if (views == null) return null;

  return (
    <span
      className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full border border-white/10 bg-white/5 text-[11px] text-white/80 tracking-[0.12em] uppercase leading-none tabular-nums"
      title="Visualizzazioni"
    >
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
        <path
          d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
      </svg>
      {views.toLocaleString("it-IT")} {views === 1 ? "visualizzazione" : "visualizzazioni"}
    </span>
  );
}
