'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Download, Package, Sparkles, ArrowUpDown, X } from 'lucide-react';

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
}

interface CatalogFilterBarProps {
  categories: CategoryItem[];
  currentType?: string;
  currentCat?: string;
  currentSort?: string;
  currentQuery?: string;
}

export function CatalogFilterBar({
  categories,
  currentType = '',
  currentCat = '',
  currentSort = '',
  currentQuery = '',
}: CatalogFilterBarProps) {
  const router = useRouter();

  const buildUrl = (next: { type?: string; cat?: string; sort?: string; q?: string }) => {
    const params = new URLSearchParams();
    const qVal = next.q !== undefined ? next.q : currentQuery;
    const typeVal = next.type !== undefined ? next.type : currentType;
    const catVal = next.cat !== undefined ? next.cat : currentCat;
    const sortVal = next.sort !== undefined ? next.sort : currentSort;

    if (qVal) params.set('q', qVal);
    if (typeVal) params.set('type', typeVal);
    if (catVal) params.set('cat', catVal);
    if (sortVal) params.set('sort', sortVal);

    const qs = params.toString();
    return qs ? `/produk?${qs}` : '/produk';
  };

  const hasActiveFilter = Boolean(currentType || currentCat || currentSort || currentQuery);

  return (
    <div className="space-y-3 pt-2">
      {/* Row 1: Type Pills + Sort Select */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => router.push(buildUrl({ type: '' }))}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all active:scale-95 ${
              !currentType
                ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-emerald-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Semua</span>
          </button>

          <button
            type="button"
            onClick={() => router.push(buildUrl({ type: currentType === 'DIGITAL' ? '' : 'DIGITAL' }))}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all active:scale-95 ${
              currentType === 'DIGITAL'
                ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-emerald-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            <Download className="h-3.5 w-3.5" />
            <span>Digital</span>
          </button>

          <button
            type="button"
            onClick={() => router.push(buildUrl({ type: currentType === 'PHYSICAL' ? '' : 'PHYSICAL' }))}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all active:scale-95 ${
              currentType === 'PHYSICAL'
                ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-emerald-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            <span>Fisik</span>
          </button>
        </div>

        {/* Auto-apply Sort + Reset */}
        <div className="flex items-center gap-2">
          <div className="relative flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
            <select
              value={currentSort}
              onChange={(e) => router.push(buildUrl({ sort: e.target.value }))}
              aria-label="Urutkan produk"
              className="h-9 rounded-full border border-slate-200 bg-white pl-8 pr-4 text-xs font-semibold text-slate-700 shadow-sm focus:border-emerald-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="">Terbaru</option>
              <option value="price_asc">Termurah</option>
              <option value="price_desc">Termahal</option>
            </select>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => router.push('/produk')}
              className="inline-flex h-9 items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Horizontal Category Chips */}
      {categories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => router.push(buildUrl({ cat: '' }))}
            className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-bold transition-all active:scale-95 ${
              !currentCat
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-300'
            }`}
          >
            Semua Kategori
          </button>
          {categories.map((c) => {
            const active = currentCat === c.slug;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => router.push(buildUrl({ cat: active ? '' : c.slug }))}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-bold transition-all active:scale-95 ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-300'
                }`}
              >
                {c.name}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
