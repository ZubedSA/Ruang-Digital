import { NextRequest, NextResponse } from 'next/server';
import { verifySignedDownloadToken } from '@ruang-digital/utils';
import { neonQuery } from '@/lib/neon';
import { readPrivatePdf } from '@/lib/pdf-storage';

export const dynamic = 'force-dynamic';

const AUTH_SECRET = process.env.AUTH_SECRET || 'ruang-digital-super-secret-auth-key-change-in-prod';
const PAID_STATUSES = ['PAID', 'COMPLETED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

// GET: Strictly protected backend download stream for the ORIGINAL PDF.
// Requires verified purchase in database (via order + accessToken OR HMAC-signed download token).
export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const searchParams = new URL(req.url).searchParams;
    const orderNumber = searchParams.get('order')?.trim();
    const accessToken = searchParams.get('access')?.trim();
    const signedToken = searchParams.get('token')?.trim();

    if (!signedToken && (!orderNumber || !accessToken)) {
      return NextResponse.json(
        { error: 'Akses ditolak: Silakan beli produk ini untuk mengunduh file PDF asli.' },
        { status: 403 }
      );
    }

    // Load product + private PdfAsset (never returned to frontend)
    const productRows = await neonQuery<any>(
      `SELECT p.id, p.name, p.slug,
              pa.id as "assetId", pa."originalFileName", pa."storageProvider", pa."originalStorageKey"
       FROM "Product" p
       INNER JOIN "PdfAsset" pa ON pa."productId" = p.id
       WHERE p.slug = $1
       LIMIT 1`,
      [params.slug]
    );

    if (!productRows || productRows.length === 0) {
      return NextResponse.json({ error: 'File PDF original tidak ditemukan.' }, { status: 404 });
    }
    const product = productRows[0];

    let verifiedOrderId: string | null = null;
    let verifiedUserId: string | null = null;

    if (signedToken) {
      const payload = verifySignedDownloadToken(signedToken, AUTH_SECRET);
      if (!payload) {
        return NextResponse.json(
          { error: 'Tautan download tidak valid atau sudah kedaluwarsa.' },
          { status: 403 }
        );
      }

      const orderRows = await neonQuery<any>(
        `SELECT o.id, o."userId", o.status
         FROM "Order" o
         INNER JOIN "OrderItem" oi ON oi."orderId" = o.id
         WHERE o.id = $1 AND oi."productId" = $2
         LIMIT 1`,
        [payload.orderId, product.id]
      );

      if (!orderRows[0] || !PAID_STATUSES.includes(orderRows[0].status)) {
        return NextResponse.json(
          { error: 'Pembelian belum terverifikasi lunas untuk produk ini.' },
          { status: 403 }
        );
      }
      verifiedOrderId = orderRows[0].id;
      verifiedUserId = orderRows[0].userId || null;
    } else if (orderNumber && accessToken) {
      const orderRows = await neonQuery<any>(
        `SELECT o.id, o."userId", o.status, o."accessToken"
         FROM "Order" o
         INNER JOIN "OrderItem" oi ON oi."orderId" = o.id
         WHERE LOWER(o."orderNumber") = LOWER($1)
           AND oi."productId" = $2
         LIMIT 1`,
        [orderNumber, product.id]
      );

      const order = orderRows[0];
      if (!order) {
        return NextResponse.json(
          { error: 'Pesanan untuk produk ini tidak ditemukan.' },
          { status: 404 }
        );
      }

      if (!order.accessToken || order.accessToken !== accessToken) {
        return NextResponse.json(
          { error: 'Token akses pesanan tidak valid.' },
          { status: 403 }
        );
      }

      if (!PAID_STATUSES.includes(order.status)) {
        return NextResponse.json(
          { error: 'Pesanan belum dibayar lunas. Download PDF asli belum diizinkan.' },
          { status: 403 }
        );
      }

      verifiedOrderId = order.id;
      verifiedUserId = order.userId || null;
    }

    if (!verifiedOrderId) {
      return NextResponse.json({ error: 'Verifikasi kepemilikan gagal.' }, { status: 403 });
    }

    // Stream original PDF bytes from private storage
    const { buffer, mimeType } = await readPrivatePdf(
      product.storageProvider,
      product.originalStorageKey
    );

    const safeFileName = (product.originalFileName || `${product.slug}.pdf`).replace(/[^a-zA-Z0-9._-]/g, '_');

    // Audit log (best effort; non-blocking if ProductFile doesn't exist for this PDF)
    try {
      const ip = req.headers.get('x-forwarded-for') || req.ip || '127.0.0.1';
      const userAgent = req.headers.get('user-agent') || 'Unknown';
      const auditId = `aud-pdf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      await neonQuery(
        `INSERT INTO "AuditLog" (id, "userId", action, entity, "entityId", details, "ipAddress", "createdAt")
         VALUES ($1, $2, 'DOWNLOAD_ORIGINAL_PDF', 'Product', $3, $4::jsonb, $5, NOW())`,
        [
          auditId,
          verifiedUserId,
          product.id,
          JSON.stringify({ orderId: verifiedOrderId, fileName: safeFileName, userAgent }),
          ip,
        ]
      );
    } catch (logErr) {
      console.warn('PDF download audit log warning:', logErr);
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': mimeType || 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeFileName}"`,
        'Content-Length': buffer.length.toString(),
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error: any) {
    console.error('PDF original download error:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal mengunduh file PDF original.' },
      { status: 500 }
    );
  }
}
