import React from 'react';
import { Resend } from './localizedResend';
import { render } from '@react-email/render';
import { AuctionEmailTemplate, AuctionEmailProps, EmailType } from '../emails/AuctionEmailTemplate';
import { adminDb } from '../lib/firebase-admin';

let resendClient: Resend | null = null;

export function getResend(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn('[EMAIL] RESEND_API_KEY environment variable is not configured. Email will be logged to console.');
    return null;
  }
  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }
  return resendClient;
}

export function getBaseAppUrl(): string {
  const configured = process.env.APP_URL || process.env.VITE_APP_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (configured && !configured.includes('drazbenik.si')) {
    return configured;
  }
  return 'https://drazbe.eu';
}

export function getEmailFrom(): string {
  return process.env.EMAIL_FROM || 'dražbenik.si <obvestila@drazbenik.si>';
}

// Deutscher Kommentar: Bildangabe (URL, Speicherpfad oder Objekt mit url) in eine oeffentlich ladbare URL umwandeln
export function normalizeAuctionImage(raw: any): string | undefined {
  const v = raw && typeof raw === 'object' ? (raw.url || raw.src || raw.path) : raw;
  if (typeof v !== 'string' || !v.trim()) return undefined;
  const t = v.trim();
  if (/^https?:\/\//i.test(t)) return t;
  if (/^(blob:|data:)/i.test(t)) return undefined;
  return `https://storage.googleapis.com/auction-images/${t.replace(/^\/+/, '')}`;
}

// Deutscher Kommentar: Erstes Foto der Auktion fuer die E-Mail bestimmen - uebergebenes Bild, sonst aus dem Auktionsdokument (ID steckt im Link ?drazba=...)
async function resolveAuctionImage(props: AuctionEmailProps): Promise<string | undefined> {
  const given = normalizeAuctionImage(props.auctionImageUrl);
  if (given) return given;
  const m = /[?&]drazba=([^&#]+)/.exec(`${props.auctionUrl || ''} ${props.paymentUrl || ''}`);
  if (!m) return undefined;
  try {
    const snap: any = await adminDb.collection('auctions').doc(decodeURIComponent(m[1])).get();
    const data: any = typeof snap?.data === 'function' ? snap.data() : null;
    const first = Array.isArray(data?.images) ? data.images[0] : undefined;
    return normalizeAuctionImage(first);
  } catch (e: any) {
    console.warn('[EMAIL] Auktionsbild konnte nicht geladen werden:', e?.message);
    return undefined;
  }
}

/**
 * Send an auction email using React Email template and Resend
 */
export async function sendAuctionEmail(
  to: string,
  subject: string,
  templateProps: AuctionEmailProps
): Promise<{ success: boolean; id?: string; error?: string }> {
  if (!to || !to.includes('@')) {
    console.warn(`[EMAIL] Invalid recipient email: ${to}`);
    return { success: false, error: 'Invalid recipient email' };
  }

  try {
    const auctionImageUrl = await resolveAuctionImage(templateProps);
    const html = await render(React.createElement(AuctionEmailTemplate, { ...templateProps, auctionImageUrl }));
    const resend = getResend();
    const from = getEmailFrom();

    if (!resend) {
      console.log(`[EMAIL SIMULATION] To: ${to} | Subject: "${subject}" | Type: ${templateProps.type}`);
      return { success: true, id: 'simulated_' + Date.now() };
    }

    const { data, error } = await resend.emails.send({
      from,
      to,
      subject,
      html,
    });

    if (error) {
      console.error(`[EMAIL ERROR] Failed to send email to ${to}:`, error);
      return { success: false, error: error.message };
    }

    console.log(`[EMAIL SENT] Successfully sent ${templateProps.type} email to ${to}, ID: ${data?.id}`);
    return { success: true, id: data?.id };
  } catch (err: any) {
    console.error(`[EMAIL EXCEPTION] Error sending email to ${to}:`, err);
    return { success: false, error: err.message };
  }
}

/**
 * Triggered when a bidder is outbid by another user
 */
export async function sendOutbidNotification(params: {
  toEmail: string;
  recipientName?: string;
  auctionId: string;
  auctionTitle: string;
  auctionImageUrl?: string;
  newPrice: number;
}): Promise<{ success: boolean; error?: string }> {
  const baseUrl = getBaseAppUrl();
  const auctionUrl = `${baseUrl}/?drazba=${params.auctionId}`;

  const subject = `⚠️ Presežena ponudba: ${params.auctionTitle} - dražbenik.si`;

  return sendAuctionEmail(params.toEmail, subject, {
    type: 'outbid',
    recipientName: params.recipientName || 'Spoštovani uporabnik',
    auctionTitle: params.auctionTitle,
    auctionImageUrl: params.auctionImageUrl,
    currentPrice: params.newPrice,
    auctionUrl,
    settingsUrl: `${baseUrl}/?tab=settings`,
  });
}

/**
 * Triggered 30 minutes before auction ends
 */
export async function sendEndingSoonNotification(params: {
  toEmail: string;
  recipientName?: string;
  auctionId: string;
  auctionTitle: string;
  auctionImageUrl?: string;
  currentPrice: number;
  endTimeFormatted?: string;
}): Promise<{ success: boolean; error?: string }> {
  const baseUrl = getBaseAppUrl();
  const auctionUrl = `${baseUrl}/?drazba=${params.auctionId}`;

  const subject = `⏳ Kmalu se izteče: ${params.auctionTitle} - dražbenik.si`;

  return sendAuctionEmail(params.toEmail, subject, {
    type: 'ending_soon',
    recipientName: params.recipientName || 'Spoštovani uporabnik',
    auctionTitle: params.auctionTitle,
    auctionImageUrl: params.auctionImageUrl,
    currentPrice: params.currentPrice,
    endTime: params.endTimeFormatted || 'manj kot 30 minut',
    auctionUrl,
    settingsUrl: `${baseUrl}/?tab=settings`,
  });
}

/**
 * Triggered when auction concludes and user is the winner
 */
export async function sendAuctionWonNotification(params: {
  toEmail: string;
  recipientName?: string;
  auctionId: string;
  auctionTitle: string;
  auctionImageUrl?: string;
  winningPrice: number;
  paymentDeadlineFormatted?: string;
}): Promise<{ success: boolean; error?: string }> {
  const baseUrl = getBaseAppUrl();
  const auctionUrl = `${baseUrl}/?drazba=${params.auctionId}`;
  const paymentUrl = `${baseUrl}/?tab=winnings&pay=${params.auctionId}`;

  const subject = `🏆 Čestitamo! Zmagali ste na dražbi: ${params.auctionTitle} - dražbenik.si`;

  return sendAuctionEmail(params.toEmail, subject, {
    type: 'won',
    recipientName: params.recipientName || 'Zmagovalec',
    auctionTitle: params.auctionTitle,
    auctionImageUrl: params.auctionImageUrl,
    currentPrice: params.winningPrice,
    paymentDeadline: params.paymentDeadlineFormatted || '48 ur',
    auctionUrl,
    paymentUrl,
    settingsUrl: `${baseUrl}/?tab=settings`,
  });
}

/**
 * Triggered when a won auction pushes the buyer over the annual 10,000 EUR limit without identity verification
 */
export async function sendAmlVerificationRequiredNotification(params: {
  toEmail: string;
  recipientName?: string;
  auctionId: string;
  auctionTitle: string;
  auctionImageUrl?: string;
  amountEur: number;
  totalEur?: number;
}): Promise<{ success: boolean; error?: string }> {
  const baseUrl = getBaseAppUrl();
  const auctionUrl = `${baseUrl}/?drazba=${params.auctionId}`;
  // Deutscher Kommentar: Link fuehrt in die Einstellungen (Osebni podatki), dort liegt der Verifizierungs-Button
  const verifyUrl = `${baseUrl}/nastavitve?zavihek=osebno`;

  const subject = `Potrebna je verifikacija identitete: ${params.auctionTitle} - dražbenik.si`;

  return sendAuctionEmail(params.toEmail, subject, {
    type: 'aml_verification_required',
    recipientName: params.recipientName || 'Spoštovani kupec',
    auctionTitle: params.auctionTitle,
    auctionImageUrl: params.auctionImageUrl,
    currentPrice: params.amountEur,
    auctionUrl,
    paymentUrl: verifyUrl,
    settingsUrl: `${baseUrl}/?tab=settings`,
  });
}

/**
 * Triggered 2 hours before 48h payment deadline expires
 */
export async function sendPaymentReminderNotification(params: {
  toEmail: string;
  recipientName?: string;
  auctionId: string;
  auctionTitle: string;
  auctionImageUrl?: string;
  amount: number;
  paymentDeadlineFormatted?: string;
}): Promise<{ success: boolean; error?: string }> {
  const baseUrl = getBaseAppUrl();
  const auctionUrl = `${baseUrl}/?drazba=${params.auctionId}`;
  const paymentUrl = `${baseUrl}/?tab=winnings&pay=${params.auctionId}`;

  const subject = `⏰ Zadnji opomnik za plačilo: ${params.auctionTitle} - dražbenik.si`;

  return sendAuctionEmail(params.toEmail, subject, {
    type: 'payment_reminder',
    recipientName: params.recipientName || 'Spoštovani kupec',
    auctionTitle: params.auctionTitle,
    auctionImageUrl: params.auctionImageUrl,
    currentPrice: params.amount,
    paymentDeadline: params.paymentDeadlineFormatted || 'manj kot 2 uri',
    auctionUrl,
    paymentUrl,
    settingsUrl: `${baseUrl}/?tab=settings`,
  });
}

/**
 * Triggered 24 hours after buyer receipt confirmation if review is not yet submitted
 */
export async function sendReviewReminderNotification(params: {
  toEmail: string;
  recipientName?: string;
  auctionId: string;
  auctionTitle: string;
  auctionImageUrl?: string;
}): Promise<{ success: boolean; error?: string }> {
  const baseUrl = getBaseAppUrl();
  const auctionUrl = `${baseUrl}/?drazba=${params.auctionId}`;
  const reviewUrl = `${baseUrl}/?tab=winnings`;

  const subject = `⭐ Kako ste zadovoljni z nakupom: ${params.auctionTitle}? - dražbenik.si`;

  return sendAuctionEmail(params.toEmail, subject, {
    type: 'review_reminder',
    recipientName: params.recipientName || 'Spoštovani kupec',
    auctionTitle: params.auctionTitle,
    auctionImageUrl: params.auctionImageUrl,
    currentPrice: 0,
    auctionUrl,
    paymentUrl: reviewUrl,
    settingsUrl: `${baseUrl}/?tab=settings`,
  });
}

/**
 * Triggered when order is cancelled due to shipping deadline expiry
 */
export async function sendShippingCancelledNotifications(params: {
  buyerEmail: string;
  sellerEmail: string;
  buyerName?: string;
  sellerName?: string;
  auctionId: string;
  auctionTitle: string;
  auctionImageUrl?: string;
  totalAmount: number;
}): Promise<{ buyerSuccess: boolean; sellerSuccess: boolean }> {
  const baseUrl = getBaseAppUrl();
  const auctionUrl = `${baseUrl}/?drazba=${params.auctionId}`;

  const buyerRes = await sendAuctionEmail(params.buyerEmail, `Naročilo preklicano: ${params.auctionTitle}`, {
    type: 'shipping_cancelled_buyer',
    recipientName: params.buyerName || 'Kupec',
    auctionTitle: params.auctionTitle,
    auctionImageUrl: params.auctionImageUrl,
    currentPrice: params.totalAmount,
    auctionUrl,
    settingsUrl: `${baseUrl}/?tab=settings`,
  });

  const sellerRes = await sendAuctionEmail(params.sellerEmail, `Prodaja preklicana: ${params.auctionTitle}`, {
    type: 'shipping_cancelled_seller',
    recipientName: params.sellerName || 'Prodajalec',
    auctionTitle: params.auctionTitle,
    auctionImageUrl: params.auctionImageUrl,
    currentPrice: params.totalAmount,
    auctionUrl,
    settingsUrl: `${baseUrl}/?tab=settings`,
  });

  return {
    buyerSuccess: buyerRes.success,
    sellerSuccess: sellerRes.success,
  };
}



/**
 * Prodajalec je prejel novo oceno
 */
export async function sendReviewReceivedNotification(params: {
  toEmail: string;
  recipientName?: string;
  auctionId: string;
  auctionTitle: string;
  auctionImageUrl?: string;
  rating: number;
  sellerId: string;
}): Promise<{ success: boolean; error?: string }> {
  const baseUrl = getBaseAppUrl();
  return sendAuctionEmail(params.toEmail, `Prejeli ste novo oceno (${params.rating}/5): ${params.auctionTitle}`, {
    type: 'review_received_seller',
    recipientName: params.recipientName || 'Prodajalec',
    auctionTitle: params.auctionTitle,
    auctionImageUrl: params.auctionImageUrl,
    currentPrice: 0,
    formattedAmount: `${params.rating} / 5 ★`,
    auctionUrl: `${baseUrl}/?drazba=${params.auctionId}`,
    paymentUrl: `${baseUrl}/?prodajalec=${params.sellerId}`,
    settingsUrl: `${baseUrl}/?tab=settings`,
  });
}

/**
 * Prodajalec mora odločiti, kaj bo z dražbo po neplačilu 1. zmagovalca
 */
export async function sendSellerDecisionNeededNotification(params: {
  toEmail: string;
  recipientName?: string;
  auctionId: string;
  auctionTitle: string;
  auctionImageUrl?: string;
  price: number;
}): Promise<{ success: boolean; error?: string }> {
  const baseUrl = getBaseAppUrl();
  return sendAuctionEmail(params.toEmail, `Dražba čaka na vašo odločitev: ${params.auctionTitle}`, {
    type: 'seller_decision_needed',
    recipientName: params.recipientName || 'Prodajalec',
    auctionTitle: params.auctionTitle,
    auctionImageUrl: params.auctionImageUrl,
    currentPrice: params.price,
    auctionUrl: `${baseUrl}/?drazba=${params.auctionId}`,
    paymentUrl: `${baseUrl}/?tab=unsold`,
    settingsUrl: `${baseUrl}/?tab=settings`,
  });
}

/**
 * 2. ponudnik je prejel ponudbo prodajalca
 */
export async function sendSecondChanceOfferNotification(params: {
  toEmail: string;
  recipientName?: string;
  auctionId: string;
  auctionTitle: string;
  auctionImageUrl?: string;
  price: number;
  paymentDeadlineFormatted: string;
}): Promise<{ success: boolean; error?: string }> {
  const baseUrl = getBaseAppUrl();
  return sendAuctionEmail(params.toEmail, `Prodajalec vam ponuja predmet: ${params.auctionTitle}`, {
    type: 'second_chance_offer',
    recipientName: params.recipientName || 'Uporabnik',
    auctionTitle: params.auctionTitle,
    auctionImageUrl: params.auctionImageUrl,
    currentPrice: params.price,
    paymentDeadline: params.paymentDeadlineFormatted,
    auctionUrl: `${baseUrl}/?drazba=${params.auctionId}`,
    paymentUrl: `${baseUrl}/?tab=winnings&pay=${params.auctionId}`,
    settingsUrl: `${baseUrl}/?tab=settings`,
  });
}

/**
 * Tudi 2. ponudnik ni plačal: dražba je med neprodanimi
 */
export async function sendSecondChanceFailedSellerNotification(params: {
  toEmail: string;
  recipientName?: string;
  auctionId: string;
  auctionTitle: string;
  auctionImageUrl?: string;
  price: number;
}): Promise<{ success: boolean; error?: string }> {
  const baseUrl = getBaseAppUrl();
  return sendAuctionEmail(params.toEmail, `Dražba je med neprodanimi: ${params.auctionTitle}`, {
    type: 'second_chance_failed_seller',
    recipientName: params.recipientName || 'Prodajalec',
    auctionTitle: params.auctionTitle,
    auctionImageUrl: params.auctionImageUrl,
    currentPrice: params.price,
    auctionUrl: `${baseUrl}/?drazba=${params.auctionId}`,
    paymentUrl: `${baseUrl}/?tab=unsold`,
    settingsUrl: `${baseUrl}/?tab=settings`,
  });
}
