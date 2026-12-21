import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, FileText, Loader2, X } from 'lucide-react';
import type { StoredFileMeta } from '../types';
import { getStoredFileDataUrl } from '../lib/db';

interface FilePreviewModalProps {
  file: StoredFileMeta | null;
  title?: string;
  onClose: () => void;
}

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({ file, title, onClose }) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [rawDataUrl, setRawDataUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    let createdBlobUrl: string | null = null;

    if (!file) {
      setBlobUrl(null);
      setRawDataUrl(null);
      return;
    }

    setLoading(true);
    getStoredFileDataUrl(file.fileId, file.driveFileId)
      .then(async (dataUrl) => {
        if (!active) return;
        if (!dataUrl) {
          setLoading(false);
          return;
        }
        setRawDataUrl(dataUrl);
        try {
          const res = await fetch(dataUrl);
          const blob = await res.blob();
          createdBlobUrl = URL.createObjectURL(blob);
          setBlobUrl(createdBlobUrl);
        } catch {
          setBlobUrl(dataUrl);
        }
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdBlobUrl) {
        URL.revokeObjectURL(createdBlobUrl);
      }
    };
  }, [file]);

  if (!file) return null;

  const isImage = file.mimeType.startsWith('image/');
  const isPdf = file.mimeType === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-3 sm:p-5 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-slate-800 flex items-center gap-2">
              <FileText className="h-4 w-4 text-teal-700 shrink-0" />
              {title || file.name}
            </h3>
            <p className="truncate text-xs text-slate-500">
              {file.name} • {(file.size / 1024).toFixed(1)} KB • Diunggah oleh {file.uploadedBy}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {file.driveViewUrl && (
              <a
                href={file.driveViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Google Drive
              </a>
            )}
            {(blobUrl || rawDataUrl) && (
              <>
                {blobUrl && (
                  <a
                    href={blobUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Tab Baru
                  </a>
                )}
                <a
                  href={blobUrl || rawDataUrl || '#'}
                  download={file.name}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 shadow-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh File
                </a>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-800 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-100 p-3 sm:p-4 min-h-[55vh] flex items-center justify-center">
          {loading ? (
            <div className="flex flex-col items-center gap-2 text-slate-500">
              <Loader2 className="h-7 w-7 animate-spin text-teal-700" />
              <span className="text-xs font-medium">Memuat pratinjau dokumen...</span>
            </div>
          ) : !blobUrl && !rawDataUrl ? (
            <div className="text-center text-sm text-slate-500 p-8 max-w-md">
              Berkas tidak ditemukan di browser ini. Pastikan konektor Google Drive & Google Sheets pada{' '}
              <code className="font-mono text-xs bg-slate-200 px-1.5 py-0.5 rounded">src/config/cloudConfig.ts</code>{' '}
              sudah aktif agar berkas dapat diambil dari Google Drive terpusat.
            </div>
          ) : isImage ? (
            <img
              src={blobUrl || rawDataUrl!}
              alt={file.name}
              className="max-h-[72vh] w-auto rounded-xl border border-slate-200 bg-white object-contain shadow-md"
            />
          ) : isPdf ? (
            <iframe
              src={blobUrl || rawDataUrl!}
              title={file.name}
              className="h-[72vh] w-full rounded-xl border border-slate-300 bg-white shadow-xs"
            />
          ) : (
            <div className="rounded-2xl bg-white p-8 text-center shadow-sm border border-slate-200 max-w-md">
              <FileText className="mx-auto h-12 w-12 text-teal-700 mb-3" />
              <p className="font-semibold text-slate-800 text-sm mb-1">{file.name}</p>
              <p className="text-xs text-slate-500 mb-4">
                Format dokumen ini siap diunduh ke perangkat Anda.
              </p>
              <a
                href={blobUrl || rawDataUrl!}
                download={file.name}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-800"
              >
                <Download className="h-4 w-4" />
                Unduh Sekarang
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
