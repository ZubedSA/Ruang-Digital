import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { neonQuery } from '@/lib/neon';
import {
  formatRupiah,
  formatIndonesianDateTime,
  createSignedDownloadToken,
} from '@ruang-digital/utils';
import {
  CheckCircle2,
  Clock,
  Truck,
  Download,
  Lock,
  ArrowRight,
  Key,
  Mail,
  MessageCircle,
  BookOpen,
} from 'lucide-react';
import { PaymentActionBox } from './PaymentActionBox';

const AUTH_SECRET = process.env.AUTH_SECRET || 'ruang-digital-super-secret-auth-key-change-in-prod';

interface Props {
  params: { orderNumber: string };
  searchParams: { token?: string; access?: string };
}

export const dynamic = 'force-dynamic';

export default async function OrderStatusPage({ params, searchParams }: Props) {
  const order = await prisma.order.findUnique({
    where: { orderNumber: params.orderNumber },
    include: {
      items: {
        include: {
          product: {
            include: {
              files: {
                where: { isActive: true },
              },
            },
          },
        },
      },
      shipments: true,
      payments: true,
      licenses: true,
      user: true,
    },
  });

  if (!order) notFound();

  // Verify guest access token if present on the order
  const hasValidAccess = !order.accessToken || searchParams.access === order.accessToken;

  if (!hasValidAccess) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">
            Verifikasi Akses Pesanan
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Untuk menjaga keamanan lisensi dan file digital Anda, silakan verifikasi nomor pesanan{' '}
            <strong className="text-slate-900 dark:text-white">{order.orderNumber}</strong> menggunakan Email atau nomor WhatsApp Anda.
          </p>
          <Link
            href={`/cek-pesanan?order=${encodeURIComponent(order.orderNumber)}`}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
          >
            <span>Verifikasi &amp; Buka Pesanan</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  const isPaid =
    order.status === 'PAID' ||
    order.status === 'COMPLETED' ||
    order.status === 'PROCESSING' ||
    order.status === 'SHIPPED';
  const hasDigital = order.items.some((it) => it.productType === 'DIGITAL');
  const hasPhysical = order.items.some((it) => it.productType === 'PHYSICAL');
  const customerEmail = order.customerEmail || order.user?.email || '';
  const customerPhone = order.customerPhone || order.user?.phone || '';

  // Load safe PDF asset metadata for ordered products (never exposes originalStorageKey)
  const pdfAssetMap = new Map<string, { pageCount: number; conversionStatus: string }>();
  if (isPaid && hasDigital) {
    try {
      const productIds = order.items.map((it) => it.productId);
      if (productIds.length > 0) {
        const pdfRows = await neonQuery<any>(
          `SELECT "productId", "pageCount", "convertedPages", "conversionStatus"
           FROM "PdfAsset"
           WHERE "productId" = ANY($1::text[])`,
          [productIds]
        );
        for (const r of pdfRows) {
          pdfAssetMap.set(r.productId, {
            pageCount: r.pageCount || r.convertedPages || 0,
            conversionStatus: r.conversionStatus,
          });
        }
      }
    } catch (err) {
      console.warn('Order PDF asset meta check warning:', err);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Order Status Banner */}
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 text-center space-y-4">
        {isPaid ? (
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
            <CheckCircle2 className="h-10 w-10" />
          </div>
        ) : (
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-yellow-100 text-yellow-600 dark:bg-yellow-950 dark:text-yellow-400">
            <Clock className="h-10 w-10" />
          </div>
        )}

        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Nomor Pesanan: {order.orderNumber}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {isPaid ? 'Pembayaran Berhasil Dikonfirmasi!' : 'Menunggu Pembayaran'}
          </h1>
          <p className="text-xs text-slate-500">
            Dibuat pada {formatIndonesianDateTime(order.createdAt)}
          </p>
        </div>

        {/* Action Button if PENDING or PAID */}
        {!isPaid ? (
          <PaymentActionBox
            orderNumber={order.orderNumber}
            accessToken={order.accessToken}
            amount={order.totalAmount}
          />
        ) : (
          <div className="pt-2 space-y-3">
            {(customerEmail || customerPhone) && (
              <div className="mx-auto max-w-xl rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
                {customerEmail && (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span>Dikirim ke {customerEmail}</span>
                  </span>
                )}
                {customerPhone && (
                  <span className="inline-flex items-center gap-1.5">
                    <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>WhatsApp: {customerPhone}</span>
                  </span>
                )}
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/produk"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 transition-colors"
              >
                <span>Jelajahi Produk Lainnya</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/cek-pesanan"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-6 py-3 text-sm font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white transition-colors"
              >
                <span>Cek Pesanan Lain</span>
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Digital Downloads & License Keys (Visible when PAID) */}
      {isPaid && hasDigital && (
        <div className="mt-8 rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm dark:border-emerald-900/50 dark:bg-slate-900 space-y-5">
          <div className="flex items-center gap-2">
            <Download className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Unduhan Produk Digital &amp; License Key
            </h2>
          </div>

          {order.licenses.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-500">License Key Aktif:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {order.licenses.map((lic) => {
                  const matchedItem = order.items.find((it) => it.productId === lic.productId);
                  return (
                    <div
                      key={lic.id}
                      className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-900/40 dark:bg-emerald-950/20"
                    >
                      <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        {matchedItem?.productName || 'Produk Digital'}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        <Key className="h-3.5 w-3.5 shrink-0" />
                        <span>{lic.licenseKey}</span>
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-3">
            {order.items
              .filter((it) => it.productType === 'DIGITAL')
              .map((item) => {
                const files = item.product?.files || [];
                const pdfMeta = pdfAssetMap.get(item.productId);
                const productSlug = item.product?.slug || '';
                const accessParam = encodeURIComponent(order.accessToken || '');
                const orderParam = encodeURIComponent(order.orderNumber);
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50 space-y-3"
                  >
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {item.productName}
                    </p>
                    {pdfMeta && productSlug && (
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={`/api/pdf-reader/${encodeURIComponent(productSlug)}/download?order=${orderParam}&access=${accessParam}`}
                          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Unduh PDF Asli</span>
                        </a>
                        {pdfMeta.conversionStatus === 'COMPLETED' && pdfMeta.pageCount > 0 && (
                          <a
                            href={`/baca/${encodeURIComponent(productSlug)}?order=${orderParam}&access=${accessParam}`}
                            className="inline-flex items-center gap-2 rounded-xl border border-emerald-600 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 transition-colors"
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>Baca Online ({pdfMeta.pageCount} Hal.)</span>
                          </a>
                        )}
                      </div>
                    )}
                    {files.length === 0 && !pdfMeta ? (
                      <p className="text-xs text-slate-500">
                        File digital sedang disiapkan atau telah dikirimkan ke Email &amp; WhatsApp Anda.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {files.map((file) => {
                          const isDirectUrl = /^https?:\/\//i.test(file.driveFileId);
                          if (isDirectUrl) {
                            return (
                              <a
                                key={file.id}
                                href={file.driveFileId}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
                              >
                                <Download className="h-3.5 w-3.5" />
                                <span>
                                  Buka {file.fileName} {file.version ? `(v${file.version})` : ''}
                                </span>
                              </a>
                            );
                          }

                          const signedToken = createSignedDownloadToken(
                            {
                              userId: order.userId || null,
                              orderId: order.id,
                              fileId: file.id,
                              productId: item.productId,
                              expiresAt: Date.now() + 24 * 60 * 60 * 1000,
                            },
                            AUTH_SECRET
                          );
                          return (
                            <a
                              key={file.id}
                              href={`/api/downloads/${signedToken}`}
                              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>
                                Unduh {file.fileName} {file.version ? `(v${file.version})` : ''}
                              </span>
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Physical Shipment Info */}
      {hasPhysical && order.shipments.length > 0 && (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
          <div className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-amber-600" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Status Pengiriman Produk Fisik
            </h2>
          </div>
          {order.shipments.map((ship) => (
            <div key={ship.id} className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <p>
                Kurir: <strong>{ship.courier} ({ship.service})</strong> — Status:{' '}
                <strong className="text-emerald-600">{ship.status}</strong>
              </p>
              {ship.trackingNumber && (
                <p>
                  Nomor Resi: <strong className="font-mono">{ship.trackingNumber}</strong>
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Order Details & Summary */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Rincian Item Pesanan
        </h2>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {order.items.map((item) => (
            <div key={item.id} className="py-4 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-slate-900 dark:text-white text-sm">{item.productName}</p>
                <p className="text-slate-400 mt-0.5">
                  Tipe: {item.productType} | Qty: {item.quantity} × {formatRupiah(item.price)}
                </p>
              </div>
              <span className="font-bold text-slate-900 dark:text-white text-sm">
                {formatRupiah(item.subtotal)}
              </span>
            </div>
          ))}
        </div>

        {/* Total calculation breakdown */}
        <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2 text-xs">
          <div className="flex justify-between text-slate-500">
            <span>Subtotal</span>
            <span>{formatRupiah(order.subtotalAmount)}</span>
          </div>
          {order.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-600 font-semibold">
              <span>Diskon</span>
              <span>- {formatRupiah(order.discountAmount)}</span>
            </div>
          )}
          {order.shippingFee > 0 && (
            <div className="flex justify-between text-slate-500">
              <span>Ongkos Kirim</span>
              <span>{formatRupiah(order.shippingFee)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-100 dark:border-slate-800 pt-3 text-base font-black text-slate-900 dark:text-white">
            <span>Total</span>
            <span className="text-emerald-600">{formatRupiah(order.totalAmount)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
