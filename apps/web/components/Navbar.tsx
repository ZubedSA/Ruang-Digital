'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShoppingBag, Search, PackageSearch, Menu, X, Sparkles } from 'lucide-react';
import { useCart } from './CartContext';
import { ThemeToggle } from '@ruang-digital/ui';

export function Navbar({ user }: { user?: { id: string; name: string; role: string } | null }) {
  const router = useRouter();
  const { itemCount } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/produk?q=${encodeURIComponent(searchQuery.trim())}`);
      setMobileMenuOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/70 bg-white/80 backdrop-blur-xl dark:border-slate-800/70 dark:bg-slate-950/80">
      <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/20 transition-transform group-hover:scale-105">
              <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                RUANG<span className="text-emerald-600">DIGITAL</span>
              </span>
              <span className="text-[9px] sm:text-[10px] font-semibold tracking-widest text-slate-400 uppercase -mt-0.5">
                Premium Store
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-1 text-sm font-medium text-slate-600 dark:text-slate-300">
            <Link href="/produk" className="rounded-md px-3 py-1.5 transition-colors hover:text-emerald-600 hover:bg-slate-50 dark:hover:bg-slate-900">
              Semua Produk
            </Link>
            <Link href="/produk?cat=aplikasi" className="rounded-md px-3 py-1.5 transition-colors hover:text-emerald-600 hover:bg-slate-50 dark:hover:bg-slate-900">
              Aplikasi
            </Link>
            <Link href="/produk?cat=ebook" className="rounded-md px-3 py-1.5 transition-colors hover:text-emerald-600 hover:bg-slate-50 dark:hover:bg-slate-900">
              Ebook
            </Link>
            <Link href="/produk?cat=template" className="rounded-md px-3 py-1.5 transition-colors hover:text-emerald-600 hover:bg-slate-50 dark:hover:bg-slate-900">
              Template
            </Link>
            <Link href="/produk?cat=merchandise" className="rounded-md px-3 py-1.5 transition-colors hover:text-emerald-600 hover:bg-slate-50 dark:hover:bg-slate-900">
              Merchandise
            </Link>
          </nav>
        </div>

        {/* Search Bar & Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Desktop Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative hidden md:block w-56 lg:w-64">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari produk digital / fisik..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 w-full rounded-full border border-slate-200/90 bg-slate-50/90 pl-10 pr-4 text-xs text-slate-900 transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
          </form>

          {/* Theme Switcher */}
          <ThemeToggle variant="dropdown" />

          {/* Cart Icon */}
          <Link
            href="/cart"
            className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
            title="Keranjang Belanja"
          >
            <ShoppingBag className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
            {itemCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4.5 min-w-4.5 sm:h-5 sm:min-w-5 items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-white dark:ring-slate-950">
                {itemCount}
              </span>
            )}
          </Link>

          {/* Cek Pesanan (Desktop) & Admin link if logged in as ADMIN */}
          {user?.role === 'ADMIN' && (
            <Link
              href="/admin"
              className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              <span>Panel Admin</span>
            </Link>
          )}
          <Link
            href="/cek-pesanan"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 transition-colors"
          >
            <PackageSearch className="h-4 w-4" />
            <span>Cek Pesanan</span>
          </Link>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Menu"
            className="md:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50/70 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {mobileMenuOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 dark:border-slate-800 dark:bg-slate-950">
          <form onSubmit={handleSearchSubmit} className="mb-4 relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari software, ebook, kaos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-4 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </form>
          <div className="flex flex-col space-y-2 text-sm font-medium text-slate-700 dark:text-slate-200">
            <Link
              href="/produk"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-900"
            >
              Semua Produk
            </Link>
            <Link
              href="/produk?cat=aplikasi"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-900"
            >
              Aplikasi & Software
            </Link>
            <Link
              href="/produk?cat=ebook"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-900"
            >
              Ebook & Panduan
            </Link>
            <Link
              href="/produk?cat=template"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-900"
            >
              Template & Desain
            </Link>
            <Link
              href="/produk?cat=merchandise"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-900"
            >
              Merchandise & Fisik
            </Link>
            <Link
              href="/cek-pesanan"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-emerald-600 font-semibold hover:bg-slate-50 dark:hover:bg-slate-900"
            >
              Cek Pesanan Saya
            </Link>
            {user?.role === 'ADMIN' && (
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-emerald-600 font-semibold"
              >
                Panel Admin
              </Link>
            )}

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between px-3">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Mode Tema</span>
              <ThemeToggle variant="segmented" />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
