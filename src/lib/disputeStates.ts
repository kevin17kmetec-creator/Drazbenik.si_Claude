import { useSyncExternalStore } from 'react';
import { getAuthHeaders } from './authFetch';

// Deutscher Kommentar: Kleiner globaler Speicher fuer Reklamationszustaende (pro Auktion), damit Hinweise direkt auf den Karten stehen koennen

export type DisputeStateName = 'awaiting_seller_proof' | 'under_review' | 'info_requested' | 'resolved_refund' | 'resolved_seller';

export interface DisputeStateInfo {
  state: DisputeStateName;
  kind: string;
  opened_at: string | null;
  proof_until: string | null;
  seller_proof_at: string | null;
  info_target: string | null;
  refund_reason: string | null;
  role: 'buyer' | 'seller';
  tx_id: string;
}

let states: Record<string, DisputeStateInfo> = {};
const listeners = new Set<() => void>();
let inFlight: Promise<void> | null = null;

export function refreshDisputeStates(): Promise<void> {
  if (inFlight) return inFlight;
  inFlight = (async () => {
    try {
      const res = await fetch('/api/orders/my-dispute-states', { headers: await getAuthHeaders() });
      if (!res.ok) return;
      const data = await res.json();
      states = data.states || {};
      listeners.forEach((l) => l());
    } catch (e) {
      // Deutscher Kommentar: Ohne Antwort bleiben die bisherigen Zustaende stehen
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

export function useDisputeState(auctionId: string | undefined | null): DisputeStateInfo | null {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; },
    () => (auctionId ? states[auctionId] || null : null),
    () => null
  );
}

// Deutscher Kommentar: Alle Zustaende als Objekt, fuer Listen, in denen pro Zeile kein eigener Hook moeglich ist
export function useDisputeStatesMap(): Record<string, DisputeStateInfo> {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; },
    () => states,
    () => states
  );
}
