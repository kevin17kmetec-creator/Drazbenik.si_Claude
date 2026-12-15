import { adminDb, isDocSnapshotExists, getDocSnapshotData, FieldValue } from '../lib/firebase-admin';
import { cancelAuctionBankTransfer } from './bankTransferCancel';
import { syncPublicProfile } from './publicProfile';
import { createNotification } from './notifications';
import { markIdentityBlocked } from './identityLock';
import { notifyAmlLimitIfExceeded } from './amlExposure';
import Stripe from 'stripe';
import { Resend } from './localizedResend';
import {
  sendEndingSoonNotification,
  sendAuctionWonNotification,
  sendPaymentReminderNotification,
  sendReviewReminderNotification,
  sendSellerDecisionNeededNotification,
  sendSecondChanceFailedSellerNotification,
} from './emailService';

// Deutscher Kommentar: Regel - 2. Bieter bekommt nur dann eine Verwarnung, wenn er ein ausdrueckliches Verkaeuferangebot angenommen und nicht bezahlt hat
const SECOND_WINNER_UNPAID_GETS_WARNING = true;

function briefOf(a: any): { title: string; image?: string } {
  const title = a?.title?.SLO || a?.title?.EN || (typeof a?.title === 'string' ? a.title : 'Dražba');
  const image = Array.isArray(a?.images) && a.images.length > 0 ? a.images[0] : undefined;
  return { title, image };
}

async function contactOf(uid: string): Promise<{ email?: string; name: string }> {
  try {
    const snap = await adminDb.collection('users').doc(uid).get();
    const d: any = isDocSnapshotExists(snap) ? (getDocSnapshotData(snap) || {}) : {};
    return { email: d.email, name: d.first_name || d.company_name || d.username || 'Uporabnik' };
  } catch {
    return { name: 'Uporabnik' };
  }
}

export interface FinalizeAuctionResult {
  finalized: boolean;
  post_auction_status?: string;
  status?: string;
  auctionId?: string;
}


// Deutscher Kommentar: Ein Strike pro Paket und Kaeufer - mehrere unbezahlte Artikel desselben Pakets zaehlen nur einmal
export async function applyUnpaidStrikeOncePerPackage(auctionId: string, winnerId: string, packageId?: string | null): Promise<void> {
  if (!winnerId) return;
  const userRef = adminDb.collection('users').doc(winnerId);
  const auctionRef = adminDb.collection('auctions').doc(auctionId);
  const pkgKey = packageId ? adminDb.collection('package_strikes').doc(`${packageId}_${winnerId}`.slice(0, 300)) : null;
  let reachedThree = false;
  await adminDb.runTransaction(async (transaction) => {
    const auctionSnap = await transaction.get(auctionRef);
    if (!auctionSnap.exists) return;
    if ((auctionSnap.data() || {}).unpaid_strike_applied === true) return;
    const pkgSnap = pkgKey ? await transaction.get(pkgKey) : null;
    const userSnap = await transaction.get(userRef);
    const alreadyForPackage = Boolean(pkgSnap && pkgSnap.exists);
    if (!alreadyForPackage) {
      const userData = userSnap.exists ? (userSnap.data() || {}) : {};
      const currentStrikes = Number(userData.unpaidStrikes ?? userData.unpaid_penalties ?? userData.unpaidPenalties ?? 0);
      const userUpdates: any = {
        unpaidStrikes: FieldValue.increment(1),
        unpaid_penalties: FieldValue.increment(1)
      };
      if (currentStrikes + 1 >= 3) {
        userUpdates.isBlocked = true;
        reachedThree = true;
      }
      transaction.update(userRef, userUpdates);
      if (pkgKey) transaction.set(pkgKey, { package_id: packageId, buyer_id: winnerId, auction_id: auctionId, created_at: new Date().toISOString() });
    }
    transaction.update(auctionRef, { unpaid_strike_applied: true });
  });
  if (reachedThree) {
    try { await markIdentityBlocked(winnerId); } catch (blockErr) { console.error('Fehler beim Blockieren der Identität:', blockErr); }
  }
  await syncPublicProfile(winnerId);
}

// Deutscher Kommentar: Zahlungsfrist einer Sammelzahlung abgelaufen - ein Strike, Artikel gehen einzeln zurueck an den Verkaeufer
async function expireBundlePayment(bundleId: string, data: any, nowIso: string): Promise<void> {
  const winnerId = data.winner_id || data.winnerId;
  const itemIds: string[] = Array.isArray(data.bundle_item_ids) ? data.bundle_item_ids : [];
  try {
    await applyUnpaidStrikeOncePerPackage(bundleId, winnerId, data.bundle_package_id || null);
  } catch (strikeErr: any) {
    console.error('[CRON] Bundle strike failed:', strikeErr?.message);
  }
  for (const itemId of itemIds) {
    try {
      await adminDb.collection('auctions').doc(itemId).update({
        post_auction_status: 'failed_1st',
        merged_into: FieldValue.delete(),
        unpaid_strike_applied: true,
        seller_decision_requested_at: nowIso,
        seller_decision_notified: true,
      });
    } catch (e: any) {
      console.error('[CRON] Bundle item reset failed:', itemId, e?.message);
    }
  }
  await adminDb.collection('auctions').doc(bundleId).update({ post_auction_status: 'bundle_expired', seller_decision_requested_at: nowIso });
  const sellerId = data.seller_id || data.sellerId;
  if (sellerId) {
    await createNotification({
      userId: sellerId,
      type: 'seller_decision',
      auctionId: itemIds[0] || bundleId,
      auctionTitle: data.title?.SLO || 'Paket',
      imageUrl: Array.isArray(data.images) ? (data.images[0]?.url || data.images[0]) : undefined,
      price: Number(data.current_price || 0),
      message: 'Zmagovalec paketa ni plačal. Predmete paketa lahko ponudite 2. ponudnikom ali jih objavite ponovno.',
      target: 'unsold'
    }).catch(() => null);
  }
}

/**
 * Idempotent and race-safe auction finalization function.
 */
export async function finalizeAuction(auctionId: string): Promise<FinalizeAuctionResult> {
  if (!auctionId) return { finalized: false };
  const auctionRef = adminDb.collection('auctions').doc(auctionId);
  const now = new Date();
  const nowIso = now.toISOString();

  let finalizedData: any = null;

  // Deutscher Kommentar: Ende des letzten Artikels im Paket vorab ermitteln (ausserhalb der Transaktion)
  let packageLastEndMs = 0;
  try {
    const pre = await auctionRef.get();
    const pkgId = pre.exists ? (pre.data() || {}).package_id : null;
    if (pkgId) {
      const sib = await adminDb.collection('auctions').where('package_id', '==', pkgId).get();
      sib.docs.forEach((d: any) => {
        const e = new Date((d.data() || {}).end_time || (d.data() || {}).endTime || 0).getTime();
        if (Number.isFinite(e) && e > packageLastEndMs) packageLastEndMs = e;
      });
    }
  } catch (preErr: any) {
    console.warn('[finalizeAuction] package end lookup failed:', preErr?.message);
  }

  try {
    await adminDb.runTransaction(async (transaction) => {
      const snap = await transaction.get(auctionRef);
      if (!snap.exists) return;
      const data = snap.data() || {};

      if (data.status !== 'active') {
        return;
      }

      const endTimeStr = data.end_time || data.endTime;
      if (!endTimeStr) return;

      const endTime = new Date(endTimeStr).getTime();
      if (endTime > now.getTime()) {
        return;
      }

      const hasBids = (data.bid_count > 0 || data.bidCount > 0) && (data.winner_id || data.winnerId);
      const title =
        data.title?.SLO ||
        data.title?.EN ||
        (typeof data.title === 'string' ? data.title : 'Predmet dražbe');
      const imageUrl =
        Array.isArray(data.images) && data.images.length > 0
          ? data.images[0]
          : undefined;
      const finalPrice = Number(data.current_price ?? data.currentBid ?? 0);
      const sellerId = data.seller_id || data.sellerId;

      if (hasBids) {
        const winnerId = data.winner_id || data.winnerId;
        // Deutscher Kommentar: Paket-Artikel teilen eine Zahlungsfrist - 48 Stunden ab Ende des letzten Artikels des Pakets
        const paymentDeadline = new Date(Math.max(now.getTime(), packageLastEndMs) + 48 * 60 * 60 * 1000).toISOString();

        transaction.update(auctionRef, {
          status: 'completed',
          post_auction_status: 'awaiting_payment_1st',
          payment_deadline: paymentDeadline,
          winner_notified: true,
          ended_at: nowIso,
          finalized_at: nowIso,
        });

        finalizedData = {
          finalized: true,
          post_auction_status: 'awaiting_payment_1st',
          status: 'completed',
          auctionId,
          title,
          imageUrl,
          finalPrice,
          winnerId,
          paymentDeadline,
          sellerId,
        };
      } else {
        transaction.update(auctionRef, {
          status: 'completed',
          post_auction_status: 'unsold',
          winner_notified: true,
          ended_at: nowIso,
          finalized_at: nowIso,
        });

        finalizedData = {
          finalized: true,
          post_auction_status: 'unsold',
          status: 'completed',
          auctionId,
          title,
          imageUrl,
          sellerId,
        };
      }
    });
  } catch (txErr: any) {
    console.error(`[finalizeAuction] Transaction error for auction ${auctionId}:`, txErr.message);
  }

  // Benachrichtigungen und E-Mails nach Auktionsende versenden
  if (finalizedData && finalizedData.finalized) {
    if (finalizedData.winnerId) {
      try {
        // Gewinner-Benachrichtigung im System erstellen
        await createNotification({ emailed: true,
          userId: finalizedData.winnerId,
          type: 'won',
          auctionId,
          auctionTitle: finalizedData.title,
          imageUrl: finalizedData.imageUrl,
          price: finalizedData.finalPrice,
        });

        // E-Mail an Gewinner nur senden, wenn dieser nicht online ist
        // Deutscher Kommentar: E-Mail immer senden, unabhaengig von der Aktivitaet des Gewinners
        {
          const winnerSnap = await adminDb.collection('users').doc(finalizedData.winnerId).get();
          if (isDocSnapshotExists(winnerSnap)) {
            const winnerData = getDocSnapshotData(winnerSnap) || {};
            if (winnerData.email) {
              const pd = finalizedData.paymentDeadline;
              await sendAuctionWonNotification({
                toEmail: winnerData.email,
                recipientName: winnerData.first_name || winnerData.name || 'Zmagovalec',
                auctionId,
                auctionTitle: finalizedData.title,
                auctionImageUrl: finalizedData.imageUrl,
                winningPrice: finalizedData.finalPrice,
                paymentDeadlineFormatted: pd ? '48 ur (do ' + new Date(pd).toLocaleDateString('sl-SI', { day: '2-digit', month: '2-digit' }) + ' ob ' + new Date(pd).toLocaleTimeString('sl-SI', { hour: '2-digit', minute: '2-digit' }) + ')' : '48 ur',
              });
            }
          }
        }
      } catch (winErr: any) {
        console.error(`[finalizeAuction] Error notifying winner ${finalizedData.winnerId}:`, winErr.message);
      }

      // Deutscher Kommentar: Hat der Gewinner mit dieser Auktion das Jahreslimit (10.000 EUR) ueberschritten, braucht er eine Identitaetspruefung
      await notifyAmlLimitIfExceeded({
        userId: finalizedData.winnerId,
        auctionId,
        auctionTitle: finalizedData.title,
        imageUrl: finalizedData.imageUrl,
        price: finalizedData.finalPrice,
      });

      // Benachrichtigungen für alle anderen Bieter (lost)
      try {
        const otherBidders = new Set<string>();
        const privSnap = await adminDb.collection('auctions_private').doc(auctionId).get();
        if (isDocSnapshotExists(privSnap)) {
          const privData = getDocSnapshotData(privSnap) || {};
          const bidderIds: string[] = privData.bidder_ids || [];
          for (const bId of bidderIds) {
            if (bId && bId !== finalizedData.winnerId && bId !== finalizedData.sellerId) {
              otherBidders.add(bId);
            }
          }
          const topBids = privData.top_bids || [];
          for (const item of topBids) {
            const bId = item.user_id || item.userId;
            if (bId && bId !== finalizedData.winnerId && bId !== finalizedData.sellerId) {
              otherBidders.add(bId);
            }
          }
        }

        for (const loserId of otherBidders) {
          try {
            await createNotification({
              userId: loserId,
              type: 'lost',
              auctionId,
              auctionTitle: finalizedData.title,
              imageUrl: finalizedData.imageUrl,
              price: finalizedData.finalPrice,
            });
          } catch (lostErr: any) {
            console.error(`[finalizeAuction] Error notifying loser ${loserId}:`, lostErr.message);
          }
        }
      } catch (loserErr: any) {
        console.error(`[finalizeAuction] Error processing losers:`, loserErr.message);
      }
    }
  }

  // Deutscher Kommentar: Verkaeufer auf der Seite informieren (nur In-App, keine E-Mail) - ohne Gebot beendet bzw. mit Gewinner beendet
  if (finalizedData && finalizedData.finalized && finalizedData.sellerId) {
    try {
      if (finalizedData.winnerId) {
        await createNotification({
          userId: finalizedData.sellerId,
          type: 'auction_sold',
          auctionId,
          auctionTitle: finalizedData.title,
          imageUrl: finalizedData.imageUrl,
          price: finalizedData.finalPrice,
          message: `Vaša dražba je zaključena s ponudbo €${Number(finalizedData.finalPrice || 0).toFixed(2).replace('.', ',')}. Kupec ima 48 ur časa za plačilo.`,
          target: 'sold'
        });
      } else {
        await createNotification({
          userId: finalizedData.sellerId,
          type: 'auction_unsold',
          auctionId,
          auctionTitle: finalizedData.title || '',
          imageUrl: finalizedData.imageUrl,
          price: 0,
          message: 'Vaša dražba se je zaključila brez ponudb. Med neprodanimi dražbami jo lahko ponovno objavite.',
          target: 'unsold'
        });
      }
    } catch (sellerNotifErr: any) {
      console.error(`[finalizeAuction] Error notifying seller ${finalizedData.sellerId}:`, sellerNotifErr.message);
    }
  }

  return finalizedData || { finalized: false };
}

export interface CronRunResult {
  success: boolean;
  timestamp: string;
  actions: {
    reminders30mSent: number;
    auctionsEnded: number;
    winnersNotified: number;
    unsoldUpdated: number;
    paymentRemindersSent: number;
    expired1stProcessed: number;
    reviewRemindersSent: number;
  };
  details: string[];
}

export async function processAuctionCrons(): Promise<CronRunResult> {
  const now = new Date();
  const nowIso = now.toISOString();
  const details: string[] = [];
  const result: CronRunResult = {
    success: true,
    timestamp: nowIso,
    actions: {
      reminders30mSent: 0,
      auctionsEnded: 0,
      winnersNotified: 0,
      unsoldUpdated: 0,
      paymentRemindersSent: 0,
      expired1stProcessed: 0,
      reviewRemindersSent: 0,
    },
    details,
  };

  try {
    // Deutscher Kommentar: Bezahlte Sammelzahlungen - Teilartikel als bezahlt nachziehen (falls die Zahlung von einer anderen Instanz verbucht wurde)
    try {
      const paidBundles = await adminDb.collection('auctions')
        .where('bundle_items_synced', '==', false)
        .where('payment_status', '==', 'paid')
        .limit(50)
        .get();
      for (const bDoc of paidBundles.docs) {
        const bd: any = bDoc.data() || {};
        const ids: string[] = Array.isArray(bd.bundle_item_ids) ? bd.bundle_item_ids : [];
        const wb = adminDb.batch();
        for (const itemId of ids) {
          wb.update(adminDb.collection('auctions').doc(itemId), {
            payment_status: 'paid',
            post_auction_status: 'paid',
            paid_at: bd.paid_at || nowIso,
            paid_via_bundle: bDoc.id,
            ...(bd.delivery_method ? { delivery_method: bd.delivery_method, selected_delivery: bd.delivery_method } : {}),
          });
        }
        wb.update(bDoc.ref, { bundle_items_synced: true, ...(bd.shipping_request?.status === 'open' ? { 'shipping_request.status': 'closed_paid', 'shipping_request.closed_at': nowIso } : {}) });
        await wb.commit();
        details.push(`Bundle ${bDoc.id}: ${ids.length} items marked paid`);
      }
    } catch (bundleSyncErr: any) {
      console.warn('[CRON] Bundle sync failed:', bundleSyncErr?.message);
    }

    // -------------------------------------------------------------
    // 1. NOTIFICATIONS: 30 MINUTES BEFORE ENDING (Bounded Query)
    // -------------------------------------------------------------
    const plus30Iso = new Date(now.getTime() + 30 * 60 * 1000).toISOString();
    let remindersSnap;
    try {
      remindersSnap = await adminDb.collection('auctions')
        .where('status', '==', 'active')
        .where('end_time', '>=', nowIso)
        .where('end_time', '<=', plus30Iso)
        .limit(100)
        .get();
    } catch (e: any) {
      console.warn('[CRON] Failed to fetch 30m reminder auctions:', e.message);
      remindersSnap = { empty: true, docs: [] } as any;
    }

    for (const auctionDoc of remindersSnap.docs) {
      const data = auctionDoc.data();
      if (data.reminder_30m_sent) continue;
      const endTimeStr = data.end_time || data.endTime;
      if (!endTimeStr) continue;

      const endTime = new Date(endTimeStr).getTime();
      const diffMs = endTime - now.getTime();

      if (diffMs > 0 && diffMs <= 30 * 60 * 1000) {
        const auctionId = auctionDoc.id;
        const title =
          data.title?.SLO ||
          data.title?.EN ||
          (typeof data.title === 'string' ? data.title : 'Predmet dražbe');
        const imageUrl =
          Array.isArray(data.images) && data.images.length > 0
            ? data.images[0]
            : undefined;
        const currentPrice = Number(data.current_price ?? data.currentBid ?? 0);

        const userIdsToNotify = new Set<string>();
        let privateData: any = {};
        try {
          const privSnap = await adminDb.collection('auctions_private').doc(auctionId).get();
          if (isDocSnapshotExists(privSnap)) {
            privateData = getDocSnapshotData(privSnap) || {};
          }
        } catch (privErr) {}

        const bidderIds: string[] = privateData.bidder_ids || [];
        for (const uId of bidderIds) {
          if (uId && uId !== data.seller_id && uId !== data.sellerId) {
            userIdsToNotify.add(uId);
          }
        }

        const topBids = privateData.top_bids || data.top_bids || [];
        for (const item of topBids) {
          const uId = item.user_id || item.userId;
          if (uId && uId !== data.seller_id && uId !== data.sellerId) {
            userIdsToNotify.add(uId);
          }
        }

        let sentCount = 0;
        for (const userId of userIdsToNotify) {
          try {
            // Benachrichtigung im System erstellen
            await createNotification({ emailed: true,
              userId,
              type: 'ending_soon',
              auctionId,
              auctionTitle: title,
              imageUrl,
              price: currentPrice
            });

            // Deutscher Kommentar: E-Mail immer senden, unabhaengig von der Aktivitaet des Nutzers
            {
              const userSnap = await adminDb.collection('users').doc(userId).get();
              if (isDocSnapshotExists(userSnap)) {
                const udata = getDocSnapshotData(userSnap) || {};
                if (udata.email) {
                  const minutesLeft = Math.max(1, Math.round(diffMs / 60000));
                  await sendEndingSoonNotification({
                    toEmail: udata.email,
                    recipientName: udata.first_name || udata.name || 'Uporabnik',
                    auctionId,
                    auctionTitle: title,
                    auctionImageUrl: imageUrl,
                    currentPrice,
                    endTimeFormatted: `${minutesLeft} min`,
                  });
                  sentCount++;
                }
              }
            }
          } catch (userErr: any) {}
        }

        try {
          await adminDb.collection('auctions').doc(auctionId).update({
            reminder_30m_sent: true,
            reminder_30m_sent_at: nowIso,
          });
        } catch (updErr: any) {}

        result.actions.reminders30mSent += sentCount;
        details.push(`30m reminder sent for auction ${auctionId} to ${sentCount} users`);
      }
    }

    // -------------------------------------------------------------
    // 2. AUCTION CONCLUSION & WINNER NOTIFICATION (Bounded Query)
    // -------------------------------------------------------------
    let endedAuctionsSnap;
    try {
      endedAuctionsSnap = await adminDb.collection('auctions')
        .where('status', '==', 'active')
        .where('end_time', '<=', nowIso)
        .limit(100)
        .get();
    } catch (e: any) {
      console.warn('[CRON] Failed to fetch ended auctions:', e.message);
      endedAuctionsSnap = { empty: true, docs: [] } as any;
    }

    for (const auctionDoc of endedAuctionsSnap.docs) {
      const auctionId = auctionDoc.id;
      const res = await finalizeAuction(auctionId);
      if (res.finalized) {
        if (res.post_auction_status === 'awaiting_payment_1st') {
          result.actions.auctionsEnded++;
          result.actions.winnersNotified++;
          details.push(`Auction ${auctionId} finalized; awaiting_payment_1st`);
        } else if (res.post_auction_status === 'unsold') {
          result.actions.unsoldUpdated++;
          details.push(`Auction ${auctionId} finalized; marked as unsold`);
        }
      }
    }

    // -------------------------------------------------------------
    // 3. PAYMENT REMINDER: 2 HOURS BEFORE 48h DEADLINE (Bounded Query)
    // -------------------------------------------------------------
    let awaitingPaymentSnap;
    const plus2HoursIso = new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString();
    try {
      awaitingPaymentSnap = await adminDb.collection('auctions')
        .where('post_auction_status', '==', 'awaiting_payment_1st')
        .where('payment_deadline', '<=', plus2HoursIso)
        .limit(100)
        .get();
    } catch (e: any) {
      console.warn('[CRON] Failed to fetch awaiting payment auctions:', e.message);
      awaitingPaymentSnap = { empty: true, docs: [] } as any;
    }

    for (const auctionDoc of awaitingPaymentSnap.docs) {
      const data = auctionDoc.data();
      if (data.payment_status === 'paid' || data.payment_reminder_sent) continue;
      // Deutscher Kommentar: Artikel in einer Sammelzahlung werden ueber das Sammel-Dokument erinnert
      if (data.merged_into) continue;

      const deadlineStr = data.payment_deadline;
      if (!deadlineStr) continue;

      const deadline = new Date(deadlineStr).getTime();
      const diffMs = deadline - now.getTime();

      if (diffMs > 0 && diffMs <= 2 * 60 * 60 * 1000) {
        const auctionId = auctionDoc.id;
        const winnerId = data.winner_id || data.winnerId;
        const title =
          data.title?.SLO ||
          data.title?.EN ||
          (typeof data.title === 'string' ? data.title : 'Predmet dražbe');
        const imageUrl =
          Array.isArray(data.images) && data.images.length > 0
            ? data.images[0]
            : undefined;
        const amount = Number(data.current_price ?? data.currentBid ?? 0);

        if (winnerId) {
          try {
            const winnerSnap = await adminDb.collection('users').doc(winnerId).get();
            if (isDocSnapshotExists(winnerSnap)) {
              const winnerData = getDocSnapshotData(winnerSnap) || {};
              if (winnerData.email) {
                const hoursLeft = Math.max(1, Math.round(diffMs / (60 * 60 * 1000)));
                await sendPaymentReminderNotification({
                  toEmail: winnerData.email,
                  recipientName: winnerData.first_name || winnerData.name || 'Kupec',
                  auctionId,
                  auctionTitle: title,
                  auctionImageUrl: imageUrl,
                  amount,
                  paymentDeadlineFormatted: `manj kot ${hoursLeft} ${hoursLeft === 1 ? 'ura' : 'uri'}`,
                });
                result.actions.paymentRemindersSent++;
                details.push(`Payment reminder (2h) sent to ${winnerData.email} for auction ${auctionId}`);
              }
            }
          } catch (payErr: any) {}
        }

        await adminDb.collection('auctions').doc(auctionId).update({
          payment_reminder_sent: true,
          payment_reminder_sent_at: nowIso,
        });
      }
    }

    // -------------------------------------------------------------
    // 3.5. EXPIRED BANK TRANSFER DEADLINE (Bounded Query)
    // -------------------------------------------------------------
    let expiredBankTransfersSnap;
    try {
      expiredBankTransfersSnap = await adminDb.collection('auctions')
        .where('bank_transfer_pending', '==', true)
        .limit(100)
        .get();
    } catch (e: any) {
      console.error('[CRON] Failed to fetch expired bank transfer auctions:', e.message);
      expiredBankTransfersSnap = { empty: true, docs: [] } as any;
    }

    const getStripeInstance = (): Stripe => {
      const key = process.env.STRIPE_SECRET_KEY;
      if (!key) {
        throw new Error('STRIPE_SECRET_KEY environment variable is required');
      }
      return new Stripe(key);
    };

    for (const auctionDoc of expiredBankTransfersSnap.docs) {
      const auctionData = auctionDoc.data() || {};
      const deadline = auctionData.bank_transfer_deadline_at ? new Date(auctionData.bank_transfer_deadline_at).getTime() : 0;
      if (deadline > now.getTime()) continue;

      const auctionId = auctionDoc.id;
      console.log(`[CRON] Processing expired bank transfer for auction ${auctionId}`);

      // Deutscher Kommentar: Nutze die geteilte Logik zur Stornierung
      try {
        await cancelAuctionBankTransfer(auctionId, auctionData, 'failed');
        console.log(`[CRON] Applied shared bank transfer cancel logic for auction ${auctionId}`);
      } catch (canErr: any) {
        console.error(`[CRON] Error applying bank transfer cancel: ${canErr.message}`);
      }
    }

    // -------------------------------------------------------------
    // 4. EXPIRED PAYMENT DEADLINE (48h REACHED) -> UNPAID STRIKE (Bounded Query)
    // -------------------------------------------------------------
    let expiredPaymentSnap;
    try {
      expiredPaymentSnap = await adminDb.collection('auctions')
        .where('post_auction_status', '==', 'awaiting_payment_1st')
        .limit(100)
        .get();
    } catch (e: any) {
      console.error('[CRON] Failed to fetch expired payment auctions:', e.message);
      expiredPaymentSnap = { empty: true, docs: [] } as any;
    }

    for (const auctionDoc of expiredPaymentSnap.docs) {
      const data = auctionDoc.data();
      if (data.payment_status === 'paid') continue;
      // Deutscher Kommentar: Artikel einer Sammelzahlung steuert das Sammel-Dokument
      if (data.merged_into) continue;
      
      const deadline = data.payment_deadline ? new Date(data.payment_deadline).getTime() : 0;
      if (deadline > now.getTime()) continue;

      if (data.bank_transfer_pending === true) {
        const btDeadline = data.bank_transfer_deadline_at ? new Date(data.bank_transfer_deadline_at).getTime() : 0;
        if (btDeadline > now.getTime()) {
          console.log(`[CRON] Skipping expired payment deadline for auction ${auctionDoc.id} because bank transfer is pending and deadline ${data.bank_transfer_deadline_at} is in the future.`);
          continue;
        }
      }

      if (deadline <= now.getTime() && data.is_bundle === true) {
        await expireBundlePayment(auctionDoc.id, data, now.toISOString());
        details.push(`Bundle ${auctionDoc.id} payment expired; items returned to seller`);
        result.actions.expired1stProcessed++;
        continue;
      }

      if (deadline <= now.getTime()) {
        const auctionId = auctionDoc.id;
        const winnerId = data.winner_id || data.winnerId;

        if (winnerId) {
          try {
            await applyUnpaidStrikeOncePerPackage(auctionId, winnerId, data.package_id || null);
          } catch (strikeErr: any) {}
        }

        // Deutscher Kommentar: Kein automatisches Angebot an den 2. Bieter - der Verkaeufer entscheidet
        const sellerId = data.seller_id || data.sellerId;
        await adminDb.collection('auctions').doc(auctionId).update({
          post_auction_status: 'failed_1st',
          seller_decision_requested_at: now.toISOString(),
        });
        details.push(`Auction ${auctionId} 1st payment expired; awaiting seller decision`);

        if (sellerId && data.seller_decision_notified !== true) {
          try {
            const brief = briefOf(data);
            const price = Number(data.current_price || data.currentBid || 0);
            await createNotification({ emailed: true,
              userId: sellerId,
              type: 'seller_decision',
              auctionId,
              auctionTitle: brief.title,
              imageUrl: brief.image,
              price,
              message: 'Zmagovalec ni plačal. Odločite se: ponudite dražbo 2. ponudniku ali jo objavite ponovno.',
              target: 'unsold'
            });
            const c = await contactOf(sellerId);
            if (c.email) {
              await sendSellerDecisionNeededNotification({
                toEmail: c.email, recipientName: c.name, auctionId,
                auctionTitle: brief.title, auctionImageUrl: brief.image, price
              });
            }
            await adminDb.collection('auctions').doc(auctionId).update({ seller_decision_notified: true });
          } catch (nErr: any) {
            console.error('[CRON] Seller decision notification failed:', nErr?.message);
          }
        }

        result.actions.expired1stProcessed++;
      }
    }

    // -------------------------------------------------------------
    // 4b. SELLER OFFER TO 2ND BIDDER EXPIRED WITHOUT RESPONSE -> UNSOLD (no strike)
    // 4c. 2ND BIDDER ACCEPTED BUT DID NOT PAY IN 48h -> strike -> UNSOLD
    // -------------------------------------------------------------
    for (const status of ['offered_2nd', 'awaiting_payment_2nd']) {
      let snap2: any;
      try {
        snap2 = await adminDb.collection('auctions').where('post_auction_status', '==', status).limit(100).get();
      } catch (e: any) {
        console.error(`[CRON] Failed to fetch ${status} auctions:`, e.message);
        continue;
      }
      for (const d of snap2.docs) {
        const data = d.data();
        if (data.payment_status === 'paid') continue;
        const dl = status === 'offered_2nd' ? data.second_chance_deadline : data.payment_deadline;
        const dlMs = dl ? new Date(dl).getTime() : 0;
        if (!dlMs || dlMs > now.getTime()) continue;
        if (status === 'awaiting_payment_2nd' && data.bank_transfer_pending === true) {
          const bt = data.bank_transfer_deadline_at ? new Date(data.bank_transfer_deadline_at).getTime() : 0;
          if (bt > now.getTime()) continue;
        }

        const auctionId = d.id;
        const auctionRef = adminDb.collection('auctions').doc(auctionId);
        const sellerId = data.seller_id || data.sellerId;
        const secondId = data.second_winner_id || data.second_highest_bidder_id;
        const brief = briefOf(data);
        const price = Number(data.current_price || data.currentBid || 0);

        try {
          let struck = false;
          let blocked = false;
          if (status === 'awaiting_payment_2nd' && SECOND_WINNER_UNPAID_GETS_WARNING && secondId) {
            const userRef = adminDb.collection('users').doc(secondId);
            await adminDb.runTransaction(async (tx) => {
              const aSnap = await tx.get(auctionRef);
              const aData: any = aSnap.exists ? (aSnap.data() || {}) : {};
              if (aData.second_unpaid_strike_applied === true) return;
              const uSnap = await tx.get(userRef);
              const uData: any = uSnap.exists ? (uSnap.data() || {}) : {};
              const cur = Number(uData.unpaidStrikes ?? uData.unpaid_penalties ?? uData.unpaidPenalties ?? 0);
              const upd: any = { unpaidStrikes: FieldValue.increment(1), unpaid_penalties: FieldValue.increment(1) };
              if (cur + 1 >= 3) { upd.isBlocked = true; blocked = true; }
              tx.update(userRef, upd);
              tx.update(auctionRef, { second_unpaid_strike_applied: true });
              struck = true;
            });
            if (blocked) { try { await markIdentityBlocked(secondId); } catch {} }
            await syncPublicProfile(secondId);
          }

          await auctionRef.update({
            post_auction_status: 'failed_2nd',
            seller_decision_requested_at: now.toISOString(),
          });

          if (sellerId) {
            await createNotification({ emailed: true,
              userId: sellerId, type: 'second_chance_failed', auctionId,
              auctionTitle: brief.title, imageUrl: brief.image, price,
              message: status === 'offered_2nd'
                ? 'Drugi ponudnik se ni odzval na vašo ponudbo. Dražba je med neprodanimi.'
                : 'Drugi ponudnik ni plačal v roku. Dražba je med neprodanimi – objavite jo lahko ponovno.',
              target: 'unsold'
            });
            const c = await contactOf(sellerId);
            if (c.email) {
              await sendSecondChanceFailedSellerNotification({
                toEmail: c.email, recipientName: c.name, auctionId,
                auctionTitle: brief.title, auctionImageUrl: brief.image, price
              });
            }
          }
          if (secondId) {
            await createNotification({ emailed: true,
              userId: secondId, type: 'second_chance_failed', auctionId,
              auctionTitle: brief.title, imageUrl: brief.image, price,
              message: struck ? 'Rok za plačilo je potekel. Prejeli ste opomin.' : 'Rok za odziv na ponudbo je potekel.',
              target: 'winnings'
            });
          }
          details.push(`Auction ${auctionId} ${status} expired -> failed_2nd${struck ? ' (strike)' : ''}`);
        } catch (e: any) {
          console.error(`[CRON] ${status} expiry failed for ${auctionId}:`, e?.message);
        }
      }
    }

    // -------------------------------------------------------------
    // 5. CLEANUP OLD COMPLETED AUCTIONS (> 30 DAYS) (Bounded Query)
    // -------------------------------------------------------------
    const thirtyDaysAgoIso = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
    let completedAuctionsSnap;
    try {
      completedAuctionsSnap = await adminDb.collection('auctions')
        .where('status', '==', 'completed')
        .where('end_time', '<=', thirtyDaysAgoIso)
        .limit(100)
        .get();
    } catch (e: any) {
      completedAuctionsSnap = { empty: true, docs: [] } as any;
    }

    for (const auctionDoc of completedAuctionsSnap.docs) {
      const data = auctionDoc.data();
      if (
        data.post_auction_status === 'unsold' ||
        data.post_auction_status === 'failed_1st' ||
        data.post_auction_status === 'failed_2nd' ||
        data.post_auction_status === 'rejected_2nd'
      ) {
        const auctionId = auctionDoc.id;
        try {
          await adminDb.collection('auctions').doc(auctionId).delete();
          details.push(`Auction ${auctionId} permanently deleted from DB (expired > 30 days)`);
        } catch (delErr: any) {}
      }
    }

    // -------------------------------------------------------------
    // 6. REVIEW REMINDERS (Bounded Query)
    // -------------------------------------------------------------
    try {
      const receivedAuctionsSnap = await adminDb.collection('auctions')
        .where('buyer_received', '==', true)
        .limit(100)
        .get();

      const twentyFourHoursMs = 24 * 60 * 60 * 1000;

      for (const aDoc of receivedAuctionsSnap.docs) {
        const aData = aDoc.data();
        if (aData.review_submitted || aData.review_reminder_sent) continue;

        const receivedAtStr = aData.received_at || aData.receipt_confirmed_at || aData.paid_at;
        if (!receivedAtStr) continue;

        const receivedTime = new Date(receivedAtStr).getTime();
        if (now.getTime() - receivedTime >= twentyFourHoursMs) {
          const buyerId = aData.winner_id || aData.winnerId;
          if (buyerId) {
            try {
              const buyerSnap = await adminDb.collection('users').doc(buyerId).get();
              if (isDocSnapshotExists(buyerSnap)) {
                const bData = getDocSnapshotData(buyerSnap) || {};
                if (bData.email) {
                  const aTitle = aData.title?.SLO || aData.title?.EN || (typeof aData.title === 'string' ? aData.title : 'Predmet dražbe');
                  const aImage = Array.isArray(aData.images) && aData.images.length > 0 ? aData.images[0] : undefined;

                  await sendReviewReminderNotification({
                    toEmail: bData.email,
                    recipientName: bData.first_name || bData.name || 'Spoštovani kupec',
                    auctionId: aDoc.id,
                    auctionTitle: aTitle,
                    auctionImageUrl: aImage,
                  });

                  await aDoc.ref.update({
                    review_reminder_sent: true,
                    review_reminder_sent_at: nowIso,
                  });

                  result.actions.reviewRemindersSent++;
                  details.push(`Review reminder sent for auction ${aDoc.id} to buyer ${bData.email}`);
                }
              }
            } catch (remErr: any) {}
          }
        }
      }
    } catch (revCronErr: any) {}

    // -------------------------------------------------------------
    // 7. SUBSCRIPTIONS: EXPIRED CANCELLED SUBSCRIPTIONS (Bounded Query)
    // -------------------------------------------------------------
    try {
      const cancelledUsersSnap = await adminDb.collection('users')
        .where('subscription_canceled', '==', true)
        .limit(100)
        .get();

      for (const uDoc of cancelledUsersSnap.docs) {
        const uData = uDoc.data();
        if (uData.subscription_valid_until) {
          const validUntil = new Date(uData.subscription_valid_until).getTime();
          if (now.getTime() >= validUntil) {
            await uDoc.ref.set({
              subscription: 'FREE',
              subscription_tier: 'FREE',
              subscription_active: false,
              subscription_canceled: false,
            }, { merge: true });
            details.push(`User ${uDoc.id} subscription expired after cancellation, reverted to FREE`);
          }
        }
      }
    } catch (subErr: any) {}

    return result;
  } catch (error: any) {
    console.error('[CRON ERROR] processAuctionCrons failed:', error);
    result.success = false;
    details.push(`Fatal error: ${error.message}`);
    return result;
  }
}
