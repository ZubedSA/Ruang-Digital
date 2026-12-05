'use client';

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PackageSearch, ArrowRight, AlertCircle, Loader2, Mail, MessageCircle } from 'lucide-react';

export default function CekPesananPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [contact, setContact] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/orders/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber, contact }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Pesanan tidak ditemukan.');
      }

      const accessQuery = data.accessToken ? `?access=${encodeURIComponent(data.accessToken)}` : '';
      router.push(`/order/${data.orderNumber}${accessQuery}`);
    } catch (err: any) {
      setError(err.message || 'Gagal mencari pesanan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
            <PackageSearch className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            Cek Status &amp; Unduh Pesanan
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Masukkan Nomor Pesanan beserta Email atau Nomor WhatsApp yang digunakan saat checkout untuk mengakses file digital, license key, atau resi pengiriman.
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLookup} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Nomor Pesanan *
            </label>
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="Contoh: RD-20261205-1234"
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Email atau Nomor WhatsApp *
            </label>
            <input
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="budi@example.com atau 081234567890"
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 transition-colors"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <span>Buka Pesanan Saya</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400 space-y-1.5">
          <p className="font-semibold text-slate-700 dark:text-slate-300">
            Pengiriman Link Otomatis:
          </p>
          <p className="flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span>Link akses produk digital dikirim otomatis ke Email setelah pembayaran lunas.</span>
          </p>
          <p className="flex items-center gap-1.5">
            <MessageCircle className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span>Notifikasi &amp; link juga dikirimkan ke WhatsApp Anda.</span>
          </p>
        </div>
      </div>
    </div>
  );
}
