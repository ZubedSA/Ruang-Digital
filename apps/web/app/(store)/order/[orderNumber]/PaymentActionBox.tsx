'use client';

import React, { useState } from 'react';
import {
  Copy,
  Check,
  QrCode,
  Wallet,
  MessageCircle,
  Download,
  Loader2,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { formatRupiah } from '@ruang-digital/utils';

interface PaymentActionBoxProps {
  orderNumber: string;
  accessToken?: string | null;
  amount: number;
}

const DANA_NUMBER = '081717594886';
const ADMIN_WA_NUMBER = '6281717594886';

export function PaymentActionBox({
  orderNumber,
  accessToken,
  amount,
}: PaymentActionBoxProps) {
  const [method, setMethod] = useState<'DANA' | 'QRIS'>('DANA');
  const [copiedField, setCopiedField] = useState<'dana' | 'amount' | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [waUrl, setWaUrl] = useState<string | null>(null);

  const handleCopy = async (text: string, field: 'dana' | 'amount') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleConfirmPayment = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/orders/confirm-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber,
          accessToken: accessToken || undefined,
          paymentMethod: method,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || 'Gagal mengirim konfirmasi pembayaran.');
        return;
      }

      setConfirmed(true);
      setWaUrl(data.whatsappUrl);

      if (data.whatsappUrl) {
        window.open(data.whatsappUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      console.error(err);
      // Fallback direct wa.me link if network request fails
      const fallbackUrl = `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(
        `Halo Admin Ruang Digital, saya sudah melakukan pembayaran untuk pesanan ${orderNumber} sebesar ${formatRupiah(amount)} via ${method}. Mohon diverifikasi.`
      )}`;
      window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-4 max-w-xl mx-auto space-y-5 text-left">
      {/* Total Tagihan Box */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Total yang Harus Dibayar
          </p>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-0.5">
            {formatRupiah(amount)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleCopy(String(amount), 'amount')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-400 transition-colors"
        >
          {copiedField === 'amount' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copiedField === 'amount' ? 'Tersalin' : 'Salin Nominal'}</span>
        </button>
      </div>

      {/* Payment Method Tabs */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setMethod('DANA')}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${method === 'DANA'
              ? 'bg-white text-sky-600 shadow-sm dark:bg-slate-900 dark:text-sky-400'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
        >
          <Wallet className="h-4 w-4" />
          <span>Transfer DANA</span>
        </button>
        <button
          type="button"
          onClick={() => setMethod('QRIS')}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${method === 'QRIS'
              ? 'bg-white text-emerald-600 shadow-sm dark:bg-slate-900 dark:text-emerald-400'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
        >
          <QrCode className="h-4 w-4" />
          <span>Scan QRIS</span>
        </button>
      </div>

      {/* Method Details */}
      {method === 'DANA' ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950/60 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Tujuan Transfer DANA
            </span>
            <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-950 dark:text-sky-300">
              DANA Manual
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <p className="font-mono text-lg font-black tracking-wide text-slate-900 dark:text-white">
                {DANA_NUMBER}
              </p>
              <p className="text-[11px] text-slate-500">AHMAD ZUBAIDI</p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(DANA_NUMBER, 'dana')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700 transition-colors"
            >
              {copiedField === 'dana' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedField === 'dana' ? 'Tersalin' : 'Salin No.'}</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Silakan transfer sesuai nominal di atas ke nomor DANA <strong>{DANA_NUMBER}</strong>, lalu klik tombol konfirmasi di bawah.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950/60 space-y-4 text-center">
          <div className="flex items-center justify-between text-left">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                QRIS — ZUBED SA, Konter
              </p>
              <p className="text-[11px] text-slate-500">NMID: ID1026618425981</p>
            </div>
            <a
              href="/images/qris.jpg"
              download="QRIS-Ruang-Digital.jpg"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Simpan QRIS</span>
            </a>
          </div>

          <div className="mx-auto w-full max-w-[260px] overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-700">
            <img
              src="/images/qris.jpg"
              alt="QRIS ZUBED SA, Konter"
              className="w-full h-auto rounded-xl object-contain"
            />
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Scan QRIS menggunakan DANA, GoPay, OVO, ShopeePay, atau Mobile Banking sesuai nominal{' '}
            <strong className="text-slate-800 dark:text-slate-200">{formatRupiah(amount)}</strong>.
          </p>
        </div>
      )}

      {/* Confirmation Action */}
      {confirmed && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300 flex items-start gap-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Konfirmasi pembayaran telah dicatat!</p>
            <p>
              Admin sedang memverifikasi pembayaran Anda. Setelah disetujui, produk digital &amp; link akses akan langsung aktif dan dikirim ke Email serta WhatsApp Anda.
            </p>
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold underline mt-1"
              >
                Buka kembali WhatsApp Admin (081717594886) →
              </a>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleConfirmPayment}
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 transition-colors"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <MessageCircle className="h-4 w-4" />
        )}
        <span>
          {loading
            ? 'Mengirim Konfirmasi...'
            : 'Saya Sudah Bayar (Konfirmasi ke WhatsApp 081717594886)'}
        </span>
      </button>

      <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        <span>Verifikasi manual oleh Admin. Produk digital otomatis dikirim setelah pembayaran dikonfirmasi.</span>
      </div>
    </div>
  );
}
