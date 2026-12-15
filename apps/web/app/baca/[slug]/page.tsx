import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { neonQuery } from '@/lib/neon';
import { BookOpen, ArrowLeft } from 'lucide-react';
import { PdfReaderClient } from './PdfReaderClient';

export const dynamic = 'force-dynamic';

interface Props {
  params: { slug: string };
  searchParams: { order?: string; access?: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const rows = await neonQuery<any>(
    'SELECT name FROM "Product" WHERE slug = $1 LIMIT 1',
    [params.slug]
  );
  const name = rows[0]?.name || 'Dokumen PDF';
  return {
    title: `Baca Gratis: ${name} — Ruang Digital`,
    description: `Baca online ${name} secara gratis melalui PDF Reader Ruang Digital.`,
  };
}

export default async function PdfReaderPage({ params, searchParams }: Props) {
  const rows = await neonQuery<any>(
    `SELECT
      p.id, p.name, p.slug, p."basePrice", p."discountPrice", p."featuredImage",
      pa."pageCount", pa."convertedPages", pa."conversionStatus"
     FROM "Product" p
     LEFT JOIN "PdfAsset" pa ON pa."productId" = p.id
     WHERE p.slug = $1 AND p.status = 'ACTIVE'
     LIMIT 1`,
    [params.slug]
  );

  const product = rows[0];
  if (!product) notFound();

  const isReady = product.conversionStatus === 'COMPLETED' && (product.convertedPages || 0) > 0;
  if (!isReady) {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-4 text-center space-y-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
          <BookOpen className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">
          PDF Reader Belum Tersedia
        </h1>
        <p className="text-xs text-slate-500">
          Versi baca online untuk <strong>{product.name}</strong> sedang diproses atau belum diunggah oleh admin.
        </p>
        <Link
          href={`/produk/${product.slug}`}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Detail Produk</span>
        </Link>
      </div>
    );
  }

  // Only provide downloadUrl if verified paid orderNumber + accessToken are present in DB
  let downloadUrl: string | null = null;
  if (searchParams.order && searchParams.access) {
    const paidRows = await neonQuery<any>(
      `SELECT o.id, o.status, o."accessToken"
       FROM "Order" o
       INNER JOIN "OrderItem" oi ON oi."orderId" = o.id
       WHERE LOWER(o."orderNumber") = LOWER($1)
         AND o."accessToken" = $2
         AND oi."productId" = $3
         AND o.status IN ('PAID', 'COMPLETED', 'PROCESSING', 'SHIPPED', 'DELIVERED')
       LIMIT 1`,
      [searchParams.order.trim(), searchParams.access.trim(), product.id]
    );
    if (paidRows[0]) {
      downloadUrl = `/api/pdf-reader/${encodeURIComponent(product.slug)}/download?order=${encodeURIComponent(
        searchParams.order.trim()
      )}&access=${encodeURIComponent(searchParams.access.trim())}`;
    }
  }

  const effectivePrice = product.discountPrice ?? product.basePrice;

  return (
    <PdfReaderClient
      productId={product.id}
      productName={product.name}
      productSlug={product.slug}
      featuredImage={product.featuredImage || ''}
      effectivePrice={effectivePrice}
      pageCount={product.pageCount || product.convertedPages}
      downloadUrl={downloadUrl}
    />
  );
}
