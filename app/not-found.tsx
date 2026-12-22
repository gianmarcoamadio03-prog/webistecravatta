// app/not-found.tsx — pagina 404 con ritorno alla home
import Link from "next/link";
import HomeButton from "@/components/HomeButton";

export default function NotFound() {
  return (
    <main className="grid min-h-[100dvh] place-items-center px-6 text-center text-white">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-violet-300">Errore 404</div>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">Pagina non trovata</h1>
        <p className="mt-3 text-white/55">L&apos;articolo o la pagina che cerchi non esiste più o è stata spostata.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-2.5">
          <HomeButton />
          <Link
            href="/spreadsheet?order=default"
            className="inline-flex h-10 items-center rounded-full px-5 text-[13px] font-bold text-white transition hover:brightness-110"
            style={{ background: "linear-gradient(110deg,#8b5cf6,#38bdf8)" }}
          >
            Apri la Spreadsheet →
          </Link>
        </div>
      </div>
    </main>
  );
}
