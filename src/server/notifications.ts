import { adminDb } from '../lib/firebase-admin';
import { getResend, getEmailFrom, getBaseAppUrl, normalizeAuctionImage } from './emailService';

export interface CreateNotificationParams {
  userId: string;
  type: 'outbid' | 'ending_soon' | 'won' | 'lost' | 'review_received' | 'seller_decision' | 'second_chance_offer' | 'second_chance_failed' | 'second_chance_accepted' | 'shipping_dispute' | 'shipping_required' | 'shipping_reminder' | 'item_shipped' | 'aml_verification' | 'auction_unsold' | 'auction_sold' | 'receipt_confirmed' | 'dispute_update' | 'support_message' | 'admin_alert' | 'shipping_request' | 'shipping_response' | 'item_damaged';
  auctionId: string;
  auctionTitle: string;
  imageUrl?: string;
  price: number;
  // Deutscher Kommentar: Optionaler freier Text und Zielansicht fuer die Navigation beim Klick
  message?: string;
  target?: 'unsold' | 'winnings' | 'reviews' | 'sold' | 'verification' | 'messages' | 'admin';
  // Deutscher Kommentar: true, wenn fuer dieses Ereignis bereits eine eigene (spezielle) E-Mail verschickt wird - dann keine zusaetzliche Standard-E-Mail
  emailed?: boolean;
}

const TYPE_TITLES: Record<string, string> = {
  outbid: 'Vaša ponudba je bila presežena',
  ending_soon: 'Dražba se kmalu izteče',
  won: 'Zmagali ste na dražbi',
  lost: 'Dražba je zaključena',
  review_received: 'Prejeli ste novo oceno',
  seller_decision: 'Dražba čaka na vašo odločitev',
  second_chance_offer: 'Prodajalec vam ponuja predmet',
  second_chance_failed: 'Druga priložnost ni uspela',
  second_chance_accepted: 'Drugi ponudnik je sprejel ponudbo',
  shipping_dispute: 'Spor glede pošiljke',
  shipping_required: 'Predmet je plačan – odpremite ga',
  shipping_reminder: 'Opomnik za odpremo',
  item_shipped: 'Vaš predmet je bil poslan',
  aml_verification: 'Potrebna je verifikacija',
  auction_unsold: 'Dražba je zaključena brez ponudb',
  auction_sold: 'Vaš predmet je prodan',
  receipt_confirmed: 'Prejem je potrjen',
  dispute_update: 'Posodobitev spora',
  support_message: 'Novo sporočilo',
  admin_alert: 'Obvestilo za administratorja',
  shipping_request: 'Kupec prosi za znižanje poštnine',
  shipping_response: 'Odločitev prodajalca o poštnini',
  item_damaged: 'Prijava poškodovanega ali neustreznega predmeta'
};

function notificationLink(params: CreateNotificationParams): string {
  const base = getBaseAppUrl();
  const id = encodeURIComponent(params.auctionId || '');
  switch (params.target) {
    case 'unsold': return `${base}/neprodano`;
    case 'winnings': return `${base}/moje-zmage${id ? `?status=${id}` : ''}`;
    case 'sold': return `${base}/prodano${id ? `?status=${id}` : ''}`;
    case 'reviews': return `${base}/nastavitve`;
    case 'verification': return `${base}/nastavitve`;
    case 'messages': return `${base}/sporocila${id ? `?id=${id}` : ''}`;
    case 'admin': return `${base}/admin/racunovodstvo`;
    default: return id ? `${base}/?drazba=${id}` : base;
  }
}

function escapeHtml(t: string): string {
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Deutscher Kommentar: Standard-E-Mail zu jeder Plattform-Benachrichtigung (unabhaengig davon, ob der Nutzer gerade online ist)
export async function sendNotificationEmail(params: CreateNotificationParams): Promise<void> {
  try {
    const resend = getResend();
    if (!resend || !params.userId) return;
    const snap = await adminDb.collection('users').doc(params.userId).get();
    const email = snap.exists ? (snap.data() as any)?.email : null;
    if (!email) return;
    const title = TYPE_TITLES[params.type] || 'Obvestilo';
    const name = params.auctionTitle ? `: ${params.auctionTitle}` : '';
    const img = normalizeAuctionImage(params.imageUrl);
    const link = notificationLink(params);
    const body = params.message || title;
    const price = params.price > 0 ? `<p style="font-size:16px;font-weight:700;margin:0 0 16px 0;">Znesek: ${params.price.toFixed(2).replace('.', ',')} €</p>` : '';
    const html = `<div style="font-family:Arial,sans-serif;color:#0A1128;">
      <h2 style="margin:0 0 12px 0;">${escapeHtml(title)}</h2>
      ${img ? `<img src="${escapeHtml(img)}" alt="" style="max-width:100%;width:320px;border-radius:12px;margin:0 0 12px 0;" />` : ''}
      ${params.auctionTitle ? `<p style="font-weight:700;margin:0 0 8px 0;">${escapeHtml(params.auctionTitle)}</p>` : ''}
      <p style="margin:0 0 12px 0;">${escapeHtml(body)}</p>
      ${price}
      <p style="margin:16px 0;"><a href="${escapeHtml(link)}" style="background:#FEBA4F;color:#0A1128;padding:12px 22px;border-radius:10px;font-weight:700;text-decoration:none;display:inline-block;">Odpri na dražbenik.si</a></p>
    </div>`;
    await resend.emails.send({ from: getEmailFrom(), to: email, subject: `${title}${name} - dražbenik.si`, html });
  } catch (err: any) {
    console.error('[sendNotificationEmail] Error:', err?.message || err);
  }
}

// Erstellt eine neue Benachrichtigung in der Firestore-Sammlung
export async function createNotification(params: CreateNotificationParams): Promise<string | null> {
  if (!params.userId) return null;
  try {
    const docRef = await adminDb.collection('notifications').add({
      user_id: params.userId,
      type: params.type,
      auction_id: params.auctionId,
      auction_title: params.auctionTitle || '',
      image_url: params.imageUrl || '',
      price: params.price || 0,
      message: params.message || '',
      target: params.target || '',
      read: false,
      created_at: new Date().toISOString()
    });
    // Deutscher Kommentar: Jede Plattform-Benachrichtigung geht zusaetzlich per E-Mail an den Nutzer (ausser es existiert bereits eine spezielle E-Mail)
    if (!params.emailed) await sendNotificationEmail(params);
    return docRef.id;
  } catch (err: any) {
    console.error('[createNotification] Error creating notification:', err?.message || err);
    return null;
  }
}

// Prüft, ob ein Benutzer in den letzten 90 Sekunden aktiv war
export async function isUserOnline(userId: string): Promise<boolean> {
  if (!userId) return false;
  try {
    const userDoc = await adminDb.collection('users').doc(userId).get();
    if (!userDoc.exists) return false;
    const userData = userDoc.data();
    const lastSeen = userData?.last_seen_at;
    if (!lastSeen) return false;

    const lastSeenTime = typeof lastSeen === 'number'
      ? lastSeen
      : new Date(lastSeen).getTime();

    if (isNaN(lastSeenTime)) return false;
    return (Date.now() - lastSeenTime) < 90000; // 90 Sekunden
  } catch (err: any) {
    console.error('[isUserOnline] Error checking presence:', err?.message || err);
    return false;
  }
}
