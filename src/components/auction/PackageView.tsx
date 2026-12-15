import React from 'react';
import { ArrowLeft, Layers, Clock, ShieldCheck, Building2, MapPin, Truck, Upload } from 'lucide-react';
import { AuctionItem, Seller } from '../../types';
import { AuctionCard } from "@/src/components/auction/AuctionCard";
import { formatSeconds } from "../../lib/utils";
import { getSellerAuctionState, SellerAuctionState } from "../../lib/sellerAuctionState";
import { confirmDialog } from "../../lib/dialog";

export interface PackageViewProps {
  packageId: string;
  packageTitle: string;
  items: AuctionItem[];
  t: any;
  language: string;
  isVerified: boolean;
  watchlist: string[];
  currentUserId?: string;
  bidAuctionIds?: string[];
  myBidsMap?: Map<string, number>;
  onWatchToggle: (id: string) => void;
  onAuctionClick: (item: AuctionItem) => void;
  onBidSubmit?: (item: AuctionItem, amount: number) => Promise<'ok' | 'outbid' | 'error' | 'login_required' | 'cancelled'> | void;
  onSellerClick?: (seller: Seller) => void;
  onTimeUp?: (auctionId: string) => void;
  onBack: () => void;
  // Deutscher Kommentar: Nur fuer den Verkaeufer - erneute Veroeffentlichung nicht verkaufter Artikel
  onRepublishSingle?: (item: AuctionItem) => Promise<void> | void;
  onRepublishAllUnsold?: (items: AuctionItem[]) => Promise<void> | void;
  // Deutscher Kommentar: Angebot an den 2. Bieter (oeffnet den Bestaetigungsdialog mit Preis)
  onOfferSecond?: (item: AuctionItem) => Promise<void> | void;
  // Deutscher Kommentar: Ganzes Paket loeschen (nur Verkaeufer, Server prueft Zustand)
  onDeletePackage?: () => Promise<void> | void;
}

export const PackageView: React.FC<PackageViewProps> = ({
  packageId,
  packageTitle,
  items,
  t,
  language,
  isVerified,
  watchlist,
  currentUserId,
  bidAuctionIds = [],
  myBidsMap,
  onWatchToggle,
  onAuctionClick,
  onBidSubmit,
  onSellerClick,
  onTimeUp,
  onBack,
  onRepublishSingle,
  onRepublishAllUnsold,
  onOfferSecond,
  onDeletePackage
}) => {
  const firstItem = items[0];
  const seller = (firstItem as any)?.seller || {
    id: firstItem?.sellerId || (firstItem as any)?.seller_id || firstItem?.sellerName || 'seller',
    name: { 
      SLO: firstItem?.sellerName || 'Preverjen prodajalec', 
      EN: firstItem?.sellerName || 'Verified seller', 
      DE: firstItem?.sellerName || 'Geprüfter Verkäufer' 
    },
    company_name: firstItem?.sellerName || 'Preverjen prodajalec',
    sellerName: firstItem?.sellerName || 'Preverjen prodajalec'
  };
  const sellerDisplay = firstItem?.sellerName || 'Preverjen prodajalec';

  // Calculate package end time
  const maxEndTime = items.reduce((max, it) => {
    const end = new Date(it.endTime).getTime();
    return end > max ? end : max;
  }, 0);

  const [timeLeft, setTimeLeft] = React.useState('');

  // Deutscher Kommentar: Verkaeuferansicht - Zustand je Artikel (verkauft, wartet auf Zahlung, nicht verkauft ...)
  const packageSellerId = firstItem?.sellerId || (firstItem as any)?.seller_id;
  const isOwner = Boolean(currentUserId && packageSellerId && currentUserId === packageSellerId);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [nowTick, setNowTick] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (!isOwner) return;
    const iv = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(iv);
  }, [isOwner]);
  const stateOf = (it: AuctionItem): SellerAuctionState => getSellerAuctionState(it, nowTick);
  const unsoldItems = isOwner ? items.filter((it) => stateOf(it) === 'unsold') : [];
  const STATE_BADGE: Record<SellerAuctionState, { label: string; className: string } | null> = {
    active: null,
    paid: { label: 'Prodano in plačano', className: 'bg-green-600 text-white border-green-400' },
    awaiting_payment: { label: 'Prodano, čaka na plačilo', className: 'bg-[#FEBA4F] text-[#0A1128] border-[#FEBA4F]' },
    offered_2nd: { label: 'Ponujeno 2. ponudniku', className: 'bg-blue-600 text-white border-blue-400' },
    unsold: { label: 'Neprodano', className: 'bg-slate-700 text-white border-slate-500' }
  };

  const republishSingle = async (it: AuctionItem) => {
    if (!onRepublishSingle || busyId) return;
    const ok = await confirmDialog(
      "Ta dražba bo ponovno objavljena posamično in ne več kot del večpredmetne dražbe. Ostali predmeti zbirke ostanejo nespremenjeni. Želite nadaljevati?",
      { confirmLabel: 'Objavi posamično' }
    );
    if (!ok) return;
    setBusyId(it.id);
    try { await onRepublishSingle(it); } finally { setBusyId(null); }
  };
  // Deutscher Kommentar: Wie in der Einzelliste - Angebot an den 2. Bieter nur nach geplatzter Zahlung des Gewinners und wenn es einen 2. Bieter gibt
  const canOfferSecond = (it: AuctionItem) => {
    const a: any = it;
    const pas = a.post_auction_status;
    const dl = a.payment_deadline ? new Date(a.payment_deadline).getTime() : 0;
    // Deutscher Kommentar: Der Server erlaubt das Angebot auch, wenn die Zahlungsfrist abgelaufen ist, der Cron den Status aber noch nicht umgestellt hat
    const firstFailed = pas === 'failed_1st' || ((pas === 'awaiting_payment_1st' || pas === 'pending_payment' || pas === 'awaiting_payment') && dl > 0 && dl <= nowTick);
    return firstFailed && Boolean(a.has_second_bidder || a.hasSecondBidder || a.second_winner_id);
  };
  const republishAll = async () => {
    if (!onRepublishAllUnsold || busyId || unsoldItems.length === 0) return;
    const withSecond = unsoldItems.filter(canOfferSecond).length;
    if (withSecond > 0) {
      const ok = await confirmDialog(
        `Pri ${withSecond} ${withSecond === 1 ? 'predmetu' : 'predmetih'} lahko dražbo še ponudite 2. ponudniku. S ponovno objavo ta možnost propade. Želite vseeno ponovno objaviti vse neprodane predmete?`,
        { confirmLabel: 'Objavi vse' }
      );
      if (!ok) return;
    }
    setBusyId('all');
    try { await onRepublishAllUnsold(unsoldItems); } finally { setBusyId(null); }
  };

  React.useEffect(() => {
    const update = () => {
      if (!maxEndTime) {
        setTimeLeft(t('ended') || 'Zaključeno');
        return;
      }
      const now = Date.now();
      const diff = Math.max(0, Math.floor((maxEndTime - now) / 1000));
      if (diff === 0) {
        setTimeLeft(t('ended') || 'Zaključeno');
      } else {
        setTimeLeft(formatSeconds(diff));
      }
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [maxEndTime, t]);

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in">
      {/* Back button */}
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-slate-400 hover:text-[#0A1128] font-black uppercase text-[10px] tracking-widest mb-8 transition-colors"
      >
        <ArrowLeft size={16} />
        <span>Nazaj na vse dražbe</span>
      </button>

      {/* Collection Header Banner */}
      <div className="bg-[#0A1128] text-white rounded-[2.5rem] p-8 sm:p-12 shadow-2xl mb-12 border border-white/10 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 relative z-10">
          <div>
            <div className="flex items-center gap-3 mb-3 flex-wrap">
              <span className="bg-[#FEBA4F] text-[#0A1128] text-xs font-black uppercase px-3.5 py-1.5 rounded-xl tracking-widest flex items-center gap-1.5 shadow-md">
                <Layers size={15} /> Zbirka dražb
              </span>
              <span className="bg-white/10 text-white border border-white/10 text-xs font-black uppercase px-3.5 py-1.5 rounded-xl tracking-widest flex items-center gap-1">
                {items.length} {items.length === 2 ? 'artikla' : items.length <= 4 ? 'artikli' : 'artiklov'} v zbirki
              </span>
              {firstItem && (
                <span className="bg-white/10 text-slate-200 border border-white/10 text-xs font-black uppercase px-3.5 py-1.5 rounded-xl tracking-widest flex items-center gap-1.5">
                  <MapPin size={13} className="text-[#FEBA4F]" />
                  <span>{firstItem.region || (typeof firstItem.location === 'object' ? firstItem.location?.SLO : firstItem.location)}</span>
                </span>
              )}
              {firstItem && (
                <span className="bg-white/10 text-slate-200 border border-white/10 text-xs font-black uppercase px-3.5 py-1.5 rounded-xl tracking-widest flex items-center gap-1.5">
                  <Truck size={13} className="text-[#FEBA4F]" />
                  <span>
                    {(firstItem as any).delivery_option === 'pickup_only' || firstItem.delivery_method === 'pickup'
                      ? 'Samo osebni prevzem'
                      : (firstItem as any).delivery_option === 'shipping_only' || firstItem.delivery_method === 'post' || firstItem.delivery_method === 'shipping'
                        ? 'Samo pošiljanje'
                        : 'Osebni prevzem in pošiljanje'}
                  </span>
                </span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight">{packageTitle}</h1>
            <div className="flex items-center gap-4 mt-4 text-sm text-slate-300">
              <button 
                onClick={() => seller && onSellerClick?.(seller)}
                className="flex items-center gap-2 font-black uppercase tracking-widest text-xs text-slate-300 hover:text-[#FEBA4F] transition-colors"
              >
                <Building2 size={16} className="text-[#FEBA4F]" /> Prodajalec: <strong className="text-white hover:text-[#FEBA4F] underline underline-offset-4">{sellerDisplay}</strong>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-white/5 backdrop-blur-sm border border-white/10 p-6 rounded-2xl shrink-0">
            <div>
              <div className="text-xs font-black uppercase tracking-widest text-slate-400">Zadnja dražba v zbirki poteče čez</div>
              <div className="text-3xl font-black text-[#FEBA4F] flex items-center gap-3 mt-1 tabular-nums">
                <Clock size={24} />
                <span>{timeLeft}</span>
              </div>
            </div>
          </div>
        </div>

        {isOwner && onRepublishAllUnsold && unsoldItems.length > 0 && (
          <div className="mt-8 p-5 rounded-2xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
            <div>
              <p className="text-sm font-black text-white">Neprodanih predmetov: {unsoldItems.length} od {items.length}</p>
              <p className="text-xs font-medium text-slate-400 mt-1">Ponovno se objavijo samo neprodani predmeti, skupaj kot večpredmetna dražba. Prodani predmeti in predmeti, ki čakajo na plačilo, ostanejo nedotaknjeni.</p>
            </div>
            <button
              onClick={republishAll}
              disabled={busyId !== null}
              className="shrink-0 bg-[#FEBA4F] text-[#0A1128] px-6 py-3.5 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-white transition-all disabled:opacity-60 flex items-center justify-center gap-2"
            >
              <Upload size={16} /> {busyId === 'all' ? 'Objavljanje...' : `Ponovno objavi vse neprodane (${unsoldItems.length})`}
            </button>
          </div>
        )}

        {isOwner && onDeletePackage && nowTick > maxEndTime && (
          <div className="mt-4 p-5 rounded-2xl bg-red-500/10 border border-red-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
            <div>
              <p className="text-sm font-black text-white">Izbriši paket</p>
              <p className="text-xs font-medium text-slate-300 mt-1">Izbrišejo se vsi predmeti paketa s ponudbami in zasebnimi podatki. Mogoče samo, če noben predmet ni plačan ali v postopku plačila.</p>
            </div>
            <button
              onClick={async () => {
                if (busyId) return;
                setBusyId('delete');
                try { await onDeletePackage(); } finally { setBusyId(null); }
              }}
              disabled={busyId !== null}
              className="shrink-0 bg-red-500 text-white px-6 py-3.5 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-red-600 transition-all disabled:opacity-60"
            >
              {busyId === 'delete' ? 'Brisanje...' : 'Izbriši paket'}
            </button>
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-white/10 text-xs font-medium text-slate-400 flex items-center gap-2">
          <ShieldCheck size={18} className="text-green-400 shrink-0" />
          <span>Vse zmagane artikle te zbirke prejmete skupaj na enem računu z združeno provizijo po poteku vseh dražb.</span>
        </div>
      </div>

      {/* Grid of Items - exactly identical to the main grid */}
      <div className="flex items-center gap-4 mb-8">
        <div className="bg-[#FEBA4F] w-2.5 h-10 rounded-full shadow-lg"></div>
        <h2 className="text-3xl font-black text-[#0A1128] uppercase tracking-tighter italic">
          Artikli v tej zbirki ({items.length})
        </h2>
      </div>

      <div 
        className="grid gap-8 justify-center" 
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 320px))' }}
      >
        {items.map(item => {
          const itemHasBid = bidAuctionIds.includes(item.id);
          return (
            <AuctionCard
              key={item.id}
              item={item}
              t={t}
              language={language}
              isVerified={isVerified}
              currentUserId={currentUserId}
              hasBid={itemHasBid}
              myMax={myBidsMap?.get(item.id)}
              isWatched={watchlist.includes(item.id)}
              onWatchToggle={() => onWatchToggle(item.id)}
              onClick={() => onAuctionClick(item)}
              onBidSubmit={onBidSubmit}
              onSellerClick={onSellerClick}
              onTimeUp={onTimeUp}
              statusBadge={isOwner ? (STATE_BADGE[stateOf(item)] || undefined) : undefined}
              sellerFooter={isOwner && stateOf(item) === 'unsold' && onRepublishSingle ? (
                <div className="flex flex-col gap-2">
                {canOfferSecond(item) && onOfferSecond && (
                  <button
                    onClick={() => onOfferSecond(item)}
                    disabled={busyId !== null}
                    className="h-12 w-full bg-blue-600 text-white rounded-2xl flex items-center justify-center gap-2 font-black text-[10px] uppercase tracking-widest hover:bg-blue-700 transition-all disabled:opacity-60"
                  >
                    Ponudi 2. ponudniku
                  </button>
                )}
                <button
                  onClick={() => republishSingle(item)}
                  disabled={busyId !== null}
                  className="h-12 w-full bg-[#FEBA4F] text-[#0A1128] rounded-2xl flex items-center justify-center gap-2 font-black text-[10px] uppercase tracking-widest hover:bg-white transition-all disabled:opacity-60"
                >
                  <Upload size={14} /> {busyId === item.id ? 'Objavljanje...' : 'Ponovno objavi posamično'}
                </button>
                </div>
              ) : undefined}
            />
          );
        })}
      </div>
    </div>
  );
};
