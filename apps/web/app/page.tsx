import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/db';
import { ProductCard } from '@/components/ProductCard';
import { RevealOnScroll } from '@/components/RevealOnScroll';
import { ArrowRight, Sparkles, Laptop, BookOpen, Layers, ShoppingBag, ShieldCheck, Download, Truck, Code2, FileSpreadsheet, Palette, Video } from 'lucide-react';

import { getStoreCategories, getStoreFeaturedProducts, getStoreDigitalProducts, getStorePhysicalProducts } from '@/lib/neon';

export const revalidate = 300; // Cached for 5m and instantly invalidated by revalidatePath('/') on admin changes

export default async function HomePage() {
  let categories: any[] = [];
  let featuredProducts: any[] = [];
  let digitalProducts: any[] = [];
  let physicalProducts: any[] = [];

  try {
    const [cats, allActiveProducts] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        take: 6,
      }),
      prisma.product.findMany({
        where: { status: 'ACTIVE' },
        include: { category: true },
        orderBy: { createdAt: 'desc' },
        take: 24,
      }),
    ]);

    categories = cats;
    featuredProducts = allActiveProducts.filter((p) => p.isFeatured).slice(0, 4);
    digitalProducts = allActiveProducts.filter((p) => p.type === 'DIGITAL').slice(0, 8);
    physicalProducts = allActiveProducts.filter((p) => p.type === 'PHYSICAL').slice(0, 8);

    if (featuredProducts.length === 0) {
      featuredProducts = allActiveProducts.slice(0, 4);
    }
  } catch (error) {
    console.warn('Prisma query failed in runtime, attempting Neon HTTP API fallback...', error);
    try {
      const [neonCats, neonFeat, neonDigi, neonPhys] = await Promise.all([
        getStoreCategories(6),
        getStoreFeaturedProducts(4),
        getStoreDigitalProducts(4),
        getStorePhysicalProducts(4),
      ]);
      categories = neonCats;
      featuredProducts = neonFeat;
      digitalProducts = neonDigi;
      physicalProducts = neonPhys;
    } catch (neonErr) {
      console.error('Neon HTTP query fallback error:', neonErr);
    }
  }

  // Never show hardcoded mock products; if featured is empty, merge real digital/physical active products
  if (featuredProducts.length === 0) {
    featuredProducts = [...digitalProducts, ...physicalProducts].slice(0, 4);
  }

  return (
    <div className="flex flex-col gap-10 sm:gap-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/60 bg-gradient-to-b from-emerald-50/70 via-white to-slate-50/40 dark:border-white/[0.06] dark:from-[#0B1B11] dark:via-[#070B09] dark:to-[#070B09] py-10 sm:py-16 md:py-20">
        {/* Subtle ambient glow */}
        <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 sm:h-96 sm:w-96 -translate-x-1/2 rounded-full bg-emerald-400/15 blur-3xl dark:bg-emerald-500/15 animate-float-slow" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center text-center max-w-3xl mx-auto space-y-4 sm:space-y-6">
            {/* Pill Tag */}
            <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-white/80 px-3.5 py-1 text-[11px] sm:text-xs font-semibold text-emerald-800 shadow-sm backdrop-blur-md dark:border-emerald-400/20 dark:bg-emerald-950/50 dark:text-emerald-300">
              <span>Belanja Praktis dan Berkualitas</span>
            </div>

            {/* Main Headline */}
            <h1 className="animate-fade-up-1 text-[28px] leading-[1.18] font-extrabold tracking-tight text-slate-900 sm:text-5xl md:text-6xl dark:text-white">
              Koleksi Terbaik untuk{' '}
              <span
                className="bg-clip-text text-transparent bg-gradient-to-r from-emerald-700 via-emerald-600 to-emerald-500 dark:from-emerald-400 dark:via-emerald-300 dark:to-lime-300"
                style={{ backgroundImage: 'linear-gradient(to right, #107619, #16961e, #4eb814)' }}
              >
                Karya &amp; Produktivitas
              </span>
            </h1>

            {/* Subtitle */}
            <p className="animate-fade-up-2 text-sm sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              Aplikasi premium, ebook panduan, template siap pakai, hingga merchandise. Bayar mudah via DANA &amp; QRIS, link produk langsung dikirim ke Email &amp; WhatsApp.
            </p>

            {/* CTA Action Buttons */}
            <div className="animate-fade-up-3 grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center gap-2.5 sm:gap-3 pt-1 w-full sm:w-auto">
              <Link
                href="/produk"
                className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 sm:px-6 py-3 sm:py-3.5 text-xs sm:text-sm font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 active:scale-[0.98] transition-all"
              >
                <span>Jelajahi Produk</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/produk?type=DIGITAL"
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white/90 px-4 sm:px-6 py-3 sm:py-3.5 text-xs sm:text-sm font-bold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-white/[0.1] dark:bg-white/[0.05] dark:text-white dark:hover:bg-white/[0.09] active:scale-[0.98] transition-all"
              >
                <Download className="h-4 w-4 text-emerald-600" />
                <span>Produk Digital</span>
              </Link>
            </div>

            {/* Mobile-friendly Trust Highlights */}
            <div className="flex w-full items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar pt-2 pb-1">
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> DANA &amp; QRIS Resmi
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300">
                <Download className="h-3.5 w-3.5 text-indigo-500" /> Kirim via Email &amp; WA
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300">
                <Truck className="h-3.5 w-3.5 text-amber-500" /> Pengiriman Terlacak
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Category Icons Strip (Horizontal rail on mobile, 4-col grid on desktop) */}
      <RevealOnScroll>
      <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-4 sm:mb-6">
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">Kategori Pilihan</h2>
          <p className="text-[11px] sm:text-xs text-slate-500">Temukan produk sesuai kebutuhan Anda</p>
        </div>

        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 sm:grid sm:grid-cols-4 sm:gap-4 sm:overflow-visible sm:pb-0">
          <Link
            href="/produk?cat=aplikasi"
            className="group flex min-w-[145px] sm:min-w-0 flex-col items-center rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 text-center shadow-sm transition-all hover:border-emerald-500/60 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 group-hover:scale-110 transition-transform dark:bg-indigo-950 dark:text-indigo-400">
              <Laptop className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <h3 className="mt-2.5 sm:mt-3 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">Aplikasi &amp; Software</h3>
            <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">POS, desktop &amp; scripts</p>
          </Link>

          <Link
            href="/produk?cat=ebook"
            className="group flex min-w-[145px] sm:min-w-0 flex-col items-center rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 text-center shadow-sm transition-all hover:border-emerald-500/60 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 group-hover:scale-110 transition-transform dark:bg-emerald-950 dark:text-emerald-400">
              <BookOpen className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <h3 className="mt-2.5 sm:mt-3 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">Ebook &amp; Panduan</h3>
            <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">Coding, bisnis &amp; desain</p>
          </Link>

          <Link
            href="/produk?cat=template"
            className="group flex min-w-[145px] sm:min-w-0 flex-col items-center rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 text-center shadow-sm transition-all hover:border-emerald-500/60 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-purple-50 text-purple-600 group-hover:scale-110 transition-transform dark:bg-purple-950 dark:text-purple-400">
              <Layers className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <h3 className="mt-2.5 sm:mt-3 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">Template &amp; Desain</h3>
            <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">Notion, UI Kit &amp; code</p>
          </Link>

          <Link
            href="/produk?cat=merchandise"
            className="group flex min-w-[145px] sm:min-w-0 flex-col items-center rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 text-center shadow-sm transition-all hover:border-emerald-500/60 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600 group-hover:scale-110 transition-transform dark:bg-amber-950 dark:text-amber-400">
              <ShoppingBag className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <h3 className="mt-2.5 sm:mt-3 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">Merchandise Fisik</h3>
            <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">Kaos, tumbler &amp; stiker</p>
          </Link>
        </div>
      </section>
      </RevealOnScroll>

      {/* Featured Products Showcase */}
      {featuredProducts.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-4 sm:mb-6">
            <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-emerald-600">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Paling Populer</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-0.5">
              Produk Unggulan
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {featuredProducts.map((p: any) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          <div className="mt-6 flex justify-center">
            <Link
              href="/produk"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-xs font-bold text-slate-800 shadow-sm hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 transition-colors"
            >
              <span>Lihat Semua Produk</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}

      {/* Digital Products Section */}
      {digitalProducts.length > 0 && (
        <section className="bg-slate-100/70 dark:bg-white/[0.02] dark:border-y dark:border-white/[0.05] py-10 sm:py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-4 sm:mb-6">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Unduh Seketika
              </span>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-0.5">
                Katalog Produk Digital
              </h2>
              <p className="hidden sm:block text-xs text-slate-500 mt-0.5">
                Aplikasi, source code, lisensi, dan materi pembelajaran siap pakai
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
              {digitalProducts.map((p: any) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>

            <div className="mt-6 flex justify-center">
              <Link
                href="/produk?type=DIGITAL"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-xs font-bold text-slate-800 shadow-sm hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 transition-colors"
              >
                <span>Lihat Semua Produk Digital</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Physical Merchandise Section */}
      {physicalProducts.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-4 sm:mb-6">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Dikirim ke Rumah
            </span>
            <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-0.5">
              Merchandise &amp; Barang Fisik
            </h2>
            <p className="hidden sm:block text-xs text-slate-500 mt-0.5">
              Apparel distro developer dan perlengkapan meja kerja berkualitas
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {physicalProducts.map((p: any) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          <div className="mt-6 flex justify-center">
            <Link
              href="/produk?type=PHYSICAL"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-xs font-bold text-slate-800 shadow-sm hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 transition-colors"
            >
              <span>Lihat Semua Produk Fisik</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}

      {/* Layanan Jasa Custom Section */}
      <RevealOnScroll delayMs={80}>
      <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-4 sm:mb-6">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Layanan Custom • Harga Menyesuaikan
          </span>
          <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-0.5">
            Layanan Jasa Profesional
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Butuh sistem atau desain custom? Konsultasikan kebutuhan Anda langsung dengan kami.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          <Link
            href="/jasa?layanan=aplikasi"
            className="group rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm transition-all hover:border-emerald-500/60 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between space-y-3"
          >
            <div className="space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                <Code2 className="h-5 w-5" />
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 transition-colors">
                Jasa Pembuatan Aplikasi
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Web app, kasir/POS, company profile, hingga sistem usaha custom.
              </p>
            </div>
            <span className="inline-block text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
              Harga Menyesuaikan →
            </span>
          </Link>

          <Link
            href="/jasa?layanan=excel-sheets"
            className="group rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm transition-all hover:border-emerald-500/60 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between space-y-3"
          >
            <div className="space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 transition-colors">
                Sistem Excel &amp; Google Sheets
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Pembukuan, stok barang, dashboard otomatis, &amp; Apps Script.
              </p>
            </div>
            <span className="inline-block text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
              Harga Menyesuaikan →
            </span>
          </Link>

          <Link
            href="/jasa?layanan=desain-grafis"
            className="group rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm transition-all hover:border-emerald-500/60 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between space-y-3"
          >
            <div className="space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400">
                <Palette className="h-5 w-5" />
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 transition-colors">
                Editing Poster, Banner &amp; Grafis
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Desain poster promosi, spanduk/banner, &amp; konten media sosial.
              </p>
            </div>
            <span className="inline-block text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
              Harga Menyesuaikan →
            </span>
          </Link>

          <Link
            href="/jasa?layanan=editing-video"
            className="group rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm transition-all hover:border-emerald-500/60 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between space-y-3"
          >
            <div className="space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                <Video className="h-5 w-5" />
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 transition-colors">
                Jasa Editing Video
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Reels, TikTok, video promosi produk, YouTube, &amp; subtitle.
              </p>
            </div>
            <span className="inline-block text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
              Harga Menyesuaikan →
            </span>
          </Link>
        </div>

        <div className="mt-6 flex justify-center">
          <Link
            href="/jasa"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition-colors"
          >
            <span>Konsultasi &amp; Tanya Harga Jasa</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
      </RevealOnScroll>

      {/* Trust & Guarantee Banner */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mb-8">
        <div className="rounded-3xl bg-emerald-700 bg-gradient-to-br from-emerald-800 via-emerald-700 to-emerald-600 dark:border dark:border-emerald-400/20 dark:from-[#082c12] dark:via-[#0d4d1b] dark:to-[#126921] dark:shadow-[0_20px_50px_-15px_rgba(22,150,30,0.35)] p-8 sm:p-12 text-white shadow-xl relative overflow-hidden">
          <div className="relative z-10 max-w-2xl space-y-4">
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              Siap Meningkatkan Skill & Bisnis Anda?
            </h2>
            <p className="text-sm sm:text-base text-emerald-100 leading-relaxed">
              Semua produk digital dapat diunduh langsung setelah pembayaran terverifikasi. Dilengkapi panduan instalasi dan dokumentasi lengkap.
            </p>
            <div className="pt-2">
              <Link
                href="/produk"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-emerald-800 shadow-md hover:bg-emerald-50 transition-colors"
              >
                Mulai Belanja Sekarang
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
