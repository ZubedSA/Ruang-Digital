'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Compass, Briefcase, ShoppingBag, PackageSearch } from 'lucide-react';
import { useCart } from './CartContext';

export function MobileBottomNav({ user }: { user?: { id: string; name: string } | null }) {
  const pathname = usePathname();
  const { itemCount } = useCart();

  const navItems = [
    { label: 'Beranda', href: '/', icon: Home },
    { label: 'Katalog', href: '/produk', icon: Compass },
    { label: 'Jasa', href: '/jasa', icon: Briefcase },
    { label: 'Keranjang', href: '/cart', icon: ShoppingBag, badge: itemCount > 0 ? itemCount : null },
    { label: 'Pesanan', href: '/cek-pesanan', icon: PackageSearch },
  ];

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 pt-1 md:hidden pointer-events-none">
      <nav className="pointer-events-auto mx-auto max-w-md rounded-2xl border border-slate-200/80 bg-white/85 px-2 py-1.5 shadow-[0_8px_30px_rgb(0,0,0,0.08)] backdrop-blur-xl dark:border-white/[0.1] dark:bg-[#0C120F]/90 dark:shadow-[0_10px_35px_rgba(0,0,0,0.65)]">
        <div className="grid grid-cols-5 items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname?.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.label}
                href={item.href}
                className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-center transition-all duration-200 active:scale-95 ${
                  isActive
                    ? 'bg-emerald-50/90 text-emerald-700 font-semibold dark:bg-emerald-950/60 dark:text-emerald-400'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <div className="relative">
                  <Icon className={`h-[18px] w-[18px] transition-transform ${isActive ? 'scale-105' : ''}`} />
                  {item.badge !== null && item.badge !== undefined && (
                    <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[9px] font-bold text-white ring-2 ring-white dark:ring-slate-900">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] leading-none tracking-tight">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
