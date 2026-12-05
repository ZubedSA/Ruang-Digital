'use client';

import React, { useState } from 'react';
import { Share2, Copy, Check, MessageCircle, Send } from 'lucide-react';
import { formatRupiah } from '@ruang-digital/utils';

interface ShareProductButtonProps {
  productName: string;
  productSlug: string;
  price: number;
  variant?: 'full' | 'icon';
}

export function ShareProductButton({
  productName,
  productSlug,
  price,
  variant = 'full',
}: ShareProductButtonProps) {
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const getProductUrl = () => {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/produk/${productSlug}`;
    }
    return `/produk/${productSlug}`;
  };

  const getShareText = () =>
    `Cek *${productName}* (${formatRupiah(price)}) di Ruang Digital!`;

  const handleNativeShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const url = getProductUrl();
    const text = getShareText();

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: productName,
          text,
          url,
        });
        return;
      } catch {
        // User cancelled or browser blocked native share; fall back to menu
      }
    }

    setMenuOpen((prev) => !prev);
  };

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(getProductUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  const openShareLink = (e: React.MouseEvent, platform: 'whatsapp' | 'telegram' | 'facebook' | 'x') => {
    e.preventDefault();
    e.stopPropagation();

    const url = getProductUrl();
    const text = getShareText();
    let target = '';

    if (platform === 'whatsapp') {
      target = `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;
    } else if (platform === 'telegram') {
      target = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
    } else if (platform === 'facebook') {
      target = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
    } else if (platform === 'x') {
      target = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    }

    window.open(target, '_blank', 'noopener,noreferrer');
    setMenuOpen(false);
  };

  if (variant === 'icon') {
    return (
      <div className="relative" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={handleNativeShare}
          className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-white/85 text-slate-700 backdrop-blur-md shadow-sm transition-all hover:bg-white hover:text-emerald-600 active:scale-90 dark:bg-slate-900/85 dark:text-slate-300"
          title="Bagikan Produk"
        >
          <Share2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </button>

        {menuOpen && (
          <div className="absolute right-0 bottom-9 z-30 w-40 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900 text-xs">
            <button
              type="button"
              onClick={(e) => openShareLink(e, 'whatsapp')}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 dark:text-slate-200 dark:hover:bg-emerald-950/60"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
              <span>WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={(e) => openShareLink(e, 'telegram')}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-700 dark:text-slate-200 dark:hover:bg-sky-950/60"
            >
              <Send className="h-3.5 w-3.5 text-sky-500" />
              <span>Telegram</span>
            </button>
            <button
              type="button"
              onClick={(e) => openShareLink(e, 'facebook')}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-blue-950/60"
            >
              <Share2 className="h-3.5 w-3.5 text-blue-600" />
              <span>Facebook</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-slate-500" />}
              <span>{copied ? 'Tersalin!' : 'Salin Link'}</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
          <Share2 className="h-4 w-4 text-emerald-600" />
          <span>Bagikan Produk Ini</span>
        </span>
        <button
          type="button"
          onClick={handleNativeShare}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition-colors"
        >
          <Share2 className="h-3 w-3" />
          <span>Share</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          type="button"
          onClick={(e) => openShareLink(e, 'whatsapp')}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span>WhatsApp</span>
        </button>

        <button
          type="button"
          onClick={(e) => openShareLink(e, 'telegram')}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-bold text-white hover:bg-sky-600 transition-colors"
        >
          <Send className="h-3.5 w-3.5" />
          <span>Telegram</span>
        </button>

        <button
          type="button"
          onClick={(e) => openShareLink(e, 'facebook')}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-colors"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>Facebook</span>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition-colors"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Tersalin!' : 'Salin Link'}</span>
        </button>
      </div>
    </div>
  );
}
