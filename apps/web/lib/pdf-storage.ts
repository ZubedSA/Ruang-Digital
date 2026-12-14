import * as fs from 'fs';
import * as path from 'path';
import { gasBridge } from './gas';

const PRIVATE_STORAGE_ROOT = path.resolve(process.cwd(), '.private-storage', 'pdfs');

export interface StoredPrivatePdf {
  storageProvider: 'gdrive' | 'local';
  storageKey: string;
}

function isGasConfigured(): boolean {
  const url = process.env.GOOGLE_APPS_SCRIPT_URL || '';
  return Boolean(url && !url.includes('AKfycbx...') && url.startsWith('https://'));
}

function sanitizeSegment(input: string): string {
  return input.replace(/[^a-zA-Z0-9._-]/g, '_');
}

/**
 * Store original PDF in private storage (NEVER inside public/).
 * Priority: Private Google Drive (via GAS with isPublic: false) -> Private local folder (.private-storage/).
 */
export async function storePrivatePdf(
  productId: string,
  originalFileName: string,
  buffer: Buffer
): Promise<StoredPrivatePdf> {
  const safeName = sanitizeSegment(originalFileName || 'document.pdf');

  // 1. Private Google Drive via GAS Bridge (works across Vercel serverless restarts)
  if (isGasConfigured()) {
    const base64Data = buffer.toString('base64');
    const uploadRes = await gasBridge.uploadFile(safeName, 'application/pdf', base64Data);
    if (uploadRes.success && uploadRes.fileId) {
      return {
        storageProvider: 'gdrive',
        storageKey: uploadRes.fileId,
      };
    }
    throw new Error(uploadRes.error || 'Gagal menyimpan PDF original ke Google Drive privat.');
  }

  // 2. Private local directory (strictly outside public/ — never served directly by HTTP)
  const productDir = path.join(PRIVATE_STORAGE_ROOT, sanitizeSegment(productId));
  fs.mkdirSync(productDir, { recursive: true });
  const fileName = `${Date.now()}-${safeName}`;
  const fullPath = path.join(productDir, fileName);
  fs.writeFileSync(fullPath, buffer);

  const relativeKey = path.posix.join(sanitizeSegment(productId), fileName);
  return {
    storageProvider: 'local',
    storageKey: relativeKey,
  };
}

/**
 * Read original PDF bytes from private storage (server-side only).
 */
export async function readPrivatePdf(
  storageProvider: string,
  storageKey: string
): Promise<{ buffer: Buffer; mimeType: string }> {
  if (storageProvider === 'gdrive') {
    const res = await gasBridge.downloadFile(storageKey);
    if (!res.success || !res.base64Data) {
      throw new Error(res.error || 'Gagal mengambil PDF original dari Google Drive.');
    }
    return {
      buffer: Buffer.from(res.base64Data, 'base64'),
      mimeType: res.mimeType || 'application/pdf',
    };
  }

  if (storageProvider === 'local') {
    const resolved = path.resolve(PRIVATE_STORAGE_ROOT, storageKey);
    // Strict path traversal guard
    if (!resolved.startsWith(PRIVATE_STORAGE_ROOT + path.sep)) {
      throw new Error('Akses path tidak valid.');
    }
    if (!fs.existsSync(resolved)) {
      throw new Error('File PDF original tidak ditemukan di private storage.');
    }
    return {
      buffer: fs.readFileSync(resolved),
      mimeType: 'application/pdf',
    };
  }

  throw new Error(`Storage provider tidak didukung: ${storageProvider}`);
}

/**
 * Best-effort delete of original PDF from private storage.
 */
export async function deletePrivatePdf(storageProvider: string, storageKey: string): Promise<void> {
  try {
    if (storageProvider === 'gdrive') {
      await gasBridge.deleteFile(storageKey);
    } else if (storageProvider === 'local') {
      const resolved = path.resolve(PRIVATE_STORAGE_ROOT, storageKey);
      if (resolved.startsWith(PRIVATE_STORAGE_ROOT + path.sep) && fs.existsSync(resolved)) {
        fs.unlinkSync(resolved);
      }
    }
  } catch (err) {
    console.warn('Best-effort deletePrivatePdf warning:', err);
  }
}
