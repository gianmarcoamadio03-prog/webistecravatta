// src/lib/agents.ts
// Elenco unico degli agent mostrati nel sito (card, pagina prodotto, menu "Altri agent").
// I link arrivano già pronti dal Google Sheet (scritti dallo scraper con i referral):
//   R = VigorBuy, U = BoonBuy, V = USFans, W = BBDBuy.
// Per aggiungere un agent in futuro: una riga in AGENTS + la colonna nello scraper/sheet.

export type AgentKey = "vigorbuy" | "boonbuy" | "usfans" | "bbdbuy";

export type AgentDef = {
  key: AgentKey;
  label: string;
  icon: string;
  field: string; // nome del campo nell'item letto dallo sheet
  /** Classi Tailwind del pulsante, nei colori del marchio (solo agent secondari). */
  tone?: string;
};

export type AgentLink = AgentDef & { href: string };

/** Agent principale (pulsante grande). */
export const PRIMARY_AGENT: AgentDef = {
  key: "vigorbuy",
  label: "VigorBuy",
  icon: "/agents/vigorbuy.png",
  field: "vigorbuy_url",
};

/** Agent secondari, nell'ordine in cui compaiono in "Altri agent". */
// Toni tenui (sfondo al ~20%) così VigorBuy resta il pulsante più in risalto.
export const OTHER_AGENTS: AgentDef[] = [
  {
    key: "boonbuy",
    label: "BoonBuy",
    icon: "/agents/boonbuy.png",
    field: "boonbuy_url",
    tone:
      "border-amber-300/30 bg-gradient-to-br from-amber-400/25 via-amber-500/10 to-transparent text-amber-50 hover:from-amber-400/35 hover:border-amber-300/55",
  },
  {
    key: "usfans",
    label: "USFans",
    icon: "/agents/usfans.png",
    field: "usfans_url",
    tone:
      "border-orange-400/30 bg-gradient-to-br from-orange-500/25 via-indigo-900/20 to-transparent text-orange-50 hover:from-orange-500/35 hover:border-orange-300/55",
  },
  {
    key: "bbdbuy",
    label: "BBDBuy",
    icon: "/agents/bbdbuy.png",
    field: "bbdbuy_url",
    tone:
      "border-rose-400/30 bg-gradient-to-br from-[#ff5a1f]/25 via-rose-600/10 to-transparent text-rose-50 hover:from-[#ff5a1f]/35 hover:border-rose-300/55",
  },
];

function isHttpUrl(v: unknown): v is string {
  return typeof v === "string" && /^https?:\/\//i.test(v.trim());
}

/** Link VigorBuy dell'item ("" se assente). */
export function getPrimaryAgentHref(item: Record<string, unknown> | null | undefined): string {
  if (!item) return "";
  const v = item[PRIMARY_AGENT.field];
  if (isHttpUrl(v)) return v.trim();

  // Compatibilità: righe vecchie dove il campo dedicato non esiste ancora.
  const legacy = item.source_url;
  if (isHttpUrl(legacy) && /vigorbuy\.(cc|com)/i.test(legacy)) return legacy.trim();
  return "";
}

/** Agent secondari con un link valido (gli altri vengono omessi). */
export function getOtherAgentLinks(item: Record<string, unknown> | null | undefined): AgentLink[] {
  if (!item) return [];
  const out: AgentLink[] = [];
  for (const a of OTHER_AGENTS) {
    const v = item[a.field];
    if (isHttpUrl(v)) out.push({ ...a, href: v.trim() });
  }
  return out;
}
