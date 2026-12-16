'use client';

import React, { useState } from 'react';
import { Download, Package, ChevronLeft, ChevronRight, ZoomIn, X } from 'lucide-react';

interface ProductImageGalleryProps {
  featuredImage: string;
  images?: { id?: string; url: string; altText?: string | null }[];
  productName: string;
  isDigital: boolean;
}

export function ProductImageGallery({
  featuredImage,
  images = [],
  productName,
  isDigital,
}: ProductImageGalleryProps) {
  const fallback = isDigital
    ? 'https://images.unsplash.com/photo-1556742049-0a67c5574f73?w=800&auto=format&fit=crop&q=80'
    : 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80';

  // Gabungkan featuredImage dan images tanpa duplikat
  const allImageUrls: string[] = [];
  if (featuredImage && !featuredImage.includes('/uploads/product-')) {
    allImageUrls.push(featuredImage);
  }
  if (images && images.length > 0) {
    for (const img of images) {
      if (img.url && !img.url.includes('/uploads/product-') && !allImageUrls.includes(img.url)) {
        allImageUrls.push(img.url);
      }
    }
  }

  // Jika tidak ada gambar sama sekali
  if (allImageUrls.length === 0) {
    allImageUrls.push(fallback);
  }

  const [activeIndex, setActiveIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveIndex((prev) => (prev === 0 ? allImageUrls.length - 1 : prev - 1));
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveIndex((prev) => (prev === allImageUrls.length - 1 ? 0 : prev + 1));
  };

  const rawImage = allImageUrls[activeIndex] || allImageUrls[0];
  const currentImage = brokenImages[rawImage] ? fallback : rawImage;

  return (
    <div className="space-y-3 select-none">
      {/* Main Image Container */}
      <div
        onClick={() => setIsZoomed(true)}
        className="group relative flex w-full cursor-zoom-in items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900 shadow-sm"
      >
        <img
          src={currentImage}
          alt={`${productName} - Foto ${activeIndex + 1}`}
          onError={() => {
            setBrokenImages((prev) => ({ ...prev, [rawImage]: true }));
          }}
          className="w-full h-auto max-h-[520px] object-contain mx-auto block transition-transform duration-500 ease-out group-hover:scale-[1.02]"
        />

        {/* Tipe Badge (Digital / Fisik) */}
        <div className="absolute top-4 left-4 z-10">
          {isDigital ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600/90 backdrop-blur-md px-3 py-1 text-xs font-bold text-white shadow-sm border border-indigo-400/30">
              <Download className="h-3.5 w-3.5" /> Produk Digital
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-600/90 backdrop-blur-md px-3 py-1 text-xs font-bold text-white shadow-sm border border-amber-400/30">
              <Package className="h-3.5 w-3.5" /> Produk Fisik
            </span>
          )}
        </div>

        {/* Counter Badge */}
        {allImageUrls.length > 1 && (
          <div className="absolute top-4 right-4 z-10 rounded-full bg-black/60 backdrop-blur-md px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
            {activeIndex + 1} / {allImageUrls.length}
          </div>
        )}

        {/* Zoom Hint Icon */}
        <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5 rounded-lg bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
          <ZoomIn className="h-3.5 w-3.5" />
          <span>Lihat Penuh</span>
        </div>

        {/* Navigation Arrows */}
        {allImageUrls.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              className="absolute left-3 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md opacity-0 group-hover:opacity-100 hover:bg-black/70 transition-all"
              aria-label="Foto Sebelumnya"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md opacity-0 group-hover:opacity-100 hover:bg-black/70 transition-all"
              aria-label="Foto Selanjutnya"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnails Row */}
      {allImageUrls.length > 1 && (
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-thin">
          {allImageUrls.map((url, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  setIsZoomed(false);
                }}
                className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                  isActive
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-md scale-105'
                    : 'border-slate-200 opacity-60 hover:opacity-100 hover:border-slate-400 dark:border-slate-800'
                }`}
              >
                <img
                  src={brokenImages[url] ? fallback : url}
                  alt={`Thumbnail ${idx + 1}`}
                  onError={() => {
                    setBrokenImages((prev) => ({ ...prev, [url]: true }));
                  }}
                  className="h-full w-full object-contain bg-slate-100 dark:bg-slate-800"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Fullscreen Lightbox Modal (Original Uncropped Size) */}
      {isZoomed && (
        <div
          onClick={() => setIsZoomed(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setIsZoomed(false)}
            aria-label="Tutup pratinjau"
            className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>

          {allImageUrls.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Foto Sebelumnya"
                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Foto Selanjutnya"
                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] max-w-[95vw] flex-col items-center justify-center"
          >
            <img
              src={currentImage}
              alt={`${productName} - Ukuran Asli`}
              className="max-h-[85vh] max-w-full w-auto h-auto rounded-xl object-contain shadow-2xl"
            />
            {allImageUrls.length > 1 && (
              <span className="mt-3 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                {activeIndex + 1} / {allImageUrls.length}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
