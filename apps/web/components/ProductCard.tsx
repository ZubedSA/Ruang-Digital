'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShoppingCart, Download, Package, Heart, Check } from 'lucide-react';
import { formatRupiah } from '@ruang-digital/utils';
import { useCart } from './CartContext';
import { ShareProductButton } from './ShareProductButton';

export interface ProductCardData {
  id: string;
  name: string;
  slug: string;
  type: 'DIGITAL' | 'PHYSICAL';
  basePrice: number;
  discountPrice?: number | null;
  featuredImage: string;
  category?: { name: string } | null;
  shortDescription?: string | null;
}

const WISHLIST_STORAGE_KEY = 'rd_wishlist';

export function ProductCard({ product }: { product: ProductCardData }) {
  const { addItem } = useCart();
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const effectivePrice = product.discountPrice ?? product.basePrice;
  const hasDiscount = Boolean(product.discountPrice && product.discountPrice < product.basePrice);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(WISHLIST_STORAGE_KEY) || '[]');
      if (Array.isArray(saved)) {
        setIsWishlisted(saved.includes(product.id));
      }
    } catch {
      // ignore storage errors
    }
  }, [product.id]);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    addItem({
      productId: product.id,
      variantId: null,
      name: product.name,
      slug: product.slug,
      price: effectivePrice,
      image: product.featuredImage,
      type: product.type,
      quantity: 1,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const saved: string[] = JSON.parse(localStorage.getItem(WISHLIST_STORAGE_KEY) || '[]');
      const next = saved.includes(product.id)
        ? saved.filter((id) => id !== product.id)
        : [...saved, product.id];
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(next));
      setIsWishlisted(!isWishlisted);
    } catch {
      setIsWishlisted(!isWishlisted);
    }
  };

  const defaultPlaceholder =
    product.type === 'DIGITAL'
      ? 'https://images.unsplash.com/photo-1556742049-0a67c5574f73?w=800&auto=format&fit=crop&q=80'
      : 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80';

  const [imgSrc, setImgSrc] = useState(
    product.featuredImage && !product.featuredImage.includes('/uploads/product-')
      ? product.featuredImage
      : defaultPlaceholder
  );

  return (
    <div className="group relative flex flex-col rounded-2xl border border-slate-200/75 bg-white shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/40 hover:shadow-[0_12px_28px_-8px_rgba(15,23,42,0.12)] dark:border-white/[0.08] dark:bg-[#0D1410]/90 dark:backdrop-blur-md dark:shadow-[0_8px_24px_rgba(0,0,0,0.35)] dark:hover:border-emerald-500/45 dark:hover:shadow-[0_14px_34px_-10px_rgba(22,150,30,0.28)] overflow-hidden">
      {/* Product Image & Badges */}
      <Link
        href={`/produk/${product.slug}`}
        className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-slate-50/90 p-2 dark:bg-[#070B09]/80"
      >
        <img
          src={imgSrc}
          alt={product.name}
          onError={() => setImgSrc(defaultPlaceholder)}
          className="max-h-full max-w-full w-auto h-auto rounded-lg object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          loading="lazy"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/25 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        {/* Type Badge */}
        <div className="absolute top-2.5 left-2.5 flex gap-1">
          {product.type === 'DIGITAL' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/75 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md">
              <Download className="h-2.5 w-2.5 text-emerald-400" /> Digital
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-600/85 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md">
              <Package className="h-2.5 w-2.5" /> Fisik
            </span>
          )}
        </div>

        {hasDiscount && (
          <div className="absolute top-2.5 right-2.5 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
            -{Math.round(((product.basePrice - product.discountPrice!) / product.basePrice) * 100)}%
          </div>
        )}

        {/* Wishlist & Share Buttons Overlay */}
        <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
          <ShareProductButton
            productName={product.name}
            productSlug={product.slug}
            price={effectivePrice}
            variant="icon"
          />
          <button
            type="button"
            onClick={handleWishlistToggle}
            className={`flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full backdrop-blur-md shadow-sm transition-all active:scale-90 ${isWishlisted
                ? 'bg-rose-500 text-white'
                : 'bg-white/85 text-slate-700 hover:bg-white hover:text-rose-500 dark:bg-slate-900/85 dark:text-slate-300'
              }`}
            title={isWishlisted ? 'Hapus dari Favorit' : 'Simpan ke Favorit'}
          >
            <Heart className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${isWishlisted ? 'fill-current text-white' : ''}`} />
          </button>
        </div>
      </Link>

      {/* Content */}
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        {product.category && (
          <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            {product.category.name}
          </span>
        )}

        <Link href={`/produk/${product.slug}`} className="mt-1">
          <h3 className="break-words text-[13px] sm:text-sm font-bold leading-snug text-slate-900 transition-colors group-hover:text-emerald-600 dark:text-white">
            {product.name}
          </h3>
        </Link>

        {product.shortDescription && (
          <p className="mt-1 hidden sm:line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {product.shortDescription}
          </p>
        )}

        {/* Pricing & Cart Action */}
        <div className="mt-auto pt-3 flex items-end justify-between gap-2 border-t border-slate-100/80 dark:border-slate-800/80">
          <div className="flex flex-col min-w-0">
            {hasDiscount && (
              <span className="text-[10px] sm:text-xs text-slate-400 line-through leading-tight">
                {formatRupiah(product.basePrice)}
              </span>
            )}
            <span className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
              {formatRupiah(effectivePrice)}
            </span>
          </div>

          <button
            type="button"
            onClick={handleQuickAdd}
            className={`flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl transition-all active:scale-90 ${justAdded
                ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30'
                : 'bg-slate-100 text-slate-700 hover:bg-emerald-600 hover:text-white dark:bg-white/[0.07] dark:text-slate-200 dark:hover:bg-emerald-500'
              }`}
            title="Tambah ke Keranjang"
          >
            {justAdded ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
