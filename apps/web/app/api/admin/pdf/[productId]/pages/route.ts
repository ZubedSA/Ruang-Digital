import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getAdminSession } from '@/lib/auth';
import { neonQuery } from '@/lib/neon';

export const dynamic = 'force-dynamic';

// POST: Save a single converted WebP page image for a product's PdfAsset
export async function POST(
  req: NextRequest,
  { params }: { params: { productId: string } }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized: Akses khusus admin.' }, { status: 401 });
    }

    const { productId } = params;
    const { pageNumber, imageData, width, height, fileSize, isLastPage, totalPages } = await req.json();

    const parsedPage = parseInt(pageNumber, 10);
    if (!parsedPage || parsedPage < 1 || !imageData || typeof imageData !== 'string') {
      return NextResponse.json({ error: 'pageNumber dan imageData (WebP) wajib diisi.' }, { status: 400 });
    }

    if (!imageData.startsWith('data:image/webp;base64,') && !imageData.startsWith('data:image/jpeg;base64,')) {
      return NextResponse.json({ error: 'Format gambar halaman harus WebP atau JPEG base64.' }, { status: 400 });
    }

    const assetRows = await neonQuery<any>(
      'SELECT id, "pagesStoragePrefix" FROM "PdfAsset" WHERE "productId" = $1 LIMIT 1',
      [productId]
    );
    if (!assetRows || assetRows.length === 0) {
      return NextResponse.json({ error: 'Aset PDF belum dibuat. Unggah PDF original terlebih dahulu.' }, { status: 404 });
    }

    const asset = assetRows[0];
    const mimeType = imageData.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
    const pageId = `page-${asset.id}-${parsedPage}`;
    const storageKey = `${asset.pagesStoragePrefix || `pdf-pages/${productId}`}/page-${String(parsedPage).padStart(4, '0')}.webp`;
    const parsedSize = Math.max(0, parseInt(fileSize || 0, 10) || imageData.length);
    const parsedW = width ? parseInt(width, 10) : null;
    const parsedH = height ? parseInt(height, 10) : null;

    await neonQuery(
      `INSERT INTO "PdfPage" (
        id, "pdfAssetId", "pageNumber", "mimeType", "imageData", "storageKey", width, height, "fileSize", "createdAt"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
      ON CONFLICT ("pdfAssetId", "pageNumber")
      DO UPDATE SET
        "mimeType" = EXCLUDED."mimeType",
        "imageData" = EXCLUDED."imageData",
        "storageKey" = EXCLUDED."storageKey",
        width = EXCLUDED.width,
        height = EXCLUDED.height,
        "fileSize" = EXCLUDED."fileSize"`,
      [pageId, asset.id, parsedPage, mimeType, imageData, storageKey, parsedW, parsedH, parsedSize]
    );

    const countRows = await neonQuery<{ count: number }>(
      'SELECT count(*)::int as count FROM "PdfPage" WHERE "pdfAssetId" = $1',
      [asset.id]
    );
    const convertedPages = countRows[0]?.count || parsedPage;
    const nextStatus = isLastPage ? 'COMPLETED' : 'PROCESSING';

    await neonQuery(
      `UPDATE "PdfAsset" SET
        "convertedPages" = $1::int,
        "pageCount" = GREATEST("pageCount", COALESCE($2::int, $1::int)),
        "resolutionWidth" = COALESCE($3::int, "resolutionWidth"),
        "resolutionHeight" = COALESCE($4::int, "resolutionHeight"),
        "conversionStatus" = $5::"PdfConversionStatus",
        "conversionError" = NULL,
        "lastConvertedAt" = CASE WHEN $5::text = 'COMPLETED' THEN NOW() ELSE "lastConvertedAt" END,
        "updatedAt" = NOW()
      WHERE id = $6`,
      [convertedPages, totalPages ? parseInt(totalPages, 10) : null, parsedW, parsedH, nextStatus, asset.id]
    );

    if (isLastPage) {
      const prodRows = await neonQuery<any>('SELECT slug FROM "Product" WHERE id = $1 LIMIT 1', [productId]);
      if (prodRows[0]?.slug) {
        revalidatePath(`/produk/${prodRows[0].slug}`);
        revalidatePath(`/baca/${prodRows[0].slug}`);
      }
    }

    return NextResponse.json({
      success: true,
      pageNumber: parsedPage,
      convertedPages,
      conversionStatus: nextStatus,
    });
  } catch (error: any) {
    console.error('Admin PDF page upload error:', error);
    return NextResponse.json({ error: error.message || 'Gagal menyimpan halaman WebP.' }, { status: 500 });
  }
}

// DELETE: Clear all converted WebP pages for re-conversion / retry
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { productId: string } }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized: Akses khusus admin.' }, { status: 401 });
    }

    const assetRows = await neonQuery<any>(
      'SELECT id FROM "PdfAsset" WHERE "productId" = $1 LIMIT 1',
      [params.productId]
    );
    if (assetRows[0]?.id) {
      await neonQuery('DELETE FROM "PdfPage" WHERE "pdfAssetId" = $1', [assetRows[0].id]);
      await neonQuery(
        `UPDATE "PdfAsset" SET
          "convertedPages" = 0,
          "conversionStatus" = 'PROCESSING'::"PdfConversionStatus",
          "conversionError" = NULL,
          "updatedAt" = NOW()
        WHERE id = $1`,
        [assetRows[0].id]
      );
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Admin PDF pages DELETE error:', error);
    return NextResponse.json({ error: error.message || 'Gagal menghapus halaman lama.' }, { status: 500 });
  }
}
