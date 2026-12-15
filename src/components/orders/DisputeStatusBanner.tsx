import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, MessageSquare, ShieldAlert } from 'lucide-react';
import { useDisputeState } from '../../lib/disputeStates';

// Deutscher Kommentar: Sichtbarer Reklamationsstatus direkt auf der Auktionskarte (Kaeufer und Verkaeufer), mit der jeweils naechsten Aktion
export const DisputeStatusBanner: React.FC<{
  auctionId: string;
  role: 'buyer' | 'seller';
  onOpenTimeline?: (auctionId: string) => void;
  onOpenSupportChat?: (auctionId: string) => void;
  className?: string;
}> = ({ auctionId, role, onOpenTimeline, onOpenSupportChat, className = '' }) => {
  const d = useDisputeState(auctionId);
  if (!d) return null;

  const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString('sl-SI', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
  const notReceived = d.kind === 'not_received';
  const askedMe = d.state === 'info_requested' && d.info_target === role;

  let tone = 'bg-amber-50 border-amber-200 text-amber-900';
  let icon = <Clock size={16} className="shrink-0 mt-0.5" />;
  let title = '';
  let text = '';
  let action: React.ReactNode = null;

  const btn = (label: string, onClick: () => void, cls: string) => (
    <button type="button" onClick={onClick} className={`mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-colors ${cls}`}>
      {label}
    </button>
  );

  if (d.state === 'awaiting_seller_proof') {
    if (role === 'seller') {
      tone = 'bg-red-50 border-red-300 text-red-900';
      icon = <AlertTriangle size={16} className="shrink-0 mt-0.5 text-red-600" />;
      title = 'Potrebno je vaše dejanje: oddajte dokaz o oddaji';
      text = `Kupec je prijavil, da pošiljka ni prispela. Izplačilo je zadržano.${d.proof_until ? ` Dokaz oddajte do ${fmt(d.proof_until)}, sicer se znesek vrne kupcu.` : ''}`;
      if (onOpenTimeline) action = btn('Oddaj dokaz o oddaji', () => { try { sessionStorage.setItem('timeline_open_proof', auctionId); } catch (e) {} onOpenTimeline(auctionId); }, 'bg-red-600 text-white hover:bg-red-700');
    } else {
      title = 'Pritožba oddana';
      text = `Prijavili ste, da pošiljka ni prispela. Prodajalec mora oddati dokaz o oddaji${d.proof_until ? ` do ${fmt(d.proof_until)}` : ''}. Če ga ne odda, vam znesek vrnemo.`;
    }
  } else if (d.state === 'under_review') {
    icon = <ShieldAlert size={16} className="shrink-0 mt-0.5" />;
    if (role === 'seller') {
      title = notReceived ? 'Dokaz je oddan, pritožba je v obravnavi' : 'Kupec je prijavil težavo s predmetom';
      text = 'Našo odločitev boste prejeli v obvestilih in po e-pošti. Izplačilo je do takrat zadržano.';
    } else {
      title = notReceived && d.seller_proof_at ? 'Prodajalec je oddal dokaz, pritožba je v obravnavi' : 'Pritožba je v obravnavi';
      text = 'Dokaze pregleduje naša ekipa. Odločitev boste prejeli v obvestilih in po e-pošti.';
    }
  } else if (d.state === 'info_requested') {
    if (askedMe) {
      tone = 'bg-blue-50 border-blue-300 text-blue-900';
      icon = <MessageSquare size={16} className="shrink-0 mt-0.5 text-blue-600" />;
      title = 'Potrebno je vaše dejanje: Dražbenik.si potrebuje dodatne informacije';
      text = 'Naša ekipa vam je poslala sporočilo glede pritožbe. Odgovorite v pogovoru in po potrebi priložite dokaze.';
      if (onOpenSupportChat) action = btn('Odpri pogovor', () => onOpenSupportChat(auctionId), 'bg-blue-600 text-white hover:bg-blue-700');
    } else {
      icon = <ShieldAlert size={16} className="shrink-0 mt-0.5" />;
      title = 'Pritožba je v obravnavi';
      text = `Od ${role === 'buyer' ? 'prodajalca' : 'kupca'} smo zahtevali dodatne informacije. Odločitev sledi po njihovem odgovoru.`;
    }
  } else if (d.state === 'resolved_refund') {
    if (role === 'buyer') {
      tone = 'bg-emerald-50 border-emerald-200 text-emerald-900';
      icon = <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-emerald-600" />;
      title = 'Pritožba zaključena: znesek vam je vrnjen';
      text = d.refund_reason === 'seller_no_proof'
        ? 'Prodajalec v roku ni oddal dokaza o oddaji, zato vam vrnemo celoten znesek.'
        : 'Dokazi prodajalca niso zadoščali, zato vam vrnemo celoten znesek.';
    } else {
      tone = 'bg-slate-100 border-slate-300 text-slate-800';
      icon = <AlertTriangle size={16} className="shrink-0 mt-0.5" />;
      title = 'Pritožba zaključena: znesek je vrnjen kupcu';
      text = d.refund_reason === 'seller_no_proof'
        ? 'Dokaz o oddaji ni bil oddan v roku.'
        : 'Predloženi dokazi niso zadoščali.';
    }
  } else {
    if (role === 'seller') {
      tone = 'bg-emerald-50 border-emerald-200 text-emerald-900';
      icon = <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-emerald-600" />;
      title = 'Pritožba zaključena v vašo korist';
      text = 'Dokazi so zadoščali, znesek je sproščen za izplačilo.';
    } else {
      tone = 'bg-slate-100 border-slate-300 text-slate-800';
      icon = <CheckCircle2 size={16} className="shrink-0 mt-0.5" />;
      title = 'Pritožba zaključena: znesek je sproščen prodajalcu';
      text = 'Dokazi prodajalca so zadoščali za izplačilo.';
    }
  }

  return (
    <div className={`flex items-start gap-2.5 border rounded-2xl px-3.5 py-3 text-left ${tone} ${className}`} role="status">
      {icon}
      <div className="min-w-0">
        <p className="text-xs font-black leading-snug">{title}</p>
        <p className="text-xs font-semibold leading-snug mt-0.5 opacity-90">{text}</p>
        {action}
      </div>
    </div>
  );
};
