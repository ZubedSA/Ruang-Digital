'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { CartProvider } from '@/components/CartContext';
import { AnalyticsTracker } from '@/components/AnalyticsTracker';

interface StorefrontShellProps {
  user?: { id: string; name: string; email?: string; role: string; avatar?: string | null } | null;
  children: React.ReactNode;
}

export function StorefrontShell({ user, children }: StorefrontShellProps) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin') || pathname?.startsWith('/in-admin');
  const isReaderRoute = pathname?.startsWith('/baca/');

  if (isAdminRoute) {
    return <>{children}</>;
  }

  if (isReaderRoute) {
    return (
      <CartProvider>
        <AnalyticsTracker />
        {children}
      </CartProvider>
    );
  }

  return (
    <CartProvider>
      <AnalyticsTracker />
      <Navbar user={user} />
      <main className="flex-1 pb-24 md:pb-0">{children}</main>
      <Footer />
      <MobileBottomNav user={user} />
    </CartProvider>
  );
}
