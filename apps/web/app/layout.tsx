import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { Open_Sans } from 'next/font/google';
import './globals.css';
import { StorefrontShell } from '@/components/StorefrontShell';
import { NavigationProgress } from '@/components/NavigationProgress';
import { getCurrentUser } from '@/lib/auth';
import { ThemeProvider, ThemeScript } from '@ruang-digital/ui';

const openSans = Open_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Ruang Digital — Toko Online Produk Digital & Fisik Terpercaya',
  description: 'Beli aplikasi, software, ebook, template, dan merchandise developer resmi dengan sistem pengiriman otomatis dan pembayaran aman.',
  openGraph: {
    title: 'Ruang Digital — Produk Digital & Fisik',
    description: 'Platform terpadu untuk belanja software, ebook, template dan produk fisik berkualitas tinggi.',
    type: 'website',
    locale: 'id_ID',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <html lang="id" className={openSans.variable} suppressHydrationWarning>
      <head>
        <ThemeScript storageKey="ruang-digital-theme" defaultTheme="system" />
      </head>
      <body className="flex min-h-screen flex-col font-sans bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 antialiased selection:bg-emerald-500 selection:text-white transition-colors duration-150">
        <ThemeProvider storageKey="ruang-digital-theme" defaultTheme="system">
          <Suspense fallback={null}>
            <NavigationProgress />
          </Suspense>
          <StorefrontShell user={user}>
            {children}
          </StorefrontShell>
        </ThemeProvider>
      </body>
    </html>
  );
}
