import { NextRequest, NextResponse } from 'next/server';
import { neonQuery } from '@/lib/neon';

// GET: Stream a single converted WebP page image for the online PDF Reader.
// Does NOT expose the original PDF file or its private storage key.
export async function GET(
  _req: NextRequest,
  { params }: { params: { slug: string; pageNumber: string } }
) {
  try {
    const pageNum = parseInt(params.pageNumber, 10);
    if (!pageNum || pageNum < 1) {
      return NextResponse.json({ error: 'Nomor halaman tidak valid.' }, { status: 400 });
    }

    const rows = await neonQuery<any>(
      `SELECT pg."imageData", pg."mimeType"
       FROM "PdfPage" pg
       INNER JOIN "PdfAsset" pa ON pa.id = pg."pdfAssetId"
       INNER JOIN "Product" p ON p.id = pa."productId"
       WHERE p.slug = $1
         AND p.status = 'ACTIVE'
         AND pa."conversionStatus" = 'COMPLETED'
         AND pg."pageNumber" = $2
       LIMIT 1`,
      [params.slug, pageNum]
    );

    if (!rows || rows.length === 0 || !rows[0].imageData) {
      return NextResponse.json({ error: 'Halaman PDF tidak ditemukan.' }, { status: 404 });
    }

    const dataUrl: string = rows[0].imageData;
    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      return NextResponse.json({ error: 'Format halaman tidak valid.' }, { status: 500 });
    }

    const mimeType = match[1] || rows[0].mimeType || 'image/webp';
    const buffer = Buffer.from(match[2], 'base64');

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Content-Length': buffer.length.toString(),
        'Content-Disposition': 'inline',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=3600, s-maxage=86400',
      },
    });
  } catch (error) {
    console.error('PDF Reader page error:', error);
    return NextResponse.json({ error: 'Gagal memuat halaman PDF.' }, { status: 500 });
  }
}
