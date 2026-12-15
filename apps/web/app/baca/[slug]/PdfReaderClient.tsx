'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/components/CartContext';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  ShoppingCart,
  Download,
  Loader2,
  AlertCircle,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { formatRupiah } from '@ruang-digital/utils';

interface PdfReaderClientProps {
  productId: string;
  productName: string;
  productSlug: string;
  featuredImage?: string;
  effectivePrice: number;
  pageCount: number;
  downloadUrl?: string | null;
}

export function PdfReaderClient({
  productId,
  productName,
  productSlug,
  featuredImage = '',
  effectivePrice,
  pageCount,
  downloadUrl,
}: PdfReaderClientProps) {
  const router = useRouter();
  const { addItem } = useCart();
  const storageKey = `rd_pdf_page_${productSlug}`;
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [jumpInput, setJumpInput] = useState('1');
  const [zoom, setZoom] = useState(100);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isBlurred, setIsBlurred] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const isPaidBuyer = Boolean(downloadUrl);

  // Restore last read page from localStorage
  useEffect(() => {
    try {
      const saved = parseInt(localStorage.getItem(storageKey) || '1', 10);
      if (saved >= 1 && saved <= pageCount) {
        setCurrentPage(saved);
        setJumpInput(String(saved));
      }
    } catch {
      // ignore storage errors
    }
  }, [storageKey, pageCount]);

  // Render current page onto <canvas> with tiled diagonal watermark baked into pixels
  useEffect(() => {
    let cancelled = false;
    setJumpInput(String(currentPage));
    setIsLoading(true);
    setLoadError(false);

    try {
      localStorage.setItem(storageKey, String(currentPage));
    } catch {
      // ignore storage errors
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = `/api/pdf-reader/${encodeURIComponent(productSlug)}/page/${currentPage}`;

    img.onload = () => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) {
        setIsLoading(false);
        return;
      }

      canvas.width = img.naturalWidth || 1000;
      canvas.height = img.naturalHeight || 1400;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setIsLoading(false);
        return;
      }

      // Draw PDF page
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // Bake tiled diagonal watermark across the entire canvas for free readers
      // (Cannot be cropped out and cannot be removed via DevTools HTML inspection)
      if (!isPaidBuyer) {
        ctx.save();
        const fontSize = Math.max(20, Math.round(canvas.width / 34));
        ctx.font = `700 ${fontSize}px "Open Sans", Arial, sans-serif`;
        ctx.fillStyle = 'rgba(16, 118, 25, 0.14)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const stepX = Math.max(260, Math.round(canvas.width * 0.34));
        const stepY = Math.max(190, Math.round(canvas.height * 0.18));
        const label = 'RUANG DIGITAL • PREVIEW GRATIS';

        for (let y = -canvas.height * 0.5; y < canvas.height * 1.5; y += stepY) {
          for (let x = -canvas.width * 0.5; x < canvas.width * 1.5; x += stepX) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate((-28 * Math.PI) / 180);
            ctx.fillText(label, 0, 0);
            ctx.restore();
          }
        }
        ctx.restore();
      }

      setIsLoading(false);
    };

    img.onerror = () => {
      if (cancelled) return;
      setIsLoading(false);
      setLoadError(true);
    };

    // Gently preload the next page only (lazy loading)
    if (currentPage < pageCount) {
      const preload = new Image();
      preload.src = `/api/pdf-reader/${encodeURIComponent(productSlug)}/page/${currentPage + 1}`;
    }

    const handleBuyPdf = () => {
    addItem({
      productId,
      variantId: null,
      name: productName,
      slug: productSlug,
      price: effectivePrice,
      image: featuredImage,
      type: 'DIGITAL',
      quantity: 1,
    });
    router.push('/checkout');
  };

  return () => {
      cancelled = true;
    };
  }, [currentPage, pageCount, productSlug, storageKey, isPaidBuyer, reloadTick]);

  // Keyboard navigation + anti-save/print/PrintScreen shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();

      // Block Save (Ctrl+S), Print (Ctrl+P), View Source (Ctrl+U)
      if ((e.ctrlKey || e.metaKey) && (key === 's' || key === 'p' || key === 'u')) {
        e.preventDefault();
        return;
      }

      // Detect PrintScreen key and blur briefly
      if (e.key === 'PrintScreen') {
        setIsBlurred(true);
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText('').catch(() => {});
        }
        setTimeout(() => setIsBlurred(false), 2500);
        return;
      }

      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        setCurrentPage((p) => Math.min(pageCount, p + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        setCurrentPage((p) => Math.max(1, p - 1));
      } else if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.min(250, z + 25));
      } else if (e.key === '-') {
        setZoom((z) => Math.max(50, z - 25));
      }
    };

    const onVisibilityOrBlur = () => {
      if (document.hidden) {
        setIsBlurred(true);
      } else {
        setIsBlurred(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('visibilitychange', onVisibilityOrBlur);
    const handleBuyPdf = () => {
    addItem({
      productId,
      variantId: null,
      name: productName,
      slug: productSlug,
      price: effectivePrice,
      image: featuredImage,
      type: 'DIGITAL',
      quantity: 1,
    });
    router.push('/checkout');
  };

  return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', onVisibilityOrBlur);
    };
  }, [pageCount]);

  // Fullscreen change listener
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    const handleBuyPdf = () => {
    addItem({
      productId,
      variantId: null,
      name: productName,
      slug: productSlug,
      price: effectivePrice,
      image: featuredImage,
      type: 'DIGITAL',
      quantity: 1,
    });
    router.push('/checkout');
  };

  return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore unsupported fullscreen API
    }
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseInt(jumpInput, 10);
    if (!Number.isNaN(target)) {
      const clamped = Math.max(1, Math.min(pageCount, target));
      setCurrentPage(clamped);
      setJumpInput(String(clamped));
    }
  };

  const handleBuyPdf = () => {
    addItem({
      productId,
      variantId: null,
      name: productName,
      slug: productSlug,
      price: effectivePrice,
      image: featuredImage,
      type: 'DIGITAL',
      quantity: 1,
    });
    router.push('/checkout');
  };

  return (
    <div
      ref={containerRef}
      onContextMenu={(e) => e.preventDefault()}
      className="flex min-h-screen flex-col bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100 select-none"
    >
      {/* Top Reader Toolbar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 sm:px-5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 print:hidden">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href={`/produk/${productSlug}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            title="Kembali ke Detail Produk"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              {productName}
            </h1>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              {isPaidBuyer ? 'Akses Penuh' : 'Mode Baca Gratis'} • Hal. {currentPage} / {pageCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleFullscreen}
            className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          {downloadUrl ? (
            <a
              href={downloadUrl}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Unduh PDF Asli</span>
              <span className="sm:hidden">Unduh</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={handleBuyPdf}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700 active:scale-95 transition-all"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Beli PDF ({formatRupiah(effectivePrice)})</span>
              <span className="sm:hidden">Beli</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Page Viewport (hidden on print) */}
      <main className="flex-1 overflow-auto px-2 py-4 sm:px-6 sm:py-6 flex flex-col items-center print:hidden">
        <div className="relative flex min-h-[60vh] w-full flex-col items-center justify-start">
          {isLoading && !loadError && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
              <span>Memuat halaman {currentPage}...</span>
            </div>
          )}

          {isBlurred && (
            <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-2 bg-slate-950/95 text-white text-center px-6">
              <ShieldAlert className="h-10 w-10 text-emerald-400" />
              <p className="text-sm font-bold">Konten Dilindungi</p>
              <p className="text-xs text-slate-300 max-w-sm">
                Beli produk ini untuk mendapatkan akses unduhan file PDF asli yang bersih tanpa watermark.
              </p>
            </div>
          )}

          {loadError ? (
            <div className="my-12 flex flex-col items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
              <AlertCircle className="h-7 w-7" />
              <p className="font-semibold">Gagal memuat halaman {currentPage}.</p>
              <button
                type="button"
                onClick={() => setReloadTick((t) => t + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 font-bold text-white hover:bg-rose-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Coba Lagi</span>
              </button>
            </div>
          ) : (
            <div
              className="mx-auto transition-all duration-150"
              style={{ width: `${zoom}%`, maxWidth: zoom <= 100 ? '860px' : 'none' }}
            >
              <canvas
                ref={canvasRef}
                className={`mx-auto h-auto w-full rounded-lg bg-white shadow-md transition-opacity duration-200 ${
                  isLoading ? 'opacity-20' : 'opacity-100'
                }`}
              />
            </div>
          )}
        </div>
      </main>

      {/* Bottom Controls Bar */}
      <footer className="sticky bottom-0 z-30 border-t border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 print:hidden">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2">
          {/* Prev / Next + Jump to Page */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Prev</span>
            </button>

            <form onSubmit={handleJumpSubmit} className="flex items-center gap-1.5 text-xs font-semibold">
              <input
                type="number"
                min={1}
                max={pageCount}
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                onBlur={handleJumpSubmit}
                aria-label="Loncat ke halaman"
                className="h-9 w-14 rounded-xl border border-slate-200 bg-slate-50 text-center text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <span className="text-slate-500 dark:text-slate-400">/ {pageCount}</span>
            </form>

            <button
              type="button"
              disabled={currentPage >= pageCount}
              onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Zoom Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(50, z - 25))}
              disabled={zoom <= 50}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              title="Perkecil"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(100)}
              className="h-9 min-w-[52px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              title="Reset Zoom"
            >
              {zoom}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(250, z + 25))}
              disabled={zoom >= 250}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              title="Perbesar"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="flex sm:hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
