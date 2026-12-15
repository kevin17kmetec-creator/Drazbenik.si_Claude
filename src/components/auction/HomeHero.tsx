import React, { useMemo, useState, useEffect } from 'react';
import { ShieldCheck, BadgeCheck, Lock, Handshake, ArrowRight, PlayCircle } from 'lucide-react';
import { AuctionItem } from "../../types";
import { StaticTimer } from "@/src/components/ui/StaticTimer";

// Deutscher Kommentar: Rein visueller Einstieg der Startseite, nutzt nur vorhandene Auktionsdaten (keine erfundenen Zahlen)
const getImageUrl = (path: string) => {
  if (!path) return '';
  if (path.startsWith('http') || path.startsWith('data:')) return path;
  return `https://storage.googleapis.com/auction-images/${path}`;
};

type L3 = { SLO: string; EN: string; DE: string };
const T = {
  badge: { SLO: 'Varne spletne dražbe v Sloveniji', EN: 'Safe online auctions in Slovenia', DE: 'Sichere Online-Auktionen in Slowenien' } as L3,
  h1a: { SLO: 'Ponudite z zaupanjem.', EN: 'Bid with confidence.', DE: 'Bieten mit Vertrauen.' } as L3,
  h1b: { SLO: 'Prejmite, kar ste kupili.', EN: 'Get what you bought.', DE: 'Erhalten, was Sie kaufen.' } as L3,
  sub: {
    SLO: 'Denar ostane varno shranjen, dokler ne potrdite prejema. Prodajalce preverjamo, spore rešuje naša ekipa.',
    EN: 'Your money stays safely held until you confirm receipt. Sellers are verified and disputes are handled by our team.',
    DE: 'Ihr Geld bleibt sicher verwahrt, bis Sie den Erhalt bestätigen. Verkäufer werden geprüft, Streitfälle löst unser Team.',
  } as L3,
  cta1: { SLO: 'Oglej si dražbe', EN: 'Browse auctions', DE: 'Auktionen ansehen' } as L3,
  cta2: { SLO: 'Kako deluje?', EN: 'How it works', DE: "So funktioniert's" } as L3,
  live: { SLO: 'Dražba v teku', EN: 'Live auction', DE: 'Laufende Auktion' } as L3,
  bid: { SLO: 'Trenutna ponudba', EN: 'Current bid', DE: 'Aktuelles Gebot' } as L3,
  left: { SLO: 'Do konca', EN: 'Time left', DE: 'Restzeit' } as L3,
  t1: { SLO: 'Denar varno shranjen', EN: 'Money held safely', DE: 'Geld sicher verwahrt' } as L3,
  t1d: { SLO: 'Prodajalec ga prejme šele po vašem potrdilu.', EN: 'The seller is paid only after you confirm.', DE: 'Der Verkäufer erhält es erst nach Ihrer Bestätigung.' } as L3,
  t2: { SLO: 'Preverjeni uporabniki', EN: 'Verified users', DE: 'Geprüfte Nutzer' } as L3,
  t2d: { SLO: 'Ponujajo lahko samo preverjeni računi.', EN: 'Only verified accounts can bid.', DE: 'Nur geprüfte Konten dürfen bieten.' } as L3,
  t3: { SLO: 'Plačila prek Stripe', EN: 'Payments via Stripe', DE: 'Zahlung über Stripe' } as L3,
  t3d: { SLO: 'Kartice obdeluje varen mednarodni ponudnik.', EN: 'Cards are processed by a secure global provider.', DE: 'Karten verarbeitet ein sicherer internationaler Anbieter.' } as L3,
  t4: { SLO: 'Spore rešuje ekipa', EN: 'Disputes handled by us', DE: 'Streitfälle durch uns' } as L3,
  t4d: { SLO: 'Če gre kaj narobe, ste zaščiteni.', EN: 'If anything goes wrong, you are protected.', DE: 'Geht etwas schief, sind Sie geschützt.' } as L3,
};

export const HomeHero: React.FC<{
  items: AuctionItem[];
  language: string;
  onSelectItem: (item: AuctionItem) => void;
  onBrowse: () => void;
  onHowItWorks: () => void;
}> = ({ items, language, onSelectItem, onBrowse, onHowItWorks }) => {
  const lang = (['SLO', 'EN', 'DE'].includes(language) ? language : 'SLO') as keyof L3;
  const featured = useMemo(() => {
    const now = new Date();
    return items
      .filter(a => a.status === 'active' && new Date(a.endTime) > now && a.images && a.images.length > 0)
      .sort((a, b) => (b.bidCount || 0) - (a.bidCount || 0))
      .slice(0, 5);
  }, [items]);
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (featured.length < 2) return;
    const id = setInterval(() => setIdx(i => (i + 1) % featured.length), 6000);
    return () => clearInterval(id);
  }, [featured.length]);
  const item = featured[idx % Math.max(featured.length, 1)];

  const trust = [
    { icon: Lock, t: T.t1, d: T.t1d },
    { icon: BadgeCheck, t: T.t2, d: T.t2d },
    { icon: ShieldCheck, t: T.t3, d: T.t3d },
    { icon: Handshake, t: T.t4, d: T.t4d },
  ];

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#FFF8EC] via-[#FAF7F2] to-[#FAF7F2]">
      <div aria-hidden className="pointer-events-none absolute -top-40 -right-32 w-[620px] h-[620px] rounded-full bg-[#FEBA4F]/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-52 -left-40 w-[520px] h-[520px] rounded-full bg-[#0A1128]/5 blur-3xl" />
      <div className="relative max-w-[1400px] mx-auto px-6 pt-12 pb-10 md:pt-20 md:pb-14 grid lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center">
        <div className="reveal-up">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/80 border border-amber-200 px-4 py-1.5 text-xs font-bold text-amber-800 shadow-sm">
            <ShieldCheck size={14} className="text-amber-600" /> {T.badge[lang]}
          </span>
          <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-[#0A1128] leading-[1.05]">
            {T.h1a[lang]}<br />
            <span className="text-amber-600">{T.h1b[lang]}</span>
          </h1>
          <p className="mt-6 text-base sm:text-lg text-stone-600 max-w-xl leading-relaxed">{T.sub[lang]}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button onClick={onBrowse} className="inline-flex items-center gap-2 rounded-full bg-[#0A1128] text-white px-7 py-3.5 text-sm font-bold shadow-lg shadow-[#0A1128]/20 hover:bg-[#FEBA4F] hover:text-[#0A1128] transition-all">
              {T.cta1[lang]} <ArrowRight size={16} />
            </button>
            <button onClick={onHowItWorks} className="inline-flex items-center gap-2 rounded-full bg-white text-[#0A1128] border border-stone-300 px-7 py-3.5 text-sm font-bold hover:border-[#0A1128] transition-all">
              <PlayCircle size={18} className="text-amber-600" /> {T.cta2[lang]}
            </button>
          </div>
        </div>

        {item && (
          <button
            key={item.id}
            onClick={() => onSelectItem(item)}
            className="reveal-up text-left group rounded-[2rem] bg-white border border-stone-200 shadow-[0_30px_70px_rgba(60,40,10,0.16)] overflow-hidden hover:-translate-y-1 transition-transform duration-300"
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
              <img src={getImageUrl(item.images[0])} alt={item.title[language as 'SLO'] || item.title.SLO} referrerPolicy="no-referrer" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
              <span className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold text-stone-800 shadow">
                <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" /></span>
                {T.live[lang]}
              </span>
            </div>
            <div className="p-6">
              <h3 className="text-xl font-bold text-stone-900 line-clamp-2 min-h-[3.5rem]">{item.title[language as 'SLO'] || item.title.SLO}</h3>
              <div className="mt-4 flex items-end justify-between gap-4 border-t border-stone-100 pt-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-stone-400">{T.bid[lang]}</p>
                  <p className="text-3xl font-black text-stone-900 tabular-nums">€{item.currentBid.toLocaleString('sl-SI')}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-stone-400 mb-1">{T.left[lang]}</p>
                  <div className="scale-[0.7] origin-right"><StaticTimer endTime={item.endTime} /></div>
                </div>
              </div>
            </div>
          </button>
        )}
      </div>

      <div className="relative max-w-[1400px] mx-auto px-6 pb-12">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {trust.map(({ icon: Icon, t, d }, i) => (
            <div key={i} className="reveal-up rounded-2xl bg-white/80 backdrop-blur border border-stone-200 p-5 shadow-sm" style={{ animationDelay: `${i * 80}ms` }}>
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-3"><Icon size={20} /></div>
              <p className="font-bold text-stone-900 text-sm">{t[lang]}</p>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">{d[lang]}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
