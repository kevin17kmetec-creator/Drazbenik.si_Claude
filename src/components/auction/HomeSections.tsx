import React, { useMemo, useRef } from 'react';
import {
  Shirt, Smartphone, Laptop, Bike, Home, Car, Building2, Sparkles, Baby, Tractor, Palette, Music,
  Gem, Wrench, Tv, BookOpen, PawPrint, Ship, ChefHat, HardHat, Landmark, Tag,
  ChevronLeft, ChevronRight, Clock, UserPlus, Gavel, PackageCheck, ArrowRight, Camera,
} from 'lucide-react';
import { AuctionItem, Category } from "../../types";
import { getCategoryTranslation } from "../../lib/translations";
import { StaticTimer } from "@/src/components/ui/StaticTimer";

// Deutscher Kommentar: Rein visuelle Startseiten-Bereiche, nutzen ausschliesslich vorhandene Daten und Callbacks
const ICONS: Record<string, React.ComponentType<{ size?: number }>> = {
  Oblacila: Shirt, Telefoni: Smartphone, Racunalniki: Laptop, ProstiCasInSport: Bike, DomInVrt: Home,
  Avtomobilizem: Car, Nepremicnine: Building2, LepotaInZdravje: Sparkles, OtroškaOprema: Baby,
  Kmetijstvo: Tractor, Umetnine: Palette, Glasbila: Music, Zbirateljstvo: Gem, Orodja: Wrench,
  Elektronika: Tv, Knjige: BookOpen, Zivali: PawPrint, Navtika: Ship, Gostinstvo: ChefHat,
  Gradbenistvo: HardHat, Starine: Landmark, Ostalo: Tag,
};

type L3 = { SLO: string; EN: string; DE: string };
const pick = (o: L3, l: string) => o[(['SLO', 'EN', 'DE'].includes(l) ? l : 'SLO') as keyof L3];
const getImageUrl = (path: string) => {
  if (!path) return '';
  if (path.startsWith('http') || path.startsWith('data:')) return path;
  return `https://storage.googleapis.com/auction-images/${path}`;
};

export const CategoryTiles: React.FC<{ language: string; t: any; onSelect: (c: Category) => void }> = ({ language, t, onSelect }) => {
  const title: L3 = { SLO: 'Brskaj po kategorijah', EN: 'Browse by category', DE: 'Nach Kategorien stöbern' };
  return (
    <section className="max-w-[1400px] mx-auto px-6 pt-4 pb-10">
      <h2 className="text-2xl md:text-3xl font-black tracking-tight text-[#0A1128] mb-6">{pick(title, language)}</h2>
      <div className="flex gap-3 overflow-x-auto pb-3 -mx-6 px-6 snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {(Object.entries(Category) as [string, Category][]).map(([key, value]) => {
          const Icon = ICONS[key] || Tag;
          return (
            <button
              key={key}
              onClick={() => onSelect(value)}
              className="snap-start shrink-0 w-[132px] rounded-2xl bg-white border border-stone-200 p-4 text-left hover:border-amber-400 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(60,40,10,0.12)] transition-all"
            >
              <span className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-3"><Icon size={22} /></span>
              <span className="block text-[13px] font-bold leading-tight text-stone-800 line-clamp-2 min-h-[2.1rem]">{getCategoryTranslation(value, t)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export const EndingSoonRail: React.FC<{ items: AuctionItem[]; language: string; onSelect: (i: AuctionItem) => void; onAll: () => void }> = ({ items, language, onSelect, onAll }) => {
  const ref = useRef<HTMLDivElement>(null);
  const list = useMemo(() => {
    const now = Date.now();
    return items
      .filter(a => a.status === 'active' && new Date(a.endTime).getTime() > now && a.images?.length)
      .sort((a, b) => new Date(a.endTime).getTime() - new Date(b.endTime).getTime())
      .slice(0, 12);
  }, [items]);
  if (list.length < 3) return null;
  const title: L3 = { SLO: 'Kmalu se iztečejo', EN: 'Ending soon', DE: 'Endet bald' };
  const all: L3 = { SLO: 'Vse zadnje priložnosti', EN: 'All last chances', DE: 'Alle letzten Chancen' };
  const scroll = (d: number) => ref.current?.scrollBy({ left: d * 340, behavior: 'smooth' });
  return (
    <section className="max-w-[1400px] mx-auto px-6 pb-12">
      <div className="flex items-end justify-between gap-4 mb-6">
        <h2 className="flex items-center gap-3 text-2xl md:text-3xl font-black tracking-tight text-[#0A1128]">
          <span className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center"><Clock size={20} /></span>
          {pick(title, language)}
        </h2>
        <div className="flex items-center gap-2">
          <button onClick={onAll} className="hidden sm:inline-flex items-center gap-1 text-sm font-bold text-amber-700 hover:text-[#0A1128] mr-2">{pick(all, language)} <ArrowRight size={14} /></button>
          <button onClick={() => scroll(-1)} aria-label="←" className="w-10 h-10 rounded-full bg-white border border-stone-200 flex items-center justify-center hover:border-[#0A1128]"><ChevronLeft size={18} /></button>
          <button onClick={() => scroll(1)} aria-label="→" className="w-10 h-10 rounded-full bg-white border border-stone-200 flex items-center justify-center hover:border-[#0A1128]"><ChevronRight size={18} /></button>
        </div>
      </div>
      <div ref={ref} className="flex gap-5 overflow-x-auto pb-4 -mx-6 px-6 snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {list.map(item => (
          <button key={item.id} onClick={() => onSelect(item)} className="snap-start shrink-0 w-[300px] text-left rounded-3xl bg-white border border-stone-200 overflow-hidden hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(60,40,10,0.14)] transition-all">
            <div className="relative aspect-[4/3] bg-stone-100 overflow-hidden">
              <img src={getImageUrl(item.images[0])} alt="" loading="lazy" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              <div className="absolute bottom-3 left-3 scale-[0.6] origin-bottom-left"><StaticTimer endTime={item.endTime} /></div>
            </div>
            <div className="p-4">
              <p className="font-bold text-stone-900 line-clamp-1">{item.title[language as 'SLO'] || item.title.SLO}</p>
              <p className="mt-1 text-2xl font-black text-stone-900 tabular-nums">€{item.currentBid.toLocaleString('sl-SI')}</p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};

export const HowStrip: React.FC<{ language: string; onMore: () => void }> = ({ language, onMore }) => {
  const head: L3 = { SLO: 'Tri preprosti koraki do varnega nakupa', EN: 'Three simple steps to a safe purchase', DE: 'Drei einfache Schritte zum sicheren Kauf' };
  const more: L3 = { SLO: 'Poglej celoten postopek', EN: 'See the full process', DE: 'Ganzen Ablauf ansehen' };
  const steps = [
    { icon: UserPlus, t: { SLO: 'Registrirajte se in se preverite', EN: 'Register and get verified', DE: 'Registrieren und verifizieren' }, d: { SLO: 'Hitra prijava in preverjanje računa, da lahko ponujate.', EN: 'Quick sign-up and account check so you can bid.', DE: 'Schnelle Anmeldung und Kontoprüfung, damit Sie bieten können.' } },
    { icon: Gavel, t: { SLO: 'Ponudite in zmagajte', EN: 'Bid and win', DE: 'Bieten und gewinnen' }, d: { SLO: 'Sistem do vašega maksimuma ponuja namesto vas.', EN: 'The system bids for you up to your maximum.', DE: 'Das System bietet für Sie bis zu Ihrem Maximum.' } },
    { icon: PackageCheck, t: { SLO: 'Plačajte varno, prevzemite', EN: 'Pay safely, receive', DE: 'Sicher zahlen, erhalten' }, d: { SLO: 'Denar je zaščiten, dokler ne potrdite prejema.', EN: 'Your money is protected until you confirm receipt.', DE: 'Ihr Geld ist geschützt, bis Sie den Erhalt bestätigen.' } },
  ];
  return (
    <section className="bg-[#0A1128] text-white">
      <div className="max-w-[1400px] mx-auto px-6 py-14 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <h2 className="text-3xl md:text-4xl font-black tracking-tight max-w-xl leading-tight">{pick(head, language)}</h2>
          <button onClick={onMore} className="inline-flex items-center gap-2 rounded-full bg-[#FEBA4F] text-[#0A1128] px-6 py-3 text-sm font-bold hover:bg-white transition-colors">{pick(more, language)} <ArrowRight size={16} /></button>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {steps.map(({ icon: Icon, t, d }, i) => (
            <div key={i} className="relative rounded-3xl bg-white/5 border border-white/10 p-7 backdrop-blur">
              <span className="absolute top-5 right-6 text-6xl font-black text-white/5">{i + 1}</span>
              <span className="w-12 h-12 rounded-2xl bg-[#FEBA4F] text-[#0A1128] flex items-center justify-center mb-5"><Icon size={24} /></span>
              <h3 className="text-lg font-bold mb-2">{pick(t, language)}</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{pick(d, language)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export const SellerBand: React.FC<{ language: string; onCreate: () => void }> = ({ language, onCreate }) => {
  const h: L3 = { SLO: 'Imate nekaj za prodati?', EN: 'Have something to sell?', DE: 'Etwas zu verkaufen?' };
  const p: L3 = { SLO: 'Objavite dražbo v nekaj minutah. Plačilo prejmete varno prek Stripe, ko kupec potrdi prejem.', EN: 'List an auction in minutes. Get paid safely via Stripe once the buyer confirms receipt.', DE: 'Auktion in wenigen Minuten einstellen. Sichere Auszahlung über Stripe nach Bestätigung des Käufers.' };
  const b: L3 = { SLO: 'Objavi dražbo', EN: 'Create auction', DE: 'Auktion erstellen' };
  return (
    <section className="max-w-[1400px] mx-auto px-6 py-14">
      <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-[#FEBA4F] to-[#F59E0B] p-8 md:p-14 flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div aria-hidden className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-white/25 blur-2xl" />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#0A1128]/70 mb-3"><Camera size={14} /> {pick({ SLO: 'Za prodajalce', EN: 'For sellers', DE: 'Für Verkäufer' }, language)}</span>
          <h2 className="text-3xl md:text-4xl font-black text-[#0A1128] tracking-tight">{pick(h, language)}</h2>
          <p className="mt-3 text-[#0A1128]/80 text-base md:text-lg">{pick(p, language)}</p>
        </div>
        <button onClick={onCreate} className="relative shrink-0 inline-flex items-center justify-center gap-2 rounded-full bg-[#0A1128] text-white px-8 py-4 text-sm font-bold shadow-xl hover:bg-white hover:text-[#0A1128] transition-colors">{pick(b, language)} <ArrowRight size={16} /></button>
      </div>
    </section>
  );
};
