import React from 'react';
import Link from 'next/link';
import { prisma } from '@ruang-digital/db';
import { formatRupiah, formatIndonesianDateTime } from '@ruang-digital/utils';
import { DollarSign, ShoppingCart, Users, Package, AlertTriangle, Eye, Globe } from 'lucide-react';

import { getAdminDashboardStats, neonQuery } from '@/lib/neon';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardOverview() {
  let totalRevenue = 0;
  let totalOrders = 0;
  let totalCustomers = 0;
  let digitalProductsCount = 0;
  let physicalProductsCount = 0;
  let lowStockProducts: any[] = [];
  let recentOrders: any[] = [];
  let todayVisitors = 0;
  let yesterdayVisitors = 0;
  let previousVisitors = 0;
  let totalUniqueVisitors = 0;
  let todayProductViews = 0;
  let yesterdayProductViews = 0;
  let previousProductViews = 0;
  let totalProductViews = 0;
  let topViewedProducts: any[] = [];
  let dailyHistory: { date: string; siteVisits: number; productViews: number }[] = [];

  try {
    const [
      revenueAggregate,
      orderCount,
      customerCount,
      digitalCount,
      physicalCount,
      lowStock,
      recent,
    ] = await Promise.all([
      prisma.order.aggregate({
        where: { status: { in: ['PAID', 'COMPLETED', 'PROCESSING', 'SHIPPED'] } },
        _sum: { totalAmount: true },
      }),
      prisma.order.count(),
      prisma.order.groupBy({
        by: ['customerEmail'],
        where: { customerEmail: { not: '' } },
      }),
      prisma.product.count({ where: { type: 'DIGITAL' } }),
      prisma.product.count({ where: { type: 'PHYSICAL' } }),
      prisma.product.findMany({
        where: { type: 'PHYSICAL', stock: { lte: 10 } },
        take: 5,
      }),
      prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { user: true, items: true },
      }),
    ]);

    totalRevenue = revenueAggregate._sum.totalAmount || 0;
    totalOrders = orderCount;
    totalCustomers = customerCount.length;
    digitalProductsCount = digitalCount;
    physicalProductsCount = physicalCount;
    lowStockProducts = lowStock;
    recentOrders = recent;
  } catch (err) {
    console.warn('Prisma admin stats error, falling back to Neon HTTP:', err);
    try {
      const stats = await getAdminDashboardStats();
      totalRevenue = stats.totalRevenue;
      totalOrders = stats.totalOrders;
      totalCustomers = stats.totalCustomers;
      digitalProductsCount = stats.digitalProductsCount;
      physicalProductsCount = stats.physicalProductsCount;
      lowStockProducts = stats.lowStockProducts;
      recentOrders = stats.recentOrders;
    } catch (neonErr) {
      console.error('Neon stats error:', neonErr);
    }
  }

  // Load anonymous visitor & product view analytics (Today, Yesterday, Previous)
  try {
    const nowWibMs = Date.now() + 7 * 60 * 60 * 1000;
    const todayWib = new Date(nowWibMs).toISOString().slice(0, 10);
    const yesterdayWib = new Date(nowWibMs - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const sevenDaysAgoWib = new Date(nowWibMs - 6 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const [siteBreakdown, totalVisRows, prodBreakdown, totalViewRows, topProdRows, siteHistoryRows, prodHistoryRows] =
      await Promise.all([
        neonQuery<{ today: number; yesterday: number; previous: number }>(
          `SELECT
            COUNT(*) FILTER (WHERE "visitDate" = $1)::int as today,
            COUNT(*) FILTER (WHERE "visitDate" = $2)::int as yesterday,
            COUNT(*) FILTER (WHERE "visitDate" < $2)::int as previous
           FROM "SiteVisit"`,
          [todayWib, yesterdayWib]
        ),
        neonQuery<{ count: number }>('SELECT count(DISTINCT "visitorId")::int as count FROM "SiteVisit"'),
        neonQuery<{ today: number; yesterday: number; previous: number }>(
          `SELECT
            COUNT(*) FILTER (WHERE "viewDate" = $1)::int as today,
            COUNT(*) FILTER (WHERE "viewDate" = $2)::int as yesterday,
            COUNT(*) FILTER (WHERE "viewDate" < $2)::int as previous
           FROM "ProductView"`,
          [todayWib, yesterdayWib]
        ),
        neonQuery<{ total: number }>('SELECT COALESCE(SUM("viewCount"), 0)::int as total FROM "Product"'),
        neonQuery<any>(
          `SELECT p.id, p.name, p.slug, COALESCE(p."viewCount", 0)::int as "viewCount",
            (SELECT COUNT(*)::int FROM "ProductView" pv WHERE pv."productId" = p.id AND pv."viewDate" = $1) as "todayViews",
            (SELECT COUNT(*)::int FROM "ProductView" pv WHERE pv."productId" = p.id AND pv."viewDate" = $2) as "yesterdayViews"
           FROM "Product" p
           WHERE p.status = 'ACTIVE'
           ORDER BY COALESCE(p."viewCount", 0) DESC, p."createdAt" DESC
           LIMIT 5`,
          [todayWib, yesterdayWib]
        ),
        neonQuery<{ date: string; count: number }>(
          `SELECT "visitDate" as date, COUNT(*)::int as count
           FROM "SiteVisit"
           WHERE "visitDate" >= $1
           GROUP BY "visitDate"
           ORDER BY "visitDate" DESC`,
          [sevenDaysAgoWib]
        ),
        neonQuery<{ date: string; count: number }>(
          `SELECT "viewDate" as date, COUNT(*)::int as count
           FROM "ProductView"
           WHERE "viewDate" >= $1
           GROUP BY "viewDate"
           ORDER BY "viewDate" DESC`,
          [sevenDaysAgoWib]
        ),
      ]);

    todayVisitors = siteBreakdown[0]?.today || 0;
    yesterdayVisitors = siteBreakdown[0]?.yesterday || 0;
    previousVisitors = siteBreakdown[0]?.previous || 0;
    totalUniqueVisitors = totalVisRows[0]?.count || 0;

    todayProductViews = prodBreakdown[0]?.today || 0;
    yesterdayProductViews = prodBreakdown[0]?.yesterday || 0;
    previousProductViews = prodBreakdown[0]?.previous || 0;
    totalProductViews = totalViewRows[0]?.total || 0;
    topViewedProducts = topProdRows || [];

    const siteMap = new Map(siteHistoryRows.map((r) => [r.date, r.count]));
    const prodMap = new Map(prodHistoryRows.map((r) => [r.date, r.count]));
    const dates: string[] = [];
    for (let i = 0; i < 7; i++) {
      dates.push(new Date(nowWibMs - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
    }
    dailyHistory = dates.map((d) => ({
      date: d,
      siteVisits: siteMap.get(d) || 0,
      productViews: prodMap.get(d) || 0,
    }));
  } catch (analyticsErr) {
    console.warn('Admin analytics query warning:', analyticsErr);
  }

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">Dashboard Operasional</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Pantau metrik penjualan, performa order digital & logistik pesanan fisik.
        </p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {/* Total Omset */}
        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 p-4 md:p-5 space-y-2 md:space-y-3 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] md:text-xs font-semibold">Total Pendapatan</span>
            <DollarSign className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">{formatRupiah(totalRevenue)}</p>
          <p className="text-[10px] md:text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">✓ Dari pesanan berstatus lunas</p>
        </div>

        {/* Total Orders */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 p-4 md:p-5 space-y-2 md:space-y-3 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] md:text-xs font-semibold">Total Pesanan</span>
            <ShoppingCart className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">{totalOrders}</p>
          <p className="text-[10px] md:text-[11px] text-slate-500 dark:text-slate-400">Keseluruhan transaksi</p>
        </div>

        {/* Total Customers */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 p-4 md:p-5 space-y-2 md:space-y-3 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] md:text-xs font-semibold">Pembeli Unik</span>
            <Users className="h-4 w-4 text-purple-600 dark:text-purple-400" />
          </div>
          <p className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">{totalCustomers}</p>
          <p className="text-[10px] md:text-[11px] text-slate-500 dark:text-slate-400">Berdasarkan checkout pesanan</p>
        </div>

        {/* Catalog Breakdown */}
        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 p-4 md:p-5 space-y-2 md:space-y-3 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] md:text-xs font-semibold">Katalog Produk</span>
            <Package className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-indigo-600 dark:text-indigo-400 font-bold">
              {digitalProductsCount} Digital
            </span>
            <span className="text-slate-300 dark:text-slate-600">|</span>
            <span className="text-xs text-amber-600 dark:text-amber-400 font-bold">
              {physicalProductsCount} Fisik
            </span>
          </div>
          <p className="text-[10px] md:text-[11px] text-slate-500 dark:text-slate-400">Satu sistem katalog terpadu</p>
        </div>
      </div>

      {/* Visitor & Product View Analytics Row (Today, Yesterday, Previous) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6">
        {/* Website Visitors Breakdown */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-4 md:p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs md:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="h-4 w-4 text-emerald-600" />
              <span>Pengunjung Website</span>
            </h2>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Total Unik: <strong className="text-slate-900 dark:text-white">{totalUniqueVisitors}</strong>
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20">
              <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">Hari Ini</p>
              <p className="text-lg md:text-2xl font-black text-slate-900 dark:text-white mt-0.5">{todayVisitors}</p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50">
              <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Kemarin</p>
              <p className="text-lg md:text-2xl font-black text-slate-900 dark:text-white mt-0.5">{yesterdayVisitors}</p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50">
              <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Sebelumnya</p>
              <p className="text-lg md:text-2xl font-black text-slate-900 dark:text-white mt-0.5">{previousVisitors}</p>
            </div>
          </div>
        </div>

        {/* Product Views Breakdown */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-4 md:p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs md:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Eye className="h-4 w-4 text-indigo-600" />
              <span>Produk Dilihat</span>
            </h2>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Total: <strong className="text-slate-900 dark:text-white">{totalProductViews} views</strong>
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/50 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/20">
              <p className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-400">Hari Ini</p>
              <p className="text-lg md:text-2xl font-black text-slate-900 dark:text-white mt-0.5">{todayProductViews}</p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50">
              <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Kemarin</p>
              <p className="text-lg md:text-2xl font-black text-slate-900 dark:text-white mt-0.5">{yesterdayProductViews}</p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50">
              <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Sebelumnya</p>
              <p className="text-lg md:text-2xl font-black text-slate-900 dark:text-white mt-0.5">{previousProductViews}</p>
            </div>
          </div>
        </div>

        {/* Top Viewed Products + 7-Day Daily Trend */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 md:p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs md:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Eye className="h-4 w-4 text-emerald-600" />
              <span>Produk Paling Banyak Dilihat</span>
            </h2>
            <Link href="/admin/products" className="text-[11px] font-semibold text-emerald-600 hover:underline">
              Lihat Semua →
            </Link>
          </div>
          {topViewedProducts.length === 0 ? (
            <p className="text-xs text-slate-400">Belum ada data view produk.</p>
          ) : (
            <div className="space-y-2">
              {topViewedProducts.map((tp: any) => (
                <div
                  key={tp.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[240px] sm:max-w-xs">
                    {tp.name}
                  </span>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold">
                    <span className="rounded-md bg-white px-2 py-0.5 text-slate-600 border border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700">
                      Hari ini: {tp.todayViews || 0}
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 text-slate-600 border border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700">
                      Kemarin: {tp.yesterdayViews || 0}
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                      Total: {tp.viewCount}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 7-Day Daily Trend */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 md:p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
          <h2 className="text-xs md:text-sm font-bold text-slate-900 dark:text-white">
            Riwayat 7 Hari Terakhir (WIB)
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {dailyHistory.map((d, idx) => (
              <div key={d.date} className="flex items-center justify-between py-2">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {idx === 0 ? `${d.date} (Hari Ini)` : idx === 1 ? `${d.date} (Kemarin)` : d.date}
                </span>
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="text-emerald-600 font-bold">{d.siteVisits} web</span>
                  <span className="text-indigo-600 font-bold">{d.productViews} produk</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Two Columns: Recent Orders & Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
        {/* Recent Orders */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 p-4 md:p-6 space-y-4 transition-colors">
          <div className="flex items-center justify-between">
            <h2 className="text-sm md:text-base font-bold text-slate-900 dark:text-white">Pesanan Masuk Terkini</h2>
            <Link href="/admin/orders" className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
              Kelola Semua →
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">Belum ada pesanan masuk.</p>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {recentOrders.map((ord: any) => (
                  <div key={ord.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900 dark:text-white">{ord.orderNumber}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            ['PAID', 'COMPLETED'].includes(ord.status)
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-800'
                              : 'bg-yellow-50 text-yellow-700 border border-yellow-200 dark:bg-yellow-950 dark:text-yellow-400 dark:border-yellow-800'
                          }`}
                        >
                          {ord.status}
                        </span>
                      </div>
                      <p className="text-slate-500 dark:text-slate-400 mt-1">
                        {ord.customerName || ord.user?.name || 'Pembeli Tamu'} ({ord.customerEmail || ord.user?.email || '-'}) • {formatIndonesianDateTime(ord.createdAt)}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-slate-900 dark:text-white text-sm">{formatRupiah(ord.totalAmount)}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Mobile Card View */}
              <div className="md:hidden space-y-3">
                {recentOrders.map((ord: any) => (
                  <div key={ord.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2 dark:border-slate-800 dark:bg-slate-950/50">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">{ord.orderNumber}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          ['PAID', 'COMPLETED'].includes(ord.status)
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-800'
                            : 'bg-yellow-50 text-yellow-700 border border-yellow-200 dark:bg-yellow-950 dark:text-yellow-400 dark:border-yellow-800'
                        }`}
                      >
                        {ord.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate mr-2">{ord.customerName || ord.user?.name || 'Pembeli Tamu'}</span>
                      <span className="text-sm font-bold text-slate-900 dark:text-white shrink-0">{formatRupiah(ord.totalAmount)}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500">{formatIndonesianDateTime(ord.createdAt)}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Low Stock Alerts */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 p-4 md:p-6 space-y-4 transition-colors">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-sm">
            <AlertTriangle className="h-4 w-4" />
            <span>Peringatan Stok Rendah</span>
          </div>

          {lowStockProducts.length === 0 ? (
            <p className="text-xs text-slate-400 dark:text-slate-500">Semua produk fisik memiliki stok aman ({'>'} 10 unit).</p>
          ) : (
            <div className="space-y-3">
              {lowStockProducts.map((p: any) => (
                <div key={p.id} className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span className="text-slate-800 dark:text-slate-200 truncate pr-2">{p.name}</span>
                  <span className="rounded bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950 dark:border-rose-800 dark:text-rose-400 px-2 py-0.5 font-bold shrink-0">
                    Sisa {p.stock}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
