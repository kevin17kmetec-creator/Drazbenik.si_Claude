import React, { useState } from 'react';
import { Layers, ChevronDown, ChevronUp, Truck } from 'lucide-react';
import { toast } from '@/src/lib/toast';
import { getAuthHeaders } from '@/src/lib/authFetch';
import { friendlyError } from '@/src/lib/friendlyError';

const eur = (cents: number) => `€${(cents / 100).toLocaleString('sl-SI', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Deutscher Kommentar: Liste der Teilartikel einer Sammelzahlung; Klick oeffnet die Einzelansicht des Artikels
export const BundleItemsList: React.FC<{
  items: { id: string; title: string; price_cents: number; shipping_cents?: number; image?: string }[];
  onOpenItem?: (id: string) => void;
  defaultOpen?: boolean;
}> = ({ items, onOpenItem, defaultOpen = false }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 px-4 py-3 text-xs font-black uppercase tracking-widest text-[#0A1128]"
      >
        <span className="flex items-center gap-2"><Layers size={14} /> Predmeti v paketu ({items.length})</span>
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>
      {open && (
        <ul className="divide-y divide-slate-200 border-t border-slate-200">
          {items.map((it) => (
            <li key={it.id}>
              <button
                type="button"
                onClick={() => onOpenItem?.(it.id)}
                className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-white transition-colors"
              >
                <span className="text-sm font-bold text-[#0A1128] underline decoration-dotted">{it.title}</span>
                <span className="text-xs font-black text-slate-500 shrink-0">{eur(it.price_cents)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

// Deutscher Kommentar: Zusammenfassung mehrerer Gewinne desselben Pakets vor der Zahlung (noch kein Sammel-Dokument)
export const PackageWinGroup: React.FC<{
  packageId: string;
  title: string;
  items: any[];
  deadlineMs: number;
  onOpenItem: (id: string) => void;
  onBundleCreated: () => void;
}> = ({ packageId, title, items, deadlineMs, onOpenItem, onBundleCreated }) => {
  const [busy, setBusy] = useState(false);
  const total = items.reduce((s, it) => s + Math.round(Number(it.currentBid || it.current_price || 0) * 100), 0);
  const ship = items.reduce((s, it) => s + Math.round(Number(it.shipping_cost || 0) * 100), 0);
  const create = async () => {
    setBusy(true);
    try {
      const r = await fetch('/api/packages/bundle', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({ package_id: packageId }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Skupnega plačila ni bilo mogoče pripraviti.');
      toast.success('Skupno plačilo je pripravljeno. Kliknite »Plačaj« pri paketu.');
      onBundleCreated();
    } catch (e: any) {
      toast.error(friendlyError(e, 'Skupnega plačila ni bilo mogoče pripraviti.'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="p-4 sm:p-6 rounded-3xl md:rounded-[2.5rem] border-2 border-blue-200 bg-blue-50/40">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-block px-3 py-1 bg-blue-100 text-blue-700 text-[10px] font-black uppercase tracking-widest rounded-full mb-2">Večpredmetna zmaga</div>
          <h3 className="text-xl md:text-2xl font-black uppercase tracking-tighter text-[#0A1128]">{title}: {items.length} zmagani predmeti</h3>
          <p className="text-xs font-bold text-slate-500 mt-2 max-w-xl">
            Predmete tega paketa plačate skupaj: en račun, ena provizija, ena prevzemna koda. Rok za plačilo je 48 ur od konca zadnje dražbe v paketu
            {deadlineMs > 0 ? ` (do ${new Date(deadlineMs).toLocaleString('sl-SI', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })})` : ''}.
          </p>
          <p className="text-sm font-black text-[#0A1128] mt-2">
            Skupaj predmeti: {eur(total)}{ship > 0 ? ` · seštevek poštnin: ${eur(ship)}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={create}
          disabled={busy}
          className="bg-[#FEBA4F] text-[#0A1128] px-6 py-3.5 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-[#0A1128] hover:text-[#FEBA4F] transition-all shadow-xl disabled:opacity-60"
        >
          {busy ? 'Pripravljam...' : 'Plačaj vse skupaj'}
        </button>
      </div>
      <BundleItemsList
        defaultOpen
        onOpenItem={onOpenItem}
        items={items.map((it) => ({
          id: it.id,
          title: (typeof it.title === 'object' ? (it.title?.SLO || it.title?.EN) : it.title) || 'Predmet',
          price_cents: Math.round(Number(it.currentBid || it.current_price || 0) * 100),
        }))}
      />
    </div>
  );
};

// Deutscher Kommentar: Antrag auf Senkung der Versandkosten (Kaeufer) bzw. Entscheidung (Verkaeufer)
export const ShippingRequestBox: React.FC<{
  bundle: any;
  role: 'buyer' | 'seller';
}> = ({ bundle, role }) => {
  const [busy, setBusy] = useState(false);
  const [newCost, setNewCost] = useState('');
  const req = bundle.shipping_request as { status: string; original_cents?: number; new_cents?: number } | undefined;
  const paid = bundle.payment_status === 'paid' || bundle.post_auction_status === 'paid';
  const maxCents = Number(bundle.bundle_original_shipping_cents) || Math.round(Number(bundle.shipping_cost || 0) * 100);
  const hasShipping = bundle.delivery_option !== 'pickup_only' && maxCents > 0;
  if (!hasShipping) return null;
  if (paid && !req) return null;

  const call = async (url: string, body: any, okMsg: string) => {
    setBusy(true);
    try {
      const r = await fetch(url, { method: 'POST', headers: await getAuthHeaders(), body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Dejanja ni bilo mogoče izvesti.');
      toast.success(okMsg);
    } catch (e: any) {
      toast.error(friendlyError(e, 'Dejanja ni bilo mogoče izvesti.'));
    } finally {
      setBusy(false);
    }
  };

  const statusText =
    req?.status === 'open' ? 'Zahteva za znižanje poštnine je oddana. Do odločitve prodajalca velja prvotna cena in plačilo je mogoče kadarkoli.'
    : req?.status === 'accepted' ? `Prodajalec je znižal poštnino na ${eur(req.new_cents || 0)}.`
    : req?.status === 'declined' ? 'Prodajalec je zavrnil znižanje. Velja prvotna poštnina.'
    : req?.status === 'closed_paid' ? 'Paket je bil plačan pred odločitvijo prodajalca, zahteva ni več aktivna.'
    : '';

  return (
    <div className="mt-3 p-4 rounded-2xl border border-slate-200 bg-white text-xs font-bold text-slate-600 space-y-2">
      <div className="flex items-center gap-2 text-[#0A1128] font-black uppercase tracking-widest text-[11px]"><Truck size={14} /> Poštnina paketa: {eur(Math.round(Number(bundle.shipping_cost || 0) * 100))}</div>
      {statusText && <p>{statusText}</p>}
      {role === 'buyer' && !req && !paid && (
        <>
          <p>Poštnine posameznih predmetov so seštete. Ker se predmeti pošljejo skupaj, lahko prodajalca zaprosite za nižjo skupno poštnino. Rok za plačilo se zaradi tega ne spremeni.</p>
          <button
            type="button"
            disabled={busy}
            onClick={() => call('/api/bundles/shipping-request', { bundle_id: bundle.id }, 'Zahteva je poslana prodajalcu.')}
            className="bg-slate-100 hover:bg-[#FEBA4F] text-[#0A1128] px-4 py-2.5 rounded-xl font-black uppercase tracking-widest text-[10px] transition-colors disabled:opacity-60"
          >
            {busy ? 'Pošiljam...' : 'Zaprosi za znižanje poštnine'}
          </button>
        </>
      )}
      {role === 'seller' && req?.status === 'open' && !paid && (
        <div className="space-y-2">
          <p>Kupec prosi za nižjo skupno poštnino. Če zahtevo sprejmete, vpišite novo poštnino (od 0 € do {eur(maxCents)}).</p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              min={0}
              max={maxCents / 100}
              step="0.01"
              value={newCost}
              onChange={(e) => setNewCost(e.target.value)}
              placeholder="Nova poštnina v €"
              className="w-40 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold outline-none focus:border-[#FEBA4F]"
            />
            <button
              type="button"
              disabled={busy || newCost === ''}
              onClick={() => call('/api/bundles/shipping-response', { bundle_id: bundle.id, action: 'accept', new_shipping_cost: Number(newCost) }, 'Nova poštnina je potrjena.')}
              className="bg-green-600 text-white px-4 py-2.5 rounded-xl font-black uppercase tracking-widest text-[10px] disabled:opacity-60"
            >
              Sprejmi
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => call('/api/bundles/shipping-response', { bundle_id: bundle.id, action: 'decline' }, 'Zahteva je zavrnjena.')}
              className="bg-slate-200 text-slate-700 px-4 py-2.5 rounded-xl font-black uppercase tracking-widest text-[10px] disabled:opacity-60"
            >
              Zavrni
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
