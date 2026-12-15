import { NextRequest, NextResponse } from 'next/server';
import { neonQuery } from '@/lib/neon';

export const dynamic = 'force-dynamic';

function getTodayWibDate(): string {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 10);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const visitorId = typeof body.visitorId === 'string' ? body.visitorId.trim().slice(0, 80) : '';
    const path = typeof body.path === 'string' ? body.path.trim().slice(0, 200) : '/';
    const productSlug = typeof body.productSlug === 'string' ? body.productSlug.trim().slice(0, 160) : '';

    if (!visitorId) {
      return NextResponse.json({ success: false }, { status: 400 });
    }

    const today = getTodayWibDate();
    const visitId = `vis-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

    // 1. Record unique daily site visit (never blocks or duplicates within same day)
    await neonQuery(
      `INSERT INTO "SiteVisit" (id, "visitorId", "visitDate", path, "createdAt")
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT ("visitorId", "visitDate") DO NOTHING`,
      [visitId, visitorId, today, path]
    );

    // 2. Record unique daily product view & increment viewCount
    if (productSlug) {
      const prodRows = await neonQuery<{ id: string }>(
        `SELECT id FROM "Product" WHERE slug = $1 AND status = 'ACTIVE' LIMIT 1`,
        [productSlug]
      );

      const productId = prodRows[0]?.id;
      if (productId) {
        const viewId = `pv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
        const inserted = await neonQuery<{ id: string }>(
          `INSERT INTO "ProductView" (id, "productId", "visitorId", "viewDate", "createdAt")
           VALUES ($1, $2, $3, $4, NOW())
           ON CONFLICT ("productId", "visitorId", "viewDate") DO NOTHING
           RETURNING id`,
          [viewId, productId, visitorId, today]
        );

        if (inserted && inserted.length > 0) {
          await neonQuery(
            `UPDATE "Product" SET "viewCount" = COALESCE("viewCount", 0) + 1 WHERE id = $1`,
            [productId]
          );
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.warn('Analytics track warning:', error);
    return NextResponse.json({ success: false }, { status: 200 });
  }
}
