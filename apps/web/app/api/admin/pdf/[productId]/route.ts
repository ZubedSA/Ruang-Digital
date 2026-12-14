import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getAdminSession } from '@/lib/auth';
import { neonQuery } from '@/lib/neon';
import { storePrivatePdf, deletePrivatePdf } from '@/lib/pdf-storage';

export const dynamic = 'force-dynamic';

// GET: Fetch PDF asset metadata for Admin management
export async function GET(
  _req: NextRequest,
  { params }: { params: { productId: string } }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized: Akses khusus admin.' }, { status: 401 });
    }

    const rows = await neonQuery<any>(
      `SELECT
        id, "productId", "originalFileName", "originalFileSize", "originalMimeType",
        "storageProvider", "pagesStoragePrefix", "pageCount", "convertedPages",
        "resolutionWidth", "resolutionHeight", "conversionStatus", "conversionError",
        "lastConvertedAt", "createdAt", "updatedAt"
      FROM "PdfAsset"
      WHERE "productId" = $1
      LIMIT 1`,
      [params.productId]
    );

    return NextResponse.json({
      success: true,
      data: rows[0] || null,
    });
  } catch (error: any) {
    console.error('Admin PDF GET error:', error);
    return NextResponse.json({ error: error.message || 'Gagal memuat metadata PDF.' }, { status: 500 });
  }
}

// POST: Upload or replace private original PDF (multipart file OR private Google Drive ID)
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
    const prodRows = await neonQuery<any>('SELECT id, slug FROM "Product" WHERE id = $1 LIMIT 1', [productId]);
    if (!prodRows || prodRows.length === 0) {
      return NextResponse.json({ error: 'Produk tidak ditemukan.' }, { status: 404 });
    }
    const productSlug = prodRows[0].slug;

    const existingRows = await neonQuery<any>(
      'SELECT id, "storageProvider", "originalStorageKey" FROM "PdfAsset" WHERE "productId" = $1 LIMIT 1',
      [productId]
    );
    const existing = existingRows[0] || null;

    let originalFileName = 'document.pdf';
    let originalFileSize = 0;
    let storageProvider: 'gdrive' | 'local' = 'gdrive';
    let originalStorageKey = '';
    let pageCount = 0;

    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;
      const pageCountRaw = formData.get('pageCount');
      if (pageCountRaw) pageCount = Math.max(0, parseInt(String(pageCountRaw), 10) || 0);

      if (!file) {
        return NextResponse.json({ error: 'File PDF wajib dipilih.' }, { status: 400 });
      }
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        return NextResponse.json({ error: 'Hanya file berformat PDF (.pdf) yang diizinkan.' }, { status: 400 });
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      originalFileName = file.name;
      originalFileSize = buffer.length;

      const stored = await storePrivatePdf(productId, originalFileName, buffer);
      storageProvider = stored.storageProvider;
      originalStorageKey = stored.storageKey;
    } else {
      const body = await req.json();
      const driveFileId = (body.driveFileId || '').trim();
      if (!driveFileId) {
        return NextResponse.json(
          { error: 'File PDF atau Google Drive File ID privat wajib diisi.' },
          { status: 400 }
        );
      }
      originalFileName = (body.fileName || 'document.pdf').trim();
      originalFileSize = Math.max(0, parseInt(body.fileSize || 0, 10) || 0);
      pageCount = Math.max(0, parseInt(body.pageCount || 0, 10) || 0);
      storageProvider = 'gdrive';
      originalStorageKey = driveFileId;
    }

    const pagesStoragePrefix = `pdf-pages/${productId}`;

    if (existing) {
      // Remove previous converted pages & delete previous original if replaced
      await neonQuery('DELETE FROM "PdfPage" WHERE "pdfAssetId" = $1', [existing.id]);
      if (existing.originalStorageKey && existing.originalStorageKey !== originalStorageKey) {
        await deletePrivatePdf(existing.storageProvider, existing.originalStorageKey);
      }

      await neonQuery(
        `UPDATE "PdfAsset" SET
          "originalFileName" = $1,
          "originalFileSize" = $2,
          "storageProvider" = $3,
          "originalStorageKey" = $4,
          "pagesStoragePrefix" = $5,
          "pageCount" = $6,
          "convertedPages" = 0,
          "conversionStatus" = 'PENDING'::"PdfConversionStatus",
          "conversionError" = NULL,
          "updatedAt" = NOW()
        WHERE id = $7`,
        [
          originalFileName,
          originalFileSize,
          storageProvider,
          originalStorageKey,
          pagesStoragePrefix,
          pageCount,
          existing.id,
        ]
      );
    } else {
      const newId = `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      await neonQuery(
        `INSERT INTO "PdfAsset" (
          id, "productId", "originalFileName", "originalFileSize", "originalMimeType",
          "storageProvider", "originalStorageKey", "pagesStoragePrefix",
          "pageCount", "convertedPages", "conversionStatus", "createdAt", "updatedAt"
        ) VALUES (
          $1, $2, $3, $4, 'application/pdf',
          $5, $6, $7,
          $8, 0, 'PENDING'::"PdfConversionStatus", NOW(), NOW()
        )`,
        [
          newId,
          productId,
          originalFileName,
          originalFileSize,
          storageProvider,
          originalStorageKey,
          pagesStoragePrefix,
          pageCount,
        ]
      );
    }

    const savedRows = await neonQuery<any>(
      `SELECT
        id, "productId", "originalFileName", "originalFileSize", "originalMimeType",
        "storageProvider", "pagesStoragePrefix", "pageCount", "convertedPages",
        "resolutionWidth", "resolutionHeight", "conversionStatus", "conversionError",
        "lastConvertedAt", "createdAt", "updatedAt"
      FROM "PdfAsset"
      WHERE "productId" = $1
      LIMIT 1`,
      [productId]
    );

    revalidatePath(`/produk/${productSlug}`);
    revalidatePath(`/baca/${productSlug}`);

    return NextResponse.json({ success: true, data: savedRows[0] });
  } catch (error: any) {
    console.error('Admin PDF POST error:', error);
    return NextResponse.json({ error: error.message || 'Gagal mengunggah PDF privat.' }, { status: 500 });
  }
}

// PATCH: Update conversion status / metadata (supports retry & completion)
export async function PATCH(
  req: NextRequest,
  { params }: { params: { productId: string } }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized: Akses khusus admin.' }, { status: 401 });
    }

    const { productId } = params;
    const body = await req.json();
    const {
      conversionStatus,
      conversionError,
      pageCount,
      convertedPages,
      resolutionWidth,
      resolutionHeight,
    } = body;

    const allowedStatuses = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'];
    const safeStatus = allowedStatuses.includes(conversionStatus) ? conversionStatus : undefined;

    const existingRows = await neonQuery<any>(
      'SELECT id FROM "PdfAsset" WHERE "productId" = $1 LIMIT 1',
      [productId]
    );
    if (!existingRows || existingRows.length === 0) {
      return NextResponse.json({ error: 'Aset PDF belum tersedia untuk produk ini.' }, { status: 404 });
    }

    const updated = await neonQuery<any>(
      `UPDATE "PdfAsset" SET
        "conversionStatus" = COALESCE($1::"PdfConversionStatus", "conversionStatus"),
        "conversionError" = CASE WHEN $2::boolean THEN $3 ELSE "conversionError" END,
        "pageCount" = COALESCE($4::int, "pageCount"),
        "convertedPages" = COALESCE($5::int, "convertedPages"),
        "resolutionWidth" = COALESCE($6::int, "resolutionWidth"),
        "resolutionHeight" = COALESCE($7::int, "resolutionHeight"),
        "lastConvertedAt" = CASE WHEN $1::text = 'COMPLETED' THEN NOW() ELSE "lastConvertedAt" END,
        "updatedAt" = NOW()
      WHERE "productId" = $8
      RETURNING id, "productId", "originalFileName", "originalFileSize", "storageProvider",
        "pageCount", "convertedPages", "resolutionWidth", "resolutionHeight",
        "conversionStatus", "conversionError", "lastConvertedAt", "updatedAt"`,
      [
        safeStatus || null,
        conversionError !== undefined,
        conversionError || null,
        pageCount !== undefined ? Math.max(0, parseInt(pageCount, 10) || 0) : null,
        convertedPages !== undefined ? Math.max(0, parseInt(convertedPages, 10) || 0) : null,
        resolutionWidth !== undefined ? Math.max(0, parseInt(resolutionWidth, 10) || 0) : null,
        resolutionHeight !== undefined ? Math.max(0, parseInt(resolutionHeight, 10) || 0) : null,
        productId,
      ]
    );

    const prodRows = await neonQuery<any>('SELECT slug FROM "Product" WHERE id = $1 LIMIT 1', [productId]);
    if (prodRows[0]?.slug) {
      revalidatePath(`/produk/${prodRows[0].slug}`);
      revalidatePath(`/baca/${prodRows[0].slug}`);
    }

    return NextResponse.json({ success: true, data: updated[0] });
  } catch (error: any) {
    console.error('Admin PDF PATCH error:', error);
    return NextResponse.json({ error: error.message || 'Gagal memperbarui status konversi PDF.' }, { status: 500 });
  }
}

// DELETE: Remove converted pages (or full PdfAsset + original if ?deleteOriginal=true)
export async function DELETE(
  req: NextRequest,
  { params }: { params: { productId: string } }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized: Akses khusus admin.' }, { status: 401 });
    }

    const { productId } = params;
    const deleteOriginal = new URL(req.url).searchParams.get('deleteOriginal') === 'true';

    const existingRows = await neonQuery<any>(
      'SELECT id, "storageProvider", "originalStorageKey" FROM "PdfAsset" WHERE "productId" = $1 LIMIT 1',
      [productId]
    );
    if (!existingRows || existingRows.length === 0) {
      return NextResponse.json({ success: true, message: 'Tidak ada aset PDF.' });
    }

    const asset = existingRows[0];
    await neonQuery('DELETE FROM "PdfPage" WHERE "pdfAssetId" = $1', [asset.id]);

    if (deleteOriginal) {
      await deletePrivatePdf(asset.storageProvider, asset.originalStorageKey);
      await neonQuery('DELETE FROM "PdfAsset" WHERE id = $1', [asset.id]);
    } else {
      await neonQuery(
        `UPDATE "PdfAsset" SET
          "convertedPages" = 0,
          "conversionStatus" = 'PENDING'::"PdfConversionStatus",
          "conversionError" = NULL,
          "updatedAt" = NOW()
        WHERE id = $1`,
        [asset.id]
      );
    }

    const prodRows = await neonQuery<any>('SELECT slug FROM "Product" WHERE id = $1 LIMIT 1', [productId]);
    if (prodRows[0]?.slug) {
      revalidatePath(`/produk/${prodRows[0].slug}`);
      revalidatePath(`/baca/${prodRows[0].slug}`);
    }

    return NextResponse.json({
      success: true,
      message: deleteOriginal
        ? 'PDF original dan aset konversi berhasil dihapus.'
        : 'Aset halaman hasil konversi berhasil dihapus.',
    });
  } catch (error: any) {
    console.error('Admin PDF DELETE error:', error);
    return NextResponse.json({ error: error.message || 'Gagal menghapus aset PDF.' }, { status: 500 });
  }
}
