// components/HomeButton.tsx
// Pulsante "Torna alla home" uguale in tutte le pagine.
import Link from "next/link";

export default function HomeButton({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      title="Torna alla home"
      className={[
        "group inline-flex h-10 shrink-0 items-center rounded-full border border-white/12 bg-white/[0.05] text-[13px] font-medium text-white/85",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur transition duration-200",
        "hover:border-white/25 hover:bg-white/[0.09] hover:text-white",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30",
        "gap-2 pl-1.5 pr-4 whitespace-nowrap",
        className,
      ].join(" ")}
    >
      <span className="grid h-7 w-7 place-items-center rounded-full bg-white/[0.08] ring-1 ring-white/10 transition group-hover:bg-white/[0.14]">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5">
          <path d="M12 4.5 6.5 10l5.5 5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      Torna alla home
    </Link>
  );
}
