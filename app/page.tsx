// app/page.tsx
import LanguageMenu from "@/components/LanguageMenu";
import HomeVetrina from "@/components/home/HomeVetrina";
import SellerCards from "@/components/home/SellerCards";
import { HaulParcels, CouponTickets } from "@/components/home/HomeSections";
import { getHomeData, getSellerCards, type SellerCardData } from "@/data/homeData";
import { getHauls, type Haul } from "@/data/haulsFromSheet";
import { getBrandSellerDirectory } from "@/data/sellerDirectoryFromSheet";

export const runtime = "nodejs";
export const revalidate = 300;

async function getCards(): Promise<SellerCardData[]> {
  let directory: { name: string; spreadsheetSeller: string; officialUrl: string; brands: string[] }[] = [];
  try {
    const dir = await getBrandSellerDirectory();
    const byName = new Map<string, (typeof directory)[number]>();
    for (const b of dir) for (const s of b.sellers) if (!byName.has(s.name.toLowerCase())) byName.set(s.name.toLowerCase(), s);
    directory = [...byName.values()];
  } catch (e) {
    console.error("getBrandSellerDirectory failed:", e);
  }
  try {
    return await getSellerCards(directory, 12);
  } catch (e) {
    console.error("getSellerCards failed:", e);
    return [];
  }
}

export default async function HomePage() {
  const [homeData, sellerCards, hauls] = await Promise.all([
    getHomeData(9),
    getCards(),
    getHauls().catch((e): Haul[] => {
      console.error("getHauls failed:", e);
      return [];
    }),
  ]);

  // Se lo Sheet non risponde (spesso perché lo scraper sta usando tutte le letture
  // Google), NON salviamo una home vuota: lanciando l'errore durante l'aggiornamento,
  // Next.js continua a mostrare l'ultima versione buona e riprova alla visita successiva.
  if (!homeData.ok && process.env.NODE_ENV === "production") {
    throw new Error("Sheet non raggiungibile: mantengo l'ultima home valida");
  }

  return (
    <main className="cc-home">
      <LanguageMenu />

      {/* 1) HERO "Vetrina": ricerca, numeri, sezioni e vetrina della spreadsheet */}
      <HomeVetrina data={homeData} />

      {/* 2) BEST SELLER — le carte collezionabili dei seller */}
      <SellerCards cards={sellerCards} />

      {/* 3) HAUL — i pacchi */}
      <HaulParcels hauls={hauls} />

      {/* 4) COUPON — i bigliettini */}
      <CouponTickets />
    </main>
  );
}
