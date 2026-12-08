import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { Briefcase } from 'lucide-react';
import { JasaConsultForm } from './JasaConsultForm';

export const metadata: Metadata = {
  title: 'Layanan Jasa Pembuatan Aplikasi, Excel/Sheets & Editing — Ruang Digital',
  description:
    'Jasa pembuatan aplikasi, sistem Excel & Google Sheets, desain poster/banner/grafis, serta editing video profesional dengan harga menyesuaikan kebutuhan.',
};

export default function JasaPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300">
          <Briefcase className="h-3.5 w-3.5" />
          <span>Layanan Jasa Custom</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
          Solusi Digital &amp; Kreatif untuk Bisnis Anda
        </h1>
        <p className="text-xs sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          Selain produk siap pakai, kami melayani pembuatan aplikasi, sistem Excel &amp; Google Sheets, desain grafis, hingga editing video dengan harga yang menyesuaikan kebutuhan Anda.
        </p>
      </div>

      <Suspense fallback={<div className="h-96 rounded-3xl bg-slate-100 dark:bg-slate-900 animate-pulse" />}>
        <JasaConsultForm />
      </Suspense>
    </div>
  );
}
