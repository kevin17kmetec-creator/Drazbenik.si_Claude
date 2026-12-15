import React, { useState, useEffect, useRef } from 'react';
import { MapPin, ChevronLeft, ChevronRight, Clock, Eye, Minus, Plus, Lock, Trophy, ShieldCheck, Truck } from 'lucide-react';
import { AuctionItem, Seller } from "../../types";
import { getIncrement, formatSeconds, checkAndFinalizeAuctionClient } from "../../lib/utils";
import { getDeliveryCardLabel } from "../../lib/shippingRules";
import { toast } from 'sonner';
import { ShareButton } from '../ui/ShareButton';

export const AuctionCardModern: React.FC<{
  item: AuctionItem;
  t: any;
  language: string;
  isVerified: boolean;
  currentUserId?: string;
  hasBid?: boolean;
  myMax?: number;
  isWatched: boolean;
  onWatchToggle: () => void;
  onClick: () => void;
  onBidSubmit?: (item: AuctionItem, amount: number) => Promise<'ok' | 'outbid' | 'error' | 'login_required' | 'cancelled'> | void;
  onSellerClick?: (seller: Seller) => void;
  onTimeUp?: (auctionId: string) => void;
  // Deutscher Kommentar: Optional fuer die Verkaeuferansicht eines beendeten Pakets - Statusmarke auf dem Bild und eigener Fussbereich statt "Vaša dražba"
  statusBadge?: { label: string; className: string };
  sellerFooter?: React.ReactNode;
}> = ({ item, t, language, isVerified, currentUserId, hasBid, myMax, isWatched, onWatchToggle, onClick, onBidSubmit, onSellerClick, onTimeUp, statusBadge, sellerFooter }) => {
  const [timeLeftStr, setTimeLeftStr] = useState('');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [signedImages, setSignedImages] = useState<string[]>([]);
  const seller = (item as any).seller;
  const isSeller = Boolean(currentUserId && (
    item.sellerId === currentUserId || 
    (item as any).seller_id === currentUserId ||
    (seller && (seller.id === currentUserId || (seller as any).id === currentUserId))
  ));
  const isWinner = Boolean(currentUserId && (item.winnerId === currentUserId || (item as any).winner_id === currentUserId));
  const userMax = isWinner 
    ? Math.max(item.currentBid, myMax || item.currentBid)
    : item.currentBid;
  const minNextBid = userMax + getIncrement(userMax);
  const [bidValue, setBidValue] = useState(minNextBid);
  const [isBidding, setIsBidding] = useState(false);
  const hasEndedFiredRef = useRef(false);

  useEffect(() => {
    if (!item?.images) return;
    const urls = item.images.map((imgPath: string) => {
      if (imgPath.startsWith('http') || imgPath.startsWith('blob:') || imgPath.startsWith('data:')) return imgPath;
      return `https://storage.googleapis.com/auction-images/${imgPath}`;
    });
    setSignedImages(urls);
  }, [item?.images]);

  useEffect(() => { 
    const baseline = isWinner 
      ? Math.max(item.currentBid, myMax || item.currentBid)
      : item.currentBid;
    setBidValue(baseline + getIncrement(baseline)); 
  }, [item.currentBid, isWinner, myMax]);

  useEffect(() => {
    const update = () => {
      const diff = Math.max(0, Math.floor((item.endTime.getTime() - Date.now()) / 1000));
      setTimeLeftStr(formatSeconds(diff));
      
      if (diff === 0 && !hasEndedFiredRef.current) {
        hasEndedFiredRef.current = true;
        checkAndFinalizeAuctionClient(item.id);
        if (onTimeUp) {
            setTimeout(() => {
                onTimeUp(item.id);
            }, 1000);
        }
      }
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [item.endTime, item.id, onTimeUp]);

  const handleAdjustBid = (dir: 'up' | 'down') => {
    const step = getIncrement(bidValue);
    setBidValue(prev => dir === 'up' ? prev + step : Math.max(minNextBid, prev - step));
  };

  const handleBidClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isSeller) return;
    if (!onBidSubmit) {
      toast.error("Za oddajo ponudbe se morate prijaviti ali registrirati.");
      return;
    }
    setIsBidding(true);
    await onBidSubmit(item, bidValue);
    setIsBidding(false);
  };

  const deliveryLabel = getDeliveryCardLabel(item);

  // Border logic
  let borderClass = "border-stone-200/80";
  if (hasBid) {
    borderClass = isWinner ? "border-green-500 border-2 ring-2 ring-green-500/20" : "border-red-500 border-2 ring-2 ring-red-500/20";
  }

  return (
    <div className={`bg-white rounded-2xl md:rounded-[2rem] overflow-hidden shadow-[0_2px_12px_rgba(60,40,10,0.06)] hover:shadow-[0_18px_40px_rgba(60,40,10,0.14)] md:hover:-translate-y-1.5 transition-all duration-300 group flex flex-col border relative ${borderClass}`}>
      <div className="relative aspect-[4/3] w-full overflow-hidden cursor-pointer group/image" onClick={onClick}>
        <img 
          src={signedImages[currentImageIndex] || item.images[currentImageIndex]} 
          alt={item.title[language] || item.title['SLO']} 
          loading="lazy" 
          referrerPolicy="no-referrer" 
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-100" 
        />
        {(signedImages.length > 1 || item.images.length > 1) && (
          <>
            <button 
              onClick={(e) => { e.stopPropagation(); setCurrentImageIndex((prev) => (prev - 1 + (signedImages.length || item.images.length)) % (signedImages.length || item.images.length)); }}
              className="absolute left-2 top-1/2 -translate-y-1/2 p-1 bg-white/30 hover:bg-white/60 rounded-full opacity-0 group-hover/image:opacity-100 transition-opacity"
            >
                <ChevronLeft size={16} className="text-white" />
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); setCurrentImageIndex((prev) => (prev + 1) % (signedImages.length || item.images.length)); }}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 bg-white/30 hover:bg-white/60 rounded-full opacity-0 group-hover/image:opacity-100 transition-opacity"
            >
                <ChevronRight size={16} className="text-white" />
            </button>
          </>
        )}
        <div className="absolute top-2 left-2 md:top-4 md:left-4 bg-white/90 backdrop-blur-md px-2 md:px-3 py-1 md:py-1.5 rounded-full max-w-[70%] break-words leading-tight text-[9px] md:text-[10px] font-bold tracking-wide text-stone-700 shadow-sm flex items-center gap-1.5 border border-stone-200">
          <MapPin size={10} className="text-[#FEBA4F]" /> {item.location[language] || item.location['SLO']}
        </div>

        <div className="absolute top-2 right-2 md:top-4 md:right-4 flex flex-col items-end gap-2">
          {/* Deutscher Kommentar: Beobachten nur bei laufenden Auktionen */}
          {!(item.status === 'completed' || (item as any).payment_status === 'paid' || new Date(item.endTime).getTime() <= Date.now()) && (
          <button 
            onClick={(e) => { e.stopPropagation(); onWatchToggle(); }}
            className={`p-2 rounded-xl backdrop-blur-sm shadow-lg border transition-all ${isWatched ? 'bg-[#FEBA4F] border-[#FEBA4F] text-[#0A1128]' : 'bg-white/90 border-stone-200 text-stone-700 hover:bg-white'}`}
          >
            <Eye size={14} />
          </button>
          )}
          <ShareButton item={item} language={language} t={t} />
          {isWinner && (
            <div className="bg-green-500 text-white backdrop-blur-sm px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg flex items-center gap-1.5 border border-green-400/50 animate-pulse">
              <Trophy size={10} /> {t('leading') || 'Vodilni'}
            </div>
          )}
        </div>
        {statusBadge && (
          <div className={`absolute bottom-3 left-3 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg border ${statusBadge.className}`}>
            {statusBadge.label}
          </div>
        )}
      </div>
      <div className="p-3 sm:p-6 flex flex-col flex-1">
        <h3 className="text-sm sm:text-lg font-bold leading-snug text-stone-900 hover:text-amber-700 transition-colors line-clamp-2 cursor-pointer mb-2 md:mb-4" onClick={onClick}>{item.title[language] || item.title['SLO']}</h3>

        <div className="flex items-center gap-2 md:gap-3 mb-2 md:mb-4">
          <div className="bg-amber-50 p-1.5 md:p-2 rounded-lg text-amber-600 border border-amber-100"><Clock size={14} /></div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-stone-900">
            <span className="text-stone-400 block">{t('timeLeft')}</span>
            <span className="text-stone-900 tabular-nums text-xs md:text-sm">{timeLeftStr}</span>
          </div>
        </div>
        <div className="mt-auto pt-3 md:pt-5 border-t border-stone-100">
          <div className="flex justify-between items-end mb-2 md:mb-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400 mb-1">{t('currentBid')}</p>
              <p className="text-xl md:text-2xl font-black text-stone-900 tabular-nums">€{item.currentBid.toLocaleString('sl-SI')}</p>
              {isWinner && (myMax || 0) > item.currentBid && (
                  <p className="text-[9px] font-black uppercase tracking-widest text-green-600 mt-1">Moja max: €{Number(myMax).toLocaleString('sl-SI')}</p>
              )}
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400 mb-1">{t('bidCount')}</p>
              <p className="text-sm font-black text-stone-900">{item.bidCount}</p>
            </div>
          </div>
          {/* Deutscher Kommentar: Uebergabeart eindeutig zeigen - beides, nur Versand oder nur Abholung */}
          {deliveryLabel && (
            <div className={`mb-3 md:mb-4 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[10px] md:text-[11px] font-bold leading-tight ${deliveryLabel.kind === 'both' ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-stone-50 border-stone-200 text-stone-600'}`}>
              {deliveryLabel.kind === 'both' ? (
                <><MapPin size={12} className="shrink-0" /><Truck size={12} className="shrink-0" /></>
              ) : deliveryLabel.kind === 'shipping' ? (
                <Truck size={12} className="shrink-0 text-[#FEBA4F]" />
              ) : (
                <MapPin size={12} className="shrink-0 text-[#FEBA4F]" />
              )}
              <span className="min-w-0">{deliveryLabel.text}</span>
            </div>
          )}
          {isSeller && sellerFooter ? (
            <div onClick={(e) => e.stopPropagation()}>{sellerFooter}</div>
          ) : isSeller ? (
            <div className="h-12 w-full bg-stone-50 border border-stone-200 rounded-2xl flex items-center justify-center gap-2 text-stone-500 font-black text-[10px] uppercase tracking-widest cursor-default select-none">
              <ShieldCheck size={14} className="text-[#FEBA4F]" /> Vaša dražba
            </div>
          ) : (
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2 md:gap-4 w-full relative">
               <div className="flex items-center bg-stone-50 rounded-2xl border border-stone-200 p-1 md:flex-[5]">
                  <button onClick={(e) => { e.stopPropagation(); handleAdjustBid('down'); }} className="w-8 h-10 flex items-center justify-center text-stone-400 hover:text-stone-900 hover:bg-stone-200/60 rounded-xl transition-all flex-shrink-0"><Minus size={14}/></button>
                  <div className="flex-1 flex items-center justify-center px-1">
                      <span className="text-stone-400 font-black text-lg mr-1">€</span>
                      <input type="text" value={bidValue} readOnly className="w-full bg-transparent text-center text-stone-900 font-black text-lg outline-none tabular-nums" />
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); handleAdjustBid('up'); }} className="w-8 h-10 flex items-center justify-center text-stone-400 hover:text-stone-900 hover:bg-stone-200/60 rounded-xl transition-all flex-shrink-0"><Plus size={14}/></button>
               </div>
               <button 
                  onClick={handleBidClick} 
                  disabled={isBidding} 
                  className={`h-10 md:h-12 md:flex-[4] px-2 py-1.5 leading-tight text-center rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-lg flex items-center justify-center gap-2 ${isVerified && onBidSubmit ? 'bg-[#0A1128] text-white hover:bg-[#FEBA4F] hover:text-[#0A1128]' : 'bg-stone-200 text-stone-500'} ${isBidding ? 'opacity-75 cursor-not-allowed' : ''}`}
               >
                  {isBidding ? (
                      <div className="w-4 h-4 border-2 border-[#0A1128]/30 border-t-[#0A1128] rounded-full animate-spin" />
                  ) : !onBidSubmit || !isVerified ? (
                      <div className="flex items-center justify-center gap-1.5">
                        <Lock size={14} className="flex-shrink-0" />
                        {(() => {
                            const rawText = isWinner ? (t('increaseBid') || 'Zvišaj ponudbo') : (t('placeBid') || 'Oddaj ponudbo');
                            const words = rawText.trim().split(/\s+/);
                            if (words.length === 2) {
                              return (
                                <span className="flex flex-col items-center leading-tight">
                                  <span>{words[0]}</span>
                                  <span>{words[1]}</span>
                                </span>
                              );
                            }
                            return <span>{rawText}</span>;
                        })()}
                      </div>
                  ) : (() => {
                      const rawText = isWinner ? (t('increaseBid') || 'Zvišaj ponudbo') : (t('placeBid') || 'Oddaj ponudbo');
                      const words = rawText.trim().split(/\s+/);
                      if (words.length === 2) {
                        return (
                          <span className="flex flex-col items-center leading-tight">
                            <span>{words[0]}</span>
                            <span>{words[1]}</span>
                          </span>
                        );
                      }
                      return <span>{rawText}</span>;
                  })()}
               </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
