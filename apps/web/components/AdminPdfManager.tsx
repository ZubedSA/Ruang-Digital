'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Trash2,
  ExternalLink,
  ShieldCheck,
  BookOpen,
} from 'lucide-react';
import { formatFileSize, formatIndonesianDateTime } from '@ruang-digital/utils';

interface PdfAssetMeta {
  id: string;
  productId: string;
  originalFileName: string;
  originalFileSize: number;
  storageProvider: string;
  pageCount: number;
  convertedPages: number;
  resolutionWidth: number | null;
  resolutionHeight: number | null;
  conversionStatus: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  conversionError: string | null;
  lastConvertedAt: string | null;
}

interface AdminPdfManagerProps {
  productId: string;
  productSlug: string;
}

export function AdminPdfManager({ productId, productSlug }: AdminPdfManagerProps) {
  const [asset, setAsset] = useState<PdfAssetMeta | null>(null);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [progressPercent, setProgressPercent] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [driveFileIdInput, setDriveFileIdInput] = useState('');
  const [showDriveInput, setShowDriveInput] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchMeta = async () => {
    setLoadingMeta(true);
    try {
      const res = await fetch(`/api/admin/pdf/${productId}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setAsset(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch PDF metadata:', err);
    } finally {
      setLoadingMeta(false);
    }
  };

  useEffect(() => {
    if (productId) {
      fetchMeta();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const convertPdfAndUploadPages = async (file: File) => {
    setProgressText('Membaca file PDF...');
    setProgressPercent(5);

    const pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const totalPages = pdfDoc.numPages;

    await fetch(`/api/admin/pdf/${productId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversionStatus: 'PROCESSING',
        conversionError: null,
        pageCount: totalPages,
      }),
    });

    // Clear previous pages before re-uploading
    await fetch(`/api/admin/pdf/${productId}/pages`, { method: 'DELETE' });

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      setProgressText(`Mengonversi halaman ${pageNum} dari ${totalPages} ke WebP...`);
      const page = await pdfDoc.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const targetWidth = 1150;
      const scale = Math.min(2.2, Math.max(1.0, targetWidth / baseViewport.width));
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context tidak tersedia di browser ini.');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport }).promise;

      let webpDataUrl = canvas.toDataURL('image/webp', 0.8);
      if (!webpDataUrl.startsWith('data:image/webp')) {
        webpDataUrl = canvas.toDataURL('image/jpeg', 0.82);
      }

      const uploadRes = await fetch(`/api/admin/pdf/${productId}/pages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageNumber: pageNum,
          imageData: webpDataUrl,
          width: canvas.width,
          height: canvas.height,
          fileSize: webpDataUrl.length,
          totalPages,
          isLastPage: pageNum === totalPages,
        }),
      });

      const uploadJson = await uploadRes.json();
      if (!uploadRes.ok || !uploadJson.success) {
        throw new Error(uploadJson.error || `Gagal menyimpan halaman ${pageNum}.`);
      }

      // Free canvas memory on mobile/low-RAM devices
      canvas.width = 0;
      canvas.height = 0;

      setProgressPercent(Math.round(10 + (pageNum / totalPages) * 90));
    }

    setProgressText('Konversi selesai!');
    setProgressPercent(100);
  };

  const handleUploadAndConvert = async (file: File) => {
    setErrorMsg('');
    setSuccessMsg('');
    setSelectedFile(file);

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg('Harap pilih file berformat PDF (.pdf).');
      return;
    }

    setProcessing(true);
    setProgressPercent(2);
    setProgressText('Mengunggah PDF original ke private storage...');

    try {
      // 1. Store original PDF privately (or record Drive File ID if provided)
      if (driveFileIdInput.trim()) {
        const res = await fetch(`/api/admin/pdf/${productId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            driveFileId: driveFileIdInput.trim(),
            fileName: file.name,
            fileSize: file.size,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Gagal menyimpan referensi Drive File ID privat.');
        }
        setAsset(data.data);
      } else {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch(`/api/admin/pdf/${productId}`, {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(
            data.error ||
              'Gagal mengunggah PDF original. Untuk PDF > 4 MB di Vercel, upload dulu ke Google Drive privat lalu isi File ID-nya.'
          );
        }
        setAsset(data.data);
      }

      // 2. Convert pages to WebP and upload one by one
      await convertPdfAndUploadPages(file);
      await fetchMeta();
      setSuccessMsg('PDF original tersimpan secara privat & seluruh halaman siap dibaca online!');
    } catch (err: any) {
      const msg = err?.message || 'Gagal memproses PDF.';
      setErrorMsg(msg);
      await fetch(`/api/admin/pdf/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversionStatus: 'FAILED',
          conversionError: msg,
        }),
      }).catch(() => {});
      await fetchMeta();
    } finally {
      setProcessing(false);
    }
  };

  const handleRetryConversion = async () => {
    if (!selectedFile) {
      fileInputRef.current?.click();
      return;
    }
    setErrorMsg('');
    setSuccessMsg('');
    setProcessing(true);
    try {
      await convertPdfAndUploadPages(selectedFile);
      await fetchMeta();
      setSuccessMsg('Konversi ulang PDF berhasil!');
    } catch (err: any) {
      const msg = err?.message || 'Gagal mengulang konversi PDF.';
      setErrorMsg(msg);
      await fetch(`/api/admin/pdf/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversionStatus: 'FAILED',
          conversionError: msg,
        }),
      }).catch(() => {});
      await fetchMeta();
    } finally {
      setProcessing(false);
    }
  };

  const handleDeleteAssets = async (deleteOriginal: boolean) => {
    const confirmText = deleteOriginal
      ? 'Hapus PDF original beserta seluruh halaman WebP hasil konversi?'
      : 'Hapus seluruh aset halaman WebP hasil konversi? (PDF original tetap aman)';
    if (!window.confirm(confirmText)) return;

    setProcessing(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await fetch(
        `/api/admin/pdf/${productId}${deleteOriginal ? '?deleteOriginal=true' : ''}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Gagal menghapus aset PDF.');
      setSuccessMsg(data.message);
      await fetchMeta();
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const statusBadge = () => {
    if (!asset) return null;
    const map = {
      PENDING: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300',
      PROCESSING: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300',
      COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300',
      FAILED: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300',
    };
    return (
      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${map[asset.conversionStatus]}`}>
        {asset.conversionStatus}
      </span>
    );
  };

  return (
    <div className="rounded-2xl border border-emerald-200 bg-white p-6 space-y-5 shadow-sm dark:border-emerald-900/60 dark:bg-slate-900">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-emerald-600" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              PDF Reader Online (Baca Gratis, Unduh Berbayar)
            </h3>
            <p className="text-[11px] text-slate-500">
              PDF original disimpan privat; setiap halaman otomatis dikonversi ke WebP agar bisa dibaca online tanpa membocorkan file asli.
            </p>
          </div>
        </div>
        {statusBadge()}
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Existing PDF Metadata */}
      {loadingMeta ? (
        <div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      ) : asset ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 text-xs dark:border-slate-800 dark:bg-slate-950/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <FileText className="h-4 w-4 text-emerald-600" />
              <span className="break-all">{asset.originalFileName}</span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <ShieldCheck className="h-3 w-3 text-emerald-600" />
              Privat ({asset.storageProvider})
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <div>
              <p className="text-slate-400">Ukuran File</p>
              <p className="font-bold text-slate-800 dark:text-slate-200">
                {formatFileSize(asset.originalFileSize || 0)}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Halaman</p>
              <p className="font-bold text-slate-800 dark:text-slate-200">
                {asset.convertedPages} / {asset.pageCount} WebP
              </p>
            </div>
            <div>
              <p className="text-slate-400">Resolusi</p>
              <p className="font-bold text-slate-800 dark:text-slate-200">
                {asset.resolutionWidth && asset.resolutionHeight
                  ? `${asset.resolutionWidth}×${asset.resolutionHeight}`
                  : '-'}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Konversi Terakhir</p>
              <p className="font-bold text-slate-800 dark:text-slate-200">
                {asset.lastConvertedAt ? formatIndonesianDateTime(asset.lastConvertedAt) : '-'}
              </p>
            </div>
          </div>

          {asset.conversionError && (
            <p className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
              Error: {asset.conversionError}
            </p>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            {asset.conversionStatus === 'COMPLETED' && productSlug && (
              <a
                href={`/baca/${productSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Buka PDF Reader</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <button
              type="button"
              disabled={processing}
              onClick={handleRetryConversion}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Ulangi Konversi</span>
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={() => handleDeleteAssets(false)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-700 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Hapus Aset WebP</span>
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={() => handleDeleteAssets(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Hapus PDF</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* Progress Bar */}
      {processing && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2 dark:border-emerald-900 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              {progressText}
            </span>
            <span>{progressPercent}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-100 dark:bg-emerald-900/50">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Optional Private Drive File ID (for PDFs > 4 MB on Vercel) */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => setShowDriveInput((v) => !v)}
          className="text-[11px] font-semibold text-emerald-600 hover:underline"
        >
          {showDriveInput
            ? '− Sembunyikan opsi Google Drive File ID privat'
            : '+ PDF besar (> 4 MB)? Masukkan Google Drive File ID privat'}
        </button>
        {showDriveInput && (
          <input
            type="text"
            value={driveFileIdInput}
            onChange={(e) => setDriveFileIdInput(e.target.value)}
            placeholder="Tempel File ID Google Drive privat (opsional)"
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        )}
      </div>

      {/* Upload / Replace File Button */}
      <div>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleUploadAndConvert(f);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          disabled={processing}
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 px-4 py-4 text-xs font-bold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-300 transition-colors"
        >
          <UploadCloud className="h-5 w-5" />
          <span>
            {asset ? 'Ganti File PDF & Konversi Ulang ke WebP' : 'Pilih & Unggah File PDF (Konversi Otomatis ke WebP)'}
          </span>
        </button>
      </div>
    </div>
  );
}
