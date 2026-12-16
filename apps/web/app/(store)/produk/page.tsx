import React from 'react';
import { prisma } from '@/lib/db';
import { getStoreCategories, getStoreCatalogProducts } from '@/lib/neon';
import { ProductCard } from '@/components/ProductCard';
import { CatalogFilterBar } from './CatalogFilterBar';
import { Search } from 'lucide-react';

interface SearchParamsProps {
  searchParams: {
    q?: string;
    cat?: string;
    type?: string;
    sort?: string;
  };
}

export const dynamic = 'force-dynamic';

export default async function ProductsCatalogPage({ searchParams }: SearchParamsProps) {
  const { q, cat, type, sort } = searchParams;

  let whereClause: any = {
    status: 'ACTIVE',
  };

  if (q) {
    whereClause.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
    ];
  }

  if (cat) {
    whereClause.category = {
      slug: cat,
    };
  }

  if (type === 'DIGITAL' || type === 'PHYSICAL') {
    whereClause.type = type;
  }

  let orderBy: any = { createdAt: 'desc' };
  if (sort === 'price_asc') {
    orderBy = { basePrice: 'asc' };
  } else if (sort === 'price_desc') {
    orderBy = { basePrice: 'desc' };
  }

  let products: any[] = [];
  let categories: any[] = [];

  try {
    categories = await prisma.category.findMany({ where: { isActive: true } });
    products = await prisma.product.findMany({
      where: whereClause,
      include: { category: true },
      orderBy,
    });
  } catch (err) {
    console.warn('Prisma catalog query failed in runtime, using Neon HTTP fallback:', err);
    try {
      const [neonCats, neonProds] = await Promise.all([
        getStoreCategories(50),
        getStoreCatalogProducts({ q, cat, type, sort }),
      ]);
      categories = neonCats;
      products = neonProds;
    } catch (neonErr) {
      console.error('Neon HTTP catalog query error:', neonErr);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header & Title */}
      <div className="animate-fade-up space-y-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Katalog Produk Ruang Digital
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {products.length} produk ditemukan
            {q && <span> untuk pencarian &ldquo;{q}&rdquo;</span>}
          </p>
        </div>

        <CatalogFilterBar
          categories={categories}
          currentType={type || ''}
          currentCat={cat || ''}
          currentSort={sort || ''}
          currentQuery={q || ''}
        />
      </div>

      {/* Product List */}
      <div className="mt-8">
        {products.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 py-16 text-center dark:border-slate-800">
            <Search className="h-10 w-10 text-slate-400 mb-3" />
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
              Produk Tidak Ditemukan
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mt-1">
              Tidak ada produk yang cocok dengan kriteria pencarian atau filter yang Anda pilih. Silakan gunakan kata kunci lain.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
