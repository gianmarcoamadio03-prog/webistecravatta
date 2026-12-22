// src/lib/cardAccent.ts
// Colore d'accento per le card articolo.
// "Casuale" ma stabile: deriva dallo slug, quindi lo stesso articolo ha sempre
// lo stesso colore (niente sfarfallii tra un caricamento e l'altro).
import type { CSSProperties } from "react";

// Tavolozza curata: tinte sature ma usate a bassa opacità sul tema scuro.
const PALETTE: [number, number, number][] = [
  [167, 139, 250], // viola
  [110, 231, 183], // smeraldo
  [125, 211, 252], // cielo
  [251, 191, 36], // ambra
  [251, 113, 133], // rosa
  [94, 234, 212], // turchese
  [190, 242, 100], // lime
  [232, 121, 249], // fucsia
  [253, 164, 175], // pesca
  [147, 197, 253], // azzurro
];

function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function cardAccentRgb(key: string): string {
  const [r, g, b] = PALETTE[hash(String(key || "")) % PALETTE.length];
  return `${r}, ${g}, ${b}`;
}

/** Variabile CSS --accent ("r, g, b") da usare con rgba(var(--accent), x). */
export function cardAccentStyle(key: string): CSSProperties {
  return { ["--accent" as string]: cardAccentRgb(key) } as CSSProperties;
}
