import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  FilePlus,
  FileText,
  FolderOpen,
  Globe,
  HardDrive,
  Image as ImageIcon,
  RotateCcw,
  Save,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AssetSlotKey,
  CustomPublicDocument,
  ResolvedAssetUrls,
  SiteConfig,
  StoredFileMeta,
} from '../types';
import {
  ASSET_SLOT_DESCRIPTORS,
  createDefaultSiteConfig,
  saveUploadedFile,
} from '../lib/db';

interface AssetManagerPanelProps {
  siteConfig: SiteConfig;
  resolvedAssets: ResolvedAssetUrls;
  adminName: string;
  onUpdateSiteConfig: (next: SiteConfig) => void;
  onPreviewFile: (file: StoredFileMeta, title?: string) => void;
  onPreviewUrl: (url: string, title: string, kind: 'image' | 'pdf') => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

export const AssetManagerPanel: React.FC<AssetManagerPanelProps> = ({
  siteConfig,
  resolvedAssets,
  adminName,
  onUpdateSiteConfig,
  onPreviewFile,
  onPreviewUrl,
  onExportBackup,
  onImportBackup,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'img' | 'docs' | 'identity' | 'backup'>('img');
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);

  // Extra public document upload form
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<CustomPublicDocument['category']>('Panduan');
  const [docDesc, setDocDesc] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docSaving, setDocSaving] = useState(false);

  // Identity & Settings Form State
  const [formCfg, setFormCfg] = useState<SiteConfig>(siteConfig);

  const imageSlots = ASSET_SLOT_DESCRIPTORS.filter((d) => d.kind === 'image');
  const coreDocSlots = ASSET_SLOT_DESCRIPTORS.filter((d) => d.kind === 'pdf');

  const handleReplaceSlotFile = async (slot: AssetSlotKey, file: File | undefined) => {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      onNotify('Ukuran file maksimal 15 MB.', 'error');
      return;
    }
    setUploadingSlot(slot);
    try {
      const meta = await saveUploadedFile(file, adminName);
      const next: SiteConfig = {
        ...siteConfig,
        customAssets: {
          ...siteConfig.customAssets,
          [slot]: meta,
        },
      };
      onUpdateSiteConfig(next);
      setFormCfg(next);
      onNotify(`File aset "${file.name}" berhasil diunggah dan langsung aktif di website!`, 'success');
    } catch {
      onNotify('Gagal mengunggah file aset.', 'error');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleResetSlot = (slot: AssetSlotKey, title: string) => {
    if (!window.confirm(`Kembalikan "${title}" ke file bawaan awal?`)) return;
    const nextAssets = { ...siteConfig.customAssets };
    delete nextAssets[slot];
    const next: SiteConfig = {
      ...siteConfig,
      customAssets: nextAssets,
    };
    onUpdateSiteConfig(next);
    setFormCfg(next);
    onNotify(`"${title}" dikembalikan ke file bawaan.`, 'info');
  };

  const handleAddExtraDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docFile || !docTitle.trim()) return;
    setDocSaving(true);
    try {
      const meta = await saveUploadedFile(docFile, adminName);
      const newDoc: CustomPublicDocument = {
        id: `DOC_${Date.now()}`,
        title: docTitle.trim(),
        category: docCategory,
        description: docDesc.trim() || undefined,
        file: meta,
        published: true,
      };
      const next: SiteConfig = {
        ...siteConfig,
        extraDocuments: [newDoc, ...(siteConfig.extraDocuments || [])],
      };
      onUpdateSiteConfig(next);
      setFormCfg(next);
      setDocTitle('');
      setDocDesc('');
      setDocFile(null);
      onNotify(`Dokumen "${newDoc.title}" berhasil ditambahkan ke daftar unduhan publik!`, 'success');
    } catch {
      onNotify('Gagal mengunggah dokumen tambahan.', 'error');
    } finally {
      setDocSaving(false);
    }
  };

  const handleToggleExtraDocPublish = (id: string) => {
    const next: SiteConfig = {
      ...siteConfig,
      extraDocuments: (siteConfig.extraDocuments || []).map((d) =>
        d.id === id ? { ...d, published: !d.published } : d
      ),
    };
    onUpdateSiteConfig(next);
    setFormCfg(next);
  };

  const handleDeleteExtraDoc = (id: string) => {
    if (!window.confirm('Hapus dokumen ini dari daftar unduhan?')) return;
    const next: SiteConfig = {
      ...siteConfig,
      extraDocuments: (siteConfig.extraDocuments || []).filter((d) => d.id !== id),
    };
    onUpdateSiteConfig(next);
    setFormCfg(next);
    onNotify('Dokumen dihapus.', 'info');
  };

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    const next: SiteConfig = {
      ...formCfg,
      customAssets: siteConfig.customAssets,
      extraDocuments: siteConfig.extraDocuments,
    };
    onUpdateSiteConfig(next);
    onNotify('Pengaturan identitas header, pejabat, dan kontak website berhasil disimpan!', 'success');
  };

  return (
    <div className="space-y-5">
      {/* cPanel Style Directory Bar */}
      <div className="rounded-2xl bg-slate-900 p-4 text-white shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600/30 border border-teal-400/40">
            <FolderOpen className="h-5 w-5 text-emerald-300" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-300">
              <span>cPanel Web File Manager</span>
              <span>•</span>
              <span>
                {subTab === 'img' && '/public_html/assets/img/'}
                {subTab === 'docs' && '/public_html/assets/dokumen/'}
                {subTab === 'identity' && '/public_html/config/identitas_website'}
                {subTab === 'backup' && '/backup_restore/'}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Ganti gambar header, logo, sertifikat, buku panduan PDF, template surat, atau unggah dokumen publik baru tanpa menyentuh kode.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs font-bold">
          {[
            ['img', 'Gambar & Header', ImageIcon],
            ['docs', 'Dokumen & Template PDF', FileText],
            ['identity', 'Teks Header & Kontak', Globe],
            ['backup', 'Backup & Restore', HardDrive],
          ].map(([key, lbl, IconComp]) => {
            const Icon = IconComp as React.ElementType;
            const active = subTab === key;
            return (
              <button
                key={key as string}
                type="button"
                onClick={() => setSubTab(key as typeof subTab)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition cursor-pointer ${
                  active ? 'bg-emerald-400 text-slate-950' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {lbl as string}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: IMAGE ASSETS MANAGER */}
      {subTab === 'img' && (
        <div className="space-y-4">
          {/* Announcement Popup Switch */}
          <div className="rounded-2xl bg-white p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <div className="font-extrabold text-slate-900">
                Pengaturan Popup Pengumuman Beranda (`popup2.jpeg`)
              </div>
              <p className="text-slate-500">
                Jika diaktifkan, poster pengumuman/IKM akan otomatis tampil saat pengunjung pertama kali membuka halaman depan.
              </p>
            </div>
            <label className="inline-flex items-center gap-2.5 font-bold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={siteConfig.showAnnouncementPopup}
                onChange={(e) => {
                  const next = { ...siteConfig, showAnnouncementPopup: e.target.checked };
                  onUpdateSiteConfig(next);
                  setFormCfg(next);
                  onNotify(
                    e.target.checked
                      ? 'Popup pengumuman beranda diaktifkan.'
                      : 'Popup pengumuman otomatis dinonaktifkan.',
                    'info'
                  );
                }}
                className="h-4 w-4 accent-teal-700"
              />
              <span>{siteConfig.showAnnouncementPopup ? 'Popup Otomatis Aktif' : 'Popup Otomatis Nonaktif'}</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {imageSlots.map((slot) => {
              const customMeta = siteConfig.customAssets?.[slot.key];
              const currentUrl = resolvedAssets[slot.key];
              const isUploading = uploadingSlot === slot.key;

              return (
                <div
                  key={slot.key}
                  className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-44 bg-slate-100 border-b border-slate-200 flex items-center justify-center p-2 overflow-hidden">
                      <img
                        src={currentUrl}
                        alt={slot.title}
                        className="max-h-full max-w-full object-contain rounded-lg"
                      />
                      <span
                        className={`absolute top-2.5 right-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold shadow-xs ${
                          customMeta
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-900/75 text-slate-100'
                        }`}
                      >
                        {customMeta ? 'Kustom Aktif' : 'File Bawaan'}
                      </span>
                    </div>

                    <div className="p-4 space-y-1.5 text-xs">
                      <div className="font-mono text-[11px] text-teal-700 font-semibold">
                        {slot.folder}
                        {customMeta ? customMeta.name : slot.fileNameHint}
                      </div>
                      <h4 className="font-extrabold text-slate-900 text-sm">{slot.title}</h4>
                      <p className="text-slate-500 leading-relaxed">{slot.description}</p>
                      {customMeta && (
                        <p className="text-[11px] text-emerald-700 font-semibold">
                          Diperbarui: {(customMeta.size / 1024).toFixed(1)} KB •{' '}
                          {new Date(customMeta.uploadedAt).toLocaleDateString('id-ID')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-slate-100 bg-slate-50 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          customMeta
                            ? onPreviewFile(customMeta, slot.title)
                            : onPreviewUrl(currentUrl, slot.title, 'image')
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" /> Lihat
                      </button>
                      <a
                        href={currentUrl}
                        download={customMeta?.name || slot.fileNameHint}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </a>
                      {customMeta && (
                        <button
                          type="button"
                          onClick={() => handleResetSlot(slot.key, slot.title)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                          title="Kembalikan ke gambar bawaan"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <label className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 font-bold text-white hover:bg-teal-800 cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{isUploading ? 'Mengunggah...' : 'Ganti Gambar'}</span>
                      <input
                        type="file"
                        accept={slot.accept}
                        disabled={isUploading}
                        onChange={(e) => handleReplaceSlotFile(slot.key, e.target.files?.[0])}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: CORE DOCUMENTS & PUBLIC DOWNLOAD CENTER */}
      {subTab === 'docs' && (
        <div className="space-y-6">
          {/* Core System Documents */}
          <div className="rounded-2xl bg-white p-5 border border-slate-200 space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                1. Dokumen Sistem Utama (`/public_html/assets/dokumen/`)
              </h3>
              <p className="text-xs text-slate-500">
                Dokumen resmi yang terhubung langsung ke tombol Buku Panduan di Header dan Template Surat Permohonan di Formulir Pengajuan.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {coreDocSlots.map((slot) => {
                const customMeta = siteConfig.customAssets?.[slot.key];
                const currentUrl = resolvedAssets[slot.key];
                const isUploading = uploadingSlot === slot.key;

                return (
                  <div
                    key={slot.key}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-teal-700">
                          {slot.folder}
                          {customMeta ? customMeta.name : slot.fileNameHint}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            customMeta
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {customMeta ? 'Dokumen Kustom' : 'Dokumen Bawaan'}
                        </span>
                      </div>
                      <h4 className="font-extrabold text-slate-900 text-sm">{slot.title}</h4>
                      <p className="text-slate-500">{slot.description}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            customMeta
                              ? onPreviewFile(customMeta, slot.title)
                              : onPreviewUrl(currentUrl, slot.title, 'pdf')
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" /> Buka Dokumen
                        </button>
                        {customMeta && (
                          <button
                            type="button"
                            onClick={() => handleResetSlot(slot.key, slot.title)}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Default
                          </button>
                        )}
                      </div>

                      <label className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 font-bold text-white hover:bg-teal-800 cursor-pointer">
                        <Upload className="h-3.5 w-3.5" />
                        <span>{isUploading ? 'Mengunggah...' : 'Upload Pengganti'}</span>
                        <input
                          type="file"
                          accept={slot.accept}
                          disabled={isUploading}
                          onChange={(e) => handleReplaceSlotFile(slot.key, e.target.files?.[0])}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Extra Public Documents Upload Manager */}
          <div className="rounded-2xl bg-white p-5 border border-slate-200 space-y-4 text-xs">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <FilePlus className="h-4 w-4 text-teal-700" />
                2. Upload Dokumen / Formulir / Pengumuman Tambahan untuk Pelanggan
              </h3>
              <p className="text-slate-500">
                Unggah brosur tarif, SOP pengemasan sampel, SK pelayanan, atau pengumuman PDF/Gambar baru agar dapat diunduh pelanggan di halaman depan.
              </p>
            </div>

            <form onSubmit={handleAddExtraDoc} className="grid grid-cols-1 md:grid-cols-12 gap-3 rounded-2xl bg-slate-50 p-4 border border-slate-200">
              <div className="md:col-span-4">
                <label className="font-bold text-slate-700 mb-1 block">Judul Dokumen *</label>
                <input
                  type="text"
                  required
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="Contoh: SOP Pengiriman & Kemasan Sampel"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div className="md:col-span-3">
                <label className="font-bold text-slate-700 mb-1 block">Kategori</label>
                <select
                  value={docCategory}
                  onChange={(e) => setDocCategory(e.target.value as CustomPublicDocument['category'])}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold"
                >
                  <option value="Panduan">Panduan</option>
                  <option value="Formulir / Template">Formulir / Template</option>
                  <option value="Pengumuman">Pengumuman</option>
                  <option value="Dokumen Mutu">Dokumen Mutu</option>
                </select>
              </div>
              <div className="md:col-span-5">
                <label className="font-bold text-slate-700 mb-1 block">Pilih File (PDF, DOCX, XLSX, PNG, JPG) *</label>
                <input
                  type="file"
                  required
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                  className="w-full rounded-xl border border-slate-300 bg-white p-1.5"
                />
              </div>
              <div className="md:col-span-9">
                <input
                  type="text"
                  value={docDesc}
                  onChange={(e) => setDocDesc(e.target.value)}
                  placeholder="Keterangan singkat dokumen (opsional)..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div className="md:col-span-3">
                <button
                  type="submit"
                  disabled={!docFile || docSaving}
                  className="w-full rounded-xl bg-teal-700 py-2 font-extrabold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                >
                  {docSaving ? 'Mengunggah...' : '+ Tambah Dokumen'}
                </button>
              </div>
            </form>

            {(siteConfig.extraDocuments || []).length === 0 ? (
              <p className="text-center text-slate-400 py-4">
                Belum ada dokumen publik tambahan yang diunggah.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl overflow-hidden">
                {siteConfig.extraDocuments.map((doc) => (
                  <div key={doc.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-white hover:bg-slate-50">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                          {doc.category}
                        </span>
                        <strong className="text-slate-900">{doc.title}</strong>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {doc.file.name} ({(doc.file.size / 1024).toFixed(1)} KB)
                        {doc.description ? ` • ${doc.description}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleExtraDocPublish(doc.id)}
                        className={`rounded-lg px-2.5 py-1 font-bold cursor-pointer ${
                          doc.published
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {doc.published ? 'Tampil di Publik' : 'Disembunyikan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onPreviewFile(doc.file, doc.title)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        Lihat
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExtraDoc(doc.id)}
                        className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: WEBSITE HEADER TEXT, OFFICIAL SIGNER & CONTACT SETTINGS */}
      {subTab === 'identity' && (
        <form onSubmit={handleSaveIdentity} className="rounded-2xl bg-white p-6 border border-slate-200 space-y-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Settings className="h-4 w-4 text-teal-700" />
                Pengaturan Teks Header, Pejabat Penandatangan & Kontak Layanan
              </h3>
              <p className="text-slate-500">
                Perubahan di sini langsung diterapkan pada halaman depan, footer, WhatsApp pengaduan, dan dokumen resmi F 7.1.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!window.confirm('Kembalikan teks identitas ke pengaturan standar BRMP Unggas?')) return;
                const def = createDefaultSiteConfig();
                setFormCfg({
                  ...def,
                  customAssets: siteConfig.customAssets,
                  extraDocuments: siteConfig.extraDocuments,
                });
              }}
              className="rounded-xl border border-slate-300 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Reset Teks Default
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-slate-700 mb-1 block">Judul Utama Aplikasi (Header & Hero)</label>
              <input
                type="text"
                required
                value={formCfg.appName}
                onChange={(e) => setFormCfg({ ...formCfg, appName: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 mb-1 block">Nomor Akreditasi KAN</label>
              <input
                type="text"
                required
                value={formCfg.accreditationNumber}
                onChange={(e) => setFormCfg({ ...formCfg, accreditationNumber: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-bold text-slate-700 mb-1 block">Subjudul Kepanjangan Aplikasi</label>
              <input
                type="text"
                required
                value={formCfg.appSubtitle}
                onChange={(e) => setFormCfg({ ...formCfg, appSubtitle: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-bold text-slate-700 mb-1 block">Deskripsi Paragraf Hero Header</label>
              <textarea
                rows={3}
                required
                value={formCfg.heroDescription}
                onChange={(e) => setFormCfg({ ...formCfg, heroDescription: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-3"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 mb-1 block">Nama Balai / Instansi</label>
              <input
                type="text"
                required
                value={formCfg.institutionName}
                onChange={(e) => setFormCfg({ ...formCfg, institutionName: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 mb-1 block">Nama Unit Laboratorium</label>
              <input
                type="text"
                required
                value={formCfg.labName}
                onChange={(e) => setFormCfg({ ...formCfg, labName: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 mb-1 block">
                Nama Manajer Teknis (Penandatangan Kontrak F 7.1)
              </label>
              <input
                type="text"
                required
                value={formCfg.manajerTeknis}
                onChange={(e) => setFormCfg({ ...formCfg, manajerTeknis: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-semibold"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 mb-1 block">
                Nomor WhatsApp Layanan (Format 628xxx untuk Link Chat)
              </label>
              <input
                type="text"
                required
                value={formCfg.whatsappNumber}
                onChange={(e) => setFormCfg({ ...formCfg, whatsappNumber: e.target.value.replace(/\D/g, '') })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 mb-1 block">Teks Tampilan WhatsApp di Footer</label>
              <input
                type="text"
                value={formCfg.whatsappDisplay}
                onChange={(e) => setFormCfg({ ...formCfg, whatsappDisplay: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 mb-1 block">Email Resmi Pelayanan</label>
              <input
                type="email"
                value={formCfg.emailLayanan}
                onChange={(e) => setFormCfg({ ...formCfg, emailLayanan: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 mb-1 block">Jam Operasional</label>
              <input
                type="text"
                value={formCfg.jamOperasional}
                onChange={(e) => setFormCfg({ ...formCfg, jamOperasional: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 mb-1 block">Link Video Tutorial Penggunaan</label>
              <input
                type="url"
                value={formCfg.videoPanduanUrl}
                onChange={(e) => setFormCfg({ ...formCfg, videoPanduanUrl: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-bold text-slate-700 mb-1 block">Alamat Lengkap Balai / Laboratorium</label>
              <input
                type="text"
                value={formCfg.alamatLengkap}
                onChange={(e) => setFormCfg({ ...formCfg, alamatLengkap: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-2.5 font-extrabold text-white shadow-sm hover:bg-teal-800 cursor-pointer"
            >
              <Save className="h-4 w-4" /> Simpan Seluruh Pengaturan Website
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: FULL CPANEL BACKUP & RESTORE */}
      {subTab === 'backup' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-2xl bg-white p-6 border border-slate-200 space-y-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
              <Download className="h-5 w-5" />
            </div>
            <h4 className="text-sm font-extrabold text-slate-900">
              Ekspor Backup Penuh (Database + Semua Gambar & Dokumen)
            </h4>
            <p className="text-slate-500 leading-relaxed">
              Mengunduh seluruh data pengajuan, akun pelanggan, pengaturan website, serta seluruh gambar header dan dokumen PDF kustom ke dalam satu file arsip `.json`.
            </p>
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 font-extrabold text-white hover:bg-teal-800 cursor-pointer"
            >
              <Download className="h-4 w-4" /> Unduh Backup Lengkap (.JSON)
            </button>
          </div>

          <div className="rounded-2xl bg-white p-6 border border-slate-200 space-y-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 border border-blue-200">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h4 className="text-sm font-extrabold text-slate-900">
              Restore / Impor File Backup (.JSON)
            </h4>
            <p className="text-slate-500 leading-relaxed">
              Pulihkan atau pindahkan seluruh konfigurasi aset gambar, dokumen, dan database dari file backup KRYPTON sebelumnya.
            </p>
            <label className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 font-extrabold text-white hover:bg-blue-700 cursor-pointer">
              <Upload className="h-4 w-4" /> Pilih File Backup (.JSON)
              <input
                type="file"
                accept="application/json,.json"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onImportBackup(f);
                }}
                className="hidden"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
