import { useEffect, useState } from 'react';
import { getAuthHeaders } from './authFetch';

// Deutscher Kommentar: Betrag, der dem Verkaeufer jetzt zur Auszahlung zur Verfuegung steht (Anzeige in der Kopfzeile).
// Abruf beim Start, bei Fokus, alle 5 Minuten und wenn neue Benachrichtigungen eintreffen (z. B. Freigabe).
export function usePayoutBalance(uid: string | undefined | null, enabled: boolean, refreshKey: number | string = 0): number | null {
  const [payableCents, setPayableCents] = useState<number | null>(null);
  useEffect(() => {
    if (!uid || !enabled) { setPayableCents(null); return; }
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch('/api/seller/balance', { headers: await getAuthHeaders() });
        if (!res.ok) return;
        const d = await res.json();
        if (cancelled || d?.hasAccount === false) return;
        const v = d?.payableCents ?? d?.releasableCents;
        if (typeof v === 'number') setPayableCents(v);
      } catch { /* Anzeige ist optional */ }
    };
    load();
    const iv = window.setInterval(load, 5 * 60 * 1000);
    const onFocus = () => { load(); };
    window.addEventListener('focus', onFocus);
    return () => { cancelled = true; window.clearInterval(iv); window.removeEventListener('focus', onFocus); };
  }, [uid, enabled, refreshKey]);
  return payableCents;
}
