'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Code2,
  FileSpreadsheet,
  Palette,
  Video,
  MessageCircle,
  CheckCircle2,
  Sparkles,
  Clock,
  ShieldCheck,
} from 'lucide-react';

const ADMIN_WA_NUMBER = '6281717594886';

export const SERVICES_LIST = [
  {
    id: 'aplikasi',
    title: 'Jasa Pembuatan Aplikasi',
    shortTitle: 'Pembuatan Aplikasi',
    description:
      'Pembuatan aplikasi web, sistem kasir/POS, website company profile, toko online, hingga sistem manajemen usaha custom.',
    examples: ['Web App & SaaS', 'Kasir / POS', 'Website Bisnis', 'Sistem Admin'],
    icon: Code2,
    colorClass: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400',
  },
  {
    id: 'excel-sheets',
    title: 'Jasa Sistem Excel & Google Sheets',
    shortTitle: 'Excel & Google Sheets',
    description:
      'Pembuatan sistem pembukuan, stok barang, rekap kasir, dashboard laporan otomatis, rumus kompleks, hingga Google Apps Script.',
    examples: ['Laporan Keuangan', 'Stok & Inventori', 'Rumus Otomatis', 'Apps Script'],
    icon: FileSpreadsheet,
    colorClass: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400',
  },
  {
    id: 'desain-grafis',
    title: 'Jasa Editing Poster, Banner & Grafis',
    shortTitle: 'Poster, Banner & Grafis',
    description:
      'Desain poster promosi, banner/spanduk, feed & story media sosial, thumbnail, hingga materi grafis profesional siap cetak/posting.',
    examples: ['Poster & Flyer', 'Banner / Spanduk', 'Konten Sosmed', 'Desain Promosi'],
    icon: Palette,
    colorClass: 'bg-purple-50 text-purple-600 dark:bg-purple-950/70 dark:text-purple-400',
  },
  {
    id: 'editing-video',
    title: 'Jasa Editing Video',
    shortTitle: 'Editing Video',
    description:
      'Editing video promosi produk, Reels/TikTok/Shorts, video YouTube, subtitle dinamis, color grading, dan transisi modern.',
    examples: ['Reels / TikTok', 'Video Promosi', 'YouTube Editing', 'Motion & Subtitle'],
    icon: Video,
    colorClass: 'bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400',
  },
];

export function JasaConsultForm() {
  const searchParams = useSearchParams();
  const formRef = useRef<HTMLDivElement>(null);

  const [selectedService, setSelectedService] = useState(SERVICES_LIST[0].title);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [details, setDetails] = useState('');
  const [budget, setBudget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const param = searchParams.get('layanan');
    if (param) {
      const matched = SERVICES_LIST.find((s) => s.id === param);
      if (matched) {
        setSelectedService(matched.title);
      }
    }
  }, [searchParams]);

  const handleSelectCard = (title: string) => {
    setSelectedService(title);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !details.trim()) return;

    const message =
      `Halo Admin Ruang Digital, saya ingin konsultasi & tanya harga layanan jasa:\n\n` +
      `*Layanan:* ${selectedService}\n` +
      `*Nama:* ${name.trim()}\n` +
      `*No. WhatsApp:* ${phone.trim()}\n` +
      `*Estimasi Budget:* ${budget.trim() || 'Menyesuaikan / Diskusi'}\n` +
      `*Target Selesai:* ${deadline.trim() || 'Fleksibel'}\n\n` +
      `*Detail Kebutuhan:*\n${details.trim()}`;

    const waUrl = `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(message)}`;
    setSubmitted(true);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-10 sm:space-y-14">
      {/* Service Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        {SERVICES_LIST.map((service) => {
          const Icon = service.icon;
          const isSelected = selectedService === service.title;

          return (
            <div
              key={service.id}
              onClick={() => handleSelectCard(service.title)}
              className={`group cursor-pointer rounded-2xl border p-5 sm:p-6 transition-all duration-200 flex flex-col justify-between space-y-4 ${
                isSelected
                  ? 'border-emerald-600 bg-emerald-50/40 shadow-md ring-1 ring-emerald-500/40 dark:border-emerald-500 dark:bg-emerald-950/20'
                  : 'border-slate-200/80 bg-white shadow-sm hover:border-emerald-500/60 hover:shadow-md dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${service.colorClass}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    Harga Menyesuaikan
                  </span>
                </div>

                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                    {service.title}
                  </h2>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {service.description}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {service.examples.map((ex) => (
                    <span
                      key={ex}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {ex}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <span>{isSelected ? '✓ Terpilih untuk Konsultasi' : 'Pilih Layanan Ini'}</span>
                <span>→</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Consultation Form */}
      <div
        ref={formRef}
        className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-6"
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Konsultasi Gratis • Harga Menyesuaikan</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            Form Request Jasa &amp; Penawaran
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ceritakan kebutuhan Anda, lalu klik tombol di bawah untuk langsung berdiskusi dan negosiasi harga lewat WhatsApp Admin.
          </p>
        </div>

        {submitted && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              WhatsApp telah dibuka dengan detail kebutuhan Anda. Jika belum terbuka otomatis, silakan klik ulang tombol kirim di bawah.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Pilih Layanan Jasa *
            </label>
            <select
              value={selectedService}
              onChange={(e) => setSelectedService(e.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {SERVICES_LIST.map((s) => (
                <option key={s.id} value={s.title}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Nama Lengkap *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama Anda / Usaha"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Nomor WhatsApp Anda *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="081234567890"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Jelaskan Kebutuhan Anda *
            </label>
            <textarea
              rows={4}
              required
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Contoh: Saya butuh sistem rekap kasir & stok di Google Sheets untuk toko sembako, atau butuh editing 5 video Reels promosi produk..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Estimasi Budget (Opsional)
              </label>
              <input
                type="text"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="Contoh: Rp 300.000 / Diskusi dulu"
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Target Selesai (Opsional)
              </label>
              <input
                type="text"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                placeholder="Contoh: 3 hari / Minggu ini"
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 active:scale-[0.99] transition-all"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Konsultasi &amp; Tanya Harga via WhatsApp</span>
          </button>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-emerald-600" /> Respon Cepat
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Harga Transparan &amp; Menyesuaikan
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
