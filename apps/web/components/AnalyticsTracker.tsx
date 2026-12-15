'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const VISITOR_STORAGE_KEY = 'rd_vid';

function getOrCreateVisitorId(): string | null {
  try {
    let vid = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (!vid) {
      vid =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(VISITOR_STORAGE_KEY, vid);
    }
    return vid;
  } catch {
    return null;
  }
}

function getLocalDateKey(): string {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 10);
}

export function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;
    if (pathname.startsWith('/admin') || pathname.startsWith('/in-admin')) return;

    const visitorId = getOrCreateVisitorId();
    if (!visitorId) return;

    const today = getLocalDateKey();

    // Extract productSlug if viewing /produk/[slug] or /baca/[slug]
    let productSlug = '';
    const productMatch = pathname.match(/^\/produk\/([^/?#]+)/);
    const readerMatch = pathname.match(/^\/baca\/([^/?#]+)/);
    if (productMatch?.[1]) {
      productSlug = decodeURIComponent(productMatch[1]);
    } else if (readerMatch?.[1]) {
      productSlug = decodeURIComponent(readerMatch[1]);
    }

    const siteKey = `rd_tracked_site_${today}`;
    const prodKey = productSlug ? `rd_tracked_prod_${productSlug}_${today}` : '';

    try {
      const siteAlreadyTracked = sessionStorage.getItem(siteKey) === '1';
      const prodAlreadyTracked = prodKey ? sessionStorage.getItem(prodKey) === '1' : true;
      if (siteAlreadyTracked && prodAlreadyTracked) return;
    } catch {
      // ignore sessionStorage errors
    }

    const timer = setTimeout(() => {
      fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          visitorId,
          path: pathname,
          productSlug: productSlug || undefined,
        }),
      })
        .then((res) => {
          if (res.ok) {
            try {
              sessionStorage.setItem(siteKey, '1');
              if (prodKey) sessionStorage.setItem(prodKey, '1');
            } catch {
              // ignore
            }
          }
        })
        .catch(() => {
          // silent background tracking
        });
    }, 300);

    return () => clearTimeout(timer);
  }, [pathname]);

  return null;
}
