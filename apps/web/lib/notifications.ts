import { formatRupiah } from '@ruang-digital/utils';

export interface OrderDeliveryPayload {
  orderNumber: string;
  accessToken: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  totalAmount: number;
  items: {
    productName: string;
    productType: string;
    quantity: number;
    price: number;
  }[];
  licenses: {
    productName?: string;
    licenseKey: string;
  }[];
  hasDigital: boolean;
  hasPhysical: boolean;
}

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const EMAIL_FROM = process.env.EMAIL_FROM || 'Ruang Digital <no-reply@ruangdigital.com>';
const FONNTE_TOKEN = process.env.FONNTE_TOKEN || '';
const WHATSAPP_WEBHOOK_URL = process.env.WHATSAPP_WEBHOOK_URL || '';
const WHATSAPP_WEBHOOK_TOKEN = process.env.WHATSAPP_WEBHOOK_TOKEN || '';
const GAS_URL = process.env.GOOGLE_APPS_SCRIPT_URL || '';
const GAS_SECRET = process.env.GOOGLE_APPS_SCRIPT_SECRET || '';
export const ADMIN_WHATSAPP_NUMBER = process.env.ADMIN_WHATSAPP_NUMBER || '6281717594886';
export const MANUAL_DANA_NUMBER = '081717594886';
export const MANUAL_QRIS_MERCHANT = 'ZUBED SA, Konter';

/**
 * Normalize Indonesian phone number to 628xxx format for WhatsApp gateways
 */
export function normalizeWhatsAppNumber(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

/**
 * Build the secure guest order access URL
 */
export function buildOrderAccessUrl(orderNumber: string, accessToken: string, originOverride?: string): string {
  const base = (originOverride || APP_URL).replace(/\/$/, '');
  return `${base}/order/${orderNumber}?access=${encodeURIComponent(accessToken)}`;
}

/**
 * Build a 1-click wa.me link for Admin to send product access & license keys directly to the buyer's WhatsApp
 */
export function buildBuyerWhatsAppDeliveryUrl(
  payload: OrderDeliveryPayload,
  originOverride?: string
): string | null {
  const target = normalizeWhatsAppNumber(payload.customerPhone);
  if (!target) return null;

  const accessUrl = buildOrderAccessUrl(payload.orderNumber, payload.accessToken, originOverride);
  const itemLines = payload.items
    .map((it) => `• ${it.productName} (×${it.quantity})`)
    .join('\n');

  const licenseLines =
    payload.licenses.length > 0
      ? `\n\n*License Key Anda:*\n${payload.licenses
          .map((l) => `• ${l.productName ? `${l.productName}: ` : ''}${l.licenseKey}`)
          .join('\n')}`
      : '';

  const message =
    `Halo *${payload.customerName}*,\n` +
    `Pembayaran pesanan *${payload.orderNumber}* sebesar *${formatRupiah(payload.totalAmount)}* sudah kami konfirmasi lunas! ✅\n\n` +
    `*Detail Produk:*\n${itemLines}` +
    licenseLines +
    `\n\n${
      payload.hasDigital
        ? '📥 *Link Akses & Unduh Produk Digital:*'
        : '📦 *Link Detail & Pelacakan Pesanan:*'
    }\n${accessUrl}\n\n` +
    `Terima kasih telah berbelanja di *Ruang Digital*!`;

  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}

async function sendEmailNotification(payload: OrderDeliveryPayload, accessUrl: string): Promise<boolean> {
  const to = payload.customerEmail?.trim();
  if (!to) return false;

  const subject = `[Ruang Digital] Pesanan ${payload.orderNumber} Berhasil - Akses Produk Anda`;

  const itemsHtml = payload.items
    .map(
      (it) =>
        `<li><strong>${it.productName}</strong> (${it.productType}) × ${it.quantity} — ${formatRupiah(
          it.price * it.quantity
        )}</li>`
    )
    .join('');

  const licensesHtml =
    payload.licenses.length > 0
      ? `
      <div style="margin-top:16px;padding:12px;border-radius:8px;background:#ecfdf5;border:1px solid #a7f3d0;">
        <p style="margin:0 0 8px 0;font-weight:bold;color:#065f46;">License Key Anda:</p>
        <ul style="margin:0;padding-left:18px;font-family:monospace;color:#047857;">
          ${payload.licenses
            .map((l) => `<li>${l.productName ? `${l.productName}: ` : ''}<strong>${l.licenseKey}</strong></li>`)
            .join('')}
        </ul>
      </div>`
      : '';

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;line-height:1.6;">
      <h2 style="color:#059669;margin-bottom:4px;">Terima kasih, ${payload.customerName}!</h2>
      <p style="margin-top:0;color:#475569;">Pembayaran untuk pesanan <strong>${payload.orderNumber}</strong> telah kami terima.</p>

      <div style="padding:14px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;">
        <p style="margin:0 0 8px 0;font-weight:bold;">Ringkasan Pesanan (${formatRupiah(payload.totalAmount)}):</p>
        <ul style="margin:0;padding-left:18px;">${itemsHtml}</ul>
      </div>

      ${licensesHtml}

      <div style="margin-top:20px;text-align:center;">
        <a href="${accessUrl}" style="display:inline-block;padding:12px 24px;background:#059669;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;">
          ${payload.hasDigital ? 'Buka & Unduh Produk Digital' : 'Lihat Status Pesanan'}
        </a>
      </div>

      <p style="margin-top:16px;font-size:12px;color:#64748b;">
        Atau salin tautan berikut ke browser Anda:<br/>
        <a href="${accessUrl}" style="color:#059669;">${accessUrl}</a>
      </p>
      <p style="font-size:12px;color:#94a3b8;">Simpan email ini sebagai bukti transaksi dan akses unduhan ulang kapan saja.</p>
    </div>
  `;

  // 1. Primary: Resend HTTP API (Cloudflare Workers compatible)
  if (RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: [to],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('Resend email error:', res.status, errText);
      return false;
    }
    return true;
  }

  // 2. Fallback: Google Apps Script MailApp if configured
  if (GAS_URL && !GAS_URL.includes('AKfycbx...')) {
    try {
      const res = await fetch(GAS_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: {
          'Content-Type': 'application/json',
          'X-GAS-Secret': GAS_SECRET,
        },
        body: JSON.stringify({
          action: 'send_email',
          secret: GAS_SECRET,
          to,
          subject,
          html,
        }),
      });
      if (res.ok) return true;
    } catch (err) {
      console.error('GAS send_email fallback error:', err);
    }
  }

  console.info(`[Email Simulation] To: ${to} | Subject: ${subject} | Link: ${accessUrl}`);
  return false;
}

async function sendWhatsAppNotification(payload: OrderDeliveryPayload, accessUrl: string): Promise<boolean> {
  const target = normalizeWhatsAppNumber(payload.customerPhone);
  if (!target) return false;

  const itemLines = payload.items
    .map((it) => `• ${it.productName} (×${it.quantity}) - ${formatRupiah(it.price * it.quantity)}`)
    .join('\n');

  const licenseLines =
    payload.licenses.length > 0
      ? `\n\n*License Key Anda:*\n${payload.licenses
          .map((l) => `• ${l.productName ? `${l.productName}: ` : ''}${l.licenseKey}`)
          .join('\n')}`
      : '';

  const message =
    `Halo *${payload.customerName}*,\n` +
    `Pembayaran pesanan *${payload.orderNumber}* sebesar *${formatRupiah(payload.totalAmount)}* telah berhasil dikonfirmasi! ✅\n\n` +
    `*Detail Pesanan:*\n${itemLines}` +
    licenseLines +
    `\n\n${
      payload.hasDigital
        ? '📥 *Link Akses & Download Produk Digital:*'
        : '📦 *Link Detail & Pelacakan Pesanan:*'
    }\n${accessUrl}\n\n` +
    `_Simpan pesan ini untuk mengunduh ulang produk atau mengecek status pesanan Anda kapan saja._`;

  // 1. Fonnte WhatsApp Gateway
  if (FONNTE_TOKEN) {
    const form = new URLSearchParams();
    form.set('target', target);
    form.set('message', message);

    const res = await fetch('https://api.fonnte.com/send', {
      method: 'POST',
      headers: {
        Authorization: FONNTE_TOKEN,
      },
      body: form,
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('Fonnte WhatsApp error:', res.status, errText);
      return false;
    }
    return true;
  }

  // 2. Generic WhatsApp Webhook Gateway
  if (WHATSAPP_WEBHOOK_URL) {
    const res = await fetch(WHATSAPP_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(WHATSAPP_WEBHOOK_TOKEN ? { Authorization: `Bearer ${WHATSAPP_WEBHOOK_TOKEN}` } : {}),
      },
      body: JSON.stringify({
        phone: target,
        message,
        orderNumber: payload.orderNumber,
        accessUrl,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('WhatsApp webhook error:', res.status, errText);
      return false;
    }
    return true;
  }

  console.info(`[WhatsApp Simulation] To: ${target}\n${message}`);
  return false;
}

/**
 * Dispatch order confirmation + digital product access links via Email and WhatsApp
 */
export async function sendOrderDeliveryNotifications(payload: OrderDeliveryPayload): Promise<{
  emailSent: boolean;
  whatsappSent: boolean;
  accessUrl: string;
}> {
  const accessUrl = buildOrderAccessUrl(payload.orderNumber, payload.accessToken);

  const [emailResult, waResult] = await Promise.allSettled([
    sendEmailNotification(payload, accessUrl),
    sendWhatsAppNotification(payload, accessUrl),
  ]);

  return {
    emailSent: emailResult.status === 'fulfilled' ? emailResult.value : false,
    whatsappSent: waResult.status === 'fulfilled' ? waResult.value : false,
    accessUrl,
  };
}

export interface AdminPaymentAlertPayload {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  totalAmount: number;
  paymentMethod: string;
  items: { productName: string; quantity: number }[];
}

export function buildAdminWhatsAppConfirmText(payload: AdminPaymentAlertPayload): string {
  const itemLines = payload.items
    .map((it) => `• ${it.productName} (×${it.quantity})`)
    .join('\n');

  return (
    `Halo Admin Ruang Digital, saya sudah melakukan pembayaran:\n\n` +
    `*No. Pesanan:* ${payload.orderNumber}\n` +
    `*Nama:* ${payload.customerName}\n` +
    `*Email:* ${payload.customerEmail}\n` +
    `*WhatsApp:* ${payload.customerPhone || '-'}\n` +
    `*Metode:* ${payload.paymentMethod}\n` +
    `*Total Bayar:* ${formatRupiah(payload.totalAmount)}\n\n` +
    `*Produk:*\n${itemLines}\n\n` +
    `Mohon diverifikasi agar produk/pesanan segera diproses. Terima kasih!`
  );
}

export function buildAdminWhatsAppConfirmUrl(payload: AdminPaymentAlertPayload): string {
  const text = buildAdminWhatsAppConfirmText(payload);
  return `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

/**
 * Send automatic WhatsApp notification to Admin (081717594886) when buyer confirms payment
 */
export async function sendAdminPaymentConfirmationAlert(payload: AdminPaymentAlertPayload): Promise<boolean> {
  const adminUrl = `${APP_URL.replace(/\/$/, '')}/admin/orders`;
  const itemLines = payload.items
    .map((it) => `• ${it.productName} (×${it.quantity})`)
    .join('\n');

  const message =
    `🔔 *KONFIRMASI PEMBAYARAN BARU*\n\n` +
    `*No. Pesanan:* ${payload.orderNumber}\n` +
    `*Pembeli:* ${payload.customerName}\n` +
    `*Email:* ${payload.customerEmail}\n` +
    `*WhatsApp:* ${payload.customerPhone || '-'}\n` +
    `*Metode:* ${payload.paymentMethod}\n` +
    `*Nominal:* ${formatRupiah(payload.totalAmount)}\n\n` +
    `*Item:*\n${itemLines}\n\n` +
    `Cek mutasi DANA/QRIS lalu konfirmasi lunas di:\n${adminUrl}`;

  if (FONNTE_TOKEN) {
    const form = new URLSearchParams();
    form.set('target', ADMIN_WHATSAPP_NUMBER);
    form.set('message', message);

    const res = await fetch('https://api.fonnte.com/send', {
      method: 'POST',
      headers: { Authorization: FONNTE_TOKEN },
      body: form,
    });
    return res.ok;
  }

  if (WHATSAPP_WEBHOOK_URL) {
    const res = await fetch(WHATSAPP_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(WHATSAPP_WEBHOOK_TOKEN ? { Authorization: `Bearer ${WHATSAPP_WEBHOOK_TOKEN}` } : {}),
      },
      body: JSON.stringify({
        phone: ADMIN_WHATSAPP_NUMBER,
        message,
        orderNumber: payload.orderNumber,
      }),
    });
    return res.ok;
  }

  console.info(`[Admin WA Alert Simulation] To: ${ADMIN_WHATSAPP_NUMBER}\n${message}`);
  return false;
}
