import { NextRequest, NextResponse } from 'next/server';
import { neonQuery } from '@/lib/neon';

export const dynamic = 'force-dynamic';

// GET: Public safe metadata for PDF Reader (NEVER exposes originalStorageKey or original PDF URL)
export async function GET(
  _req: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const rows = await neonQuery<any>(
      `SELECT
        p.id as "productId",
        p.name as "productName",
        p.slug as "productSlug",
        p."basePrice",
        p."discountPrice",
        p."shortDescription",
        p."featuredImage",
        pa."pageCount",
        pa."convertedPages",
        pa."resolutionWidth",
        pa."resolutionHeight",
        pa."conversionStatus",
        pa."originalFileSize"
      FROM "Product" p
      INNER JOIN "PdfAsset" pa ON pa."productId" = p.id
      WHERE p.slug = $1 AND p.status = 'ACTIVE'
      LIMIT 1`,
      [params.slug]
    );

    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: 'PDF Reader tidak tersedia untuk produk ini.' }, { status: 404 });
    }

    const row = rows[0];
    if (row.conversionStatus !== 'COMPLETED' || row.convertedPages < 1) {
      return NextResponse.json(
        { error: 'Halaman PDF sedang diproses dan belum siap dibaca.' },
        { status: 409 }
      );
    }

    const effectivePrice = row.discountPrice ?? row.basePrice;

    return NextResponse.json({
      success: true,
      data: {
        productId: row.productId,
        productName: row.productName,
        productSlug: row.productSlug,
        basePrice: row.basePrice,
        discountPrice: row.discountPrice,
        effectivePrice,
        shortDescription: row.shortDescription,
        featuredImage: row.featuredImage,
        pageCount: row.pageCount || row.convertedPages,
        convertedPages: row.convertedPages,
        resolutionWidth: row.resolutionWidth,
        resolutionHeight: row.resolutionHeight,
        fileSize: row.originalFileSize,
        format: 'PDF',
      },
    });
  } catch (error: any) {
    console.error('PDF Reader meta error:', error);
    return NextResponse.json({ error: 'Gagal memuat metadata PDF.' }, { status: 500 });
  }
}
