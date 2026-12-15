// Deutscher Kommentar: Zustand einer beendeten Auktion aus Sicht des Verkaeufers (gemeinsam fuer "Neprodane dražbe" und die Paketansicht)

export type SellerAuctionState = 'active' | 'paid' | 'awaiting_payment' | 'offered_2nd' | 'unsold';

const UNSOLD_STATUSES = ['unsold', 'unpaid', 'failed_1st', 'failed_2nd', 'rejected_2nd'];

// Deutscher Kommentar: Dieselbe Regel wie die Liste "Neprodane dražbe" - nur solche Auktionen duerfen erneut veroeffentlicht werden
export function isUnsoldEnded(a: any, nowMs = Date.now()): boolean {
  const endMs = new Date(a?.endTime || a?.end_time).getTime();
  const ended = a?.status === 'completed' || endMs <= nowMs;
  if (!ended) return false;
  if (a?.status === 'archived' || a?.status === 'deleted') return false;
  if (a?.payment_status === 'paid' || a?.post_auction_status === 'paid') return false;
  const hasWinner = !!(a?.winnerId || a?.winner_id);
  const deadlineMs = new Date(a?.payment_deadline || a?.endTime || a?.end_time).getTime() + (a?.payment_deadline ? 0 : 48 * 60 * 60 * 1000);
  return UNSOLD_STATUSES.includes(a?.post_auction_status) || !hasWinner || nowMs > deadlineMs;
}

export function getSellerAuctionState(a: any, nowMs = Date.now()): SellerAuctionState {
  const endMs = new Date(a?.endTime || a?.end_time).getTime();
  const ended = a?.status === 'completed' || endMs <= nowMs;
  if (!ended) return 'active';
  if (a?.payment_status === 'paid' || a?.post_auction_status === 'paid') return 'paid';
  if (a?.post_auction_status === 'offered_2nd') {
    const dl = a?.second_chance_deadline ? new Date(a.second_chance_deadline).getTime() : 0;
    if (dl > nowMs) return 'offered_2nd';
  }
  if (isUnsoldEnded(a, nowMs)) return 'unsold';
  return 'awaiting_payment';
}
