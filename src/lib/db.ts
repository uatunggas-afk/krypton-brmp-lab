import type {
  AssetSlotKey,
  BillingStatus,
  ComplaintF79,
  ResolvedAssetUrls,
  SiteConfig,
  StatusHistoryEntry,
  StoredFileMeta,
  Submission,
  TestingStatus,
  UserAccount,
} from '../types';

const DB_NAME = 'krypton_brmp_prod_v5';
const DB_VERSION = 1;
const STATE_STORE = 'app_state';
const FILE_STORE = 'files';
const STATE_KEY = 'krypton_prod_state_v5';
const SESSION_KEY = 'krypton_prod_session_v5';
const CHANNEL_NAME = 'krypton_brmp_prod_sync_v5';

export interface KryptonDatabaseState {
  users: UserAccount[];
  submissions: Submission[];
  complaints: ComplaintF79[];
  siteConfig: SiteConfig;
  updatedAt: string;
}

export const DEFAULT_ASSET_URLS: ResolvedAssetUrls = {
  logo: './assets/img/logo.png',
  heroBg: './assets/img/bg-lab.jpg',
  heroCardImg: './assets/img/laboran.jpeg',
  sertifikatAkreditasi: './assets/img/sertifikat-akreditasi.png',
  lampiranAkreditasi: './assets/img/lampiran-akreditasi.png',
  strukturOrganisasi: './assets/img/struktur-organisasi.png',
  posterPengumuman: './assets/img/popup2.jpeg',
  bukuPanduanPdf: './assets/panduan/buku-panduan.pdf',
  templateSuratPdf: './assets/template/template_surat_permohonan.pdf',
};

export interface AssetSlotDescriptor {
  key: AssetSlotKey;
  folder: '/public_html/assets/img/' | '/public_html/assets/dokumen/';
  fileNameHint: string;
  title: string;
  description: string;
  accept: string;
  kind: 'image' | 'pdf';
}

export const ASSET_SLOT_DESCRIPTORS: AssetSlotDescriptor[] = [
  {
    key: 'logo',
    folder: '/public_html/assets/img/',
    fileNameHint: 'logo.png',
    title: 'Logo Utama Website & Kop Dokumen',
    description: 'Tampil pada Navbar, Halaman Login, Invoice SIMPONI, dan Kop Kontrak F 7.1.',
    accept: 'image/png,image/jpeg,image/webp,image/svg+xml',
    kind: 'image',
  },
  {
    key: 'heroBg',
    folder: '/public_html/assets/img/',
    fileNameHint: 'bg-lab.jpg',
    title: 'Gambar Background Header / Hero Beranda',
    description: 'Gambar latar belakang utama pada bagian atas (Hero Header) halaman depan.',
    accept: 'image/png,image/jpeg,image/webp',
    kind: 'image',
  },
  {
    key: 'heroCardImg',
    folder: '/public_html/assets/img/',
    fileNameHint: 'laboran.jpeg',
    title: 'Foto Kartu Header (Suasana Laboratorium)',
    description: 'Foto kegiatan analis/instrumen di sisi kanan header halaman depan.',
    accept: 'image/png,image/jpeg,image/webp',
    kind: 'image',
  },
  {
    key: 'sertifikatAkreditasi',
    folder: '/public_html/assets/img/',
    fileNameHint: 'sertifikat-akreditasi.png',
    title: 'Sertifikat Akreditasi KAN (ISO/IEC 17025)',
    description: 'Gambar sertifikat akreditasi laboratorium yang dapat diperbesar pengunjung.',
    accept: 'image/png,image/jpeg,image/webp',
    kind: 'image',
  },
  {
    key: 'lampiranAkreditasi',
    folder: '/public_html/assets/img/',
    fileNameHint: 'lampiran-akreditasi.png',
    title: 'Lampiran Lingkup Akreditasi',
    description: 'Gambar lampiran daftar parameter terakreditasi di halaman profil.',
    accept: 'image/png,image/jpeg,image/webp',
    kind: 'image',
  },
  {
    key: 'strukturOrganisasi',
    folder: '/public_html/assets/img/',
    fileNameHint: 'struktur-organisasi.png',
    title: 'Bagan Struktur Organisasi',
    description: 'Gambar bagan tata kelola dan struktur organisasi balai/laboratorium.',
    accept: 'image/png,image/jpeg,image/webp',
    kind: 'image',
  },
  {
    key: 'posterPengumuman',
    folder: '/public_html/assets/img/',
    fileNameHint: 'popup2.jpeg',
    title: 'Poster Pengumuman / Banner IKM',
    description: 'Gambar poster pengumuman/IKM yang tampil pada popup beranda.',
    accept: 'image/png,image/jpeg,image/webp',
    kind: 'image',
  },
  {
    key: 'bukuPanduanPdf',
    folder: '/public_html/assets/dokumen/',
    fileNameHint: 'buku-panduan.pdf',
    title: 'Dokumen Buku Panduan Pelanggan (.PDF)',
    description: 'Berkas PDF buku panduan penggunaan aplikasi pada menu atas beranda.',
    accept: 'application/pdf,.pdf',
    kind: 'pdf',
  },
  {
    key: 'templateSuratPdf',
    folder: '/public_html/assets/dokumen/',
    fileNameHint: 'template_surat_permohonan.pdf',
    title: 'Template Surat Permohonan Pengujian (.PDF / .DOCX)',
    description: 'Berkas contoh/template surat permohonan pada formulir pengajuan pelanggan.',
    accept: '.pdf,.doc,.docx,application/pdf',
    kind: 'pdf',
  },
];

export function createDefaultSiteConfig(): SiteConfig {
  return {
    appName: 'KRYPTON',
    appSubtitle: 'Konektivitas Registrasi, Informasi & Pelaporan Laboratorium Terpadu Online',
    heroDescription:
      'Layanan digital pengujian Pakan Ternak, Bahan Pakan Ternak, dan Cairan Rumen pada Balai Perakitan dan Pengujian Unggas dan Aneka Ternak (BRMP Unggas). Pengajuan sampel, tanda tangan kontrak F 7.1, penerbitan & unggah Billing PNBP SIMPONI, hingga unduh LHU PDF resmi dalam satu alur transparan.',
    institutionName: 'Balai Perakitan dan Pengujian Unggas dan Aneka Ternak (BRMP Unggas)',
    labName: 'Laboratorium Pelayanan Kimia',
    accreditationNumber: 'LP-347-IDN',
    manajerTeknis: 'Devi Alfionita, S.Si',
    whatsappNumber: '6285888245075',
    whatsappDisplay: '(+62) 858 8824 5075 (Chat Only)',
    faxDisplay: '(+62) 251 8240754',
    emailLayanan: 'brmp.unggas@pertanian.go.id',
    jamOperasional: 'Senin–Jumat 08.00 – 17.00 WIB',
    alamatLengkap:
      'Jl. Raya Veteran III No.1, Banjarwaru, Kecamatan Ciawi, Kabupaten Bogor, Jawa Barat 16720',
    videoPanduanUrl: 'https://canva.link/e2qbg7dtu7wzfw6',
    googleFormIkmUrl: 'https://forms.gle/3unCbFkn76CGYNcp7',
    mapsEmbedUrl:
      'https://maps.google.com/maps?q=Balai%20Pengujian%20Standar%20Instrumen%20Unggas%20dan%20Aneka%20Ternak%20Ciawi&t=&z=15&ie=UTF8&iwloc=&output=embed',
    showAnnouncementPopup: false,
    customAssets: {},
    extraDocuments: [],
  };
}

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';
const GOOGLE_SHEETS_WEBHOOK =
  (import.meta.env.VITE_GOOGLE_SHEETS_WEBHOOK_URL as string | undefined)?.trim() || '';

export function isCloudSyncConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STATE_STORE)) {
        db.createObjectStore(STATE_STORE);
      }
      if (!db.objectStoreNames.contains(FILE_STORE)) {
        db.createObjectStore(FILE_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet<T>(storeName: string, key: string): Promise<T | undefined> {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet<T>(storeName: string, key: string, value: T): Promise<void> {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

const syncChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;
const listeners = new Set<() => void>();

if (syncChannel) {
  syncChannel.onmessage = () => {
    listeners.forEach((fn) => fn());
  };
}

export function subscribeDbChanges(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notifyAllTabs() {
  listeners.forEach((fn) => fn());
  syncChannel?.postMessage({ type: 'DB_UPDATED', ts: Date.now() });
}

export function addWorkingDays(startIso: string, workingDays: number): string {
  const date = new Date(startIso);
  let added = 0;
  while (added < workingDays) {
    date.setDate(date.getDate() + 1);
    const day = date.getDay();
    if (day !== 0 && day !== 6) {
      added++;
    }
  }
  return date.toISOString();
}

export function toRomanMonth(dateIso: string): string {
  const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const m = new Date(dateIso).getMonth();
  return romans[m] || 'I';
}

export function generateNextLpNumber(submissions: Submission[], refDateIso?: string): string {
  const nowIso = refDateIso || new Date().toISOString();
  const year = new Date(nowIso).getFullYear();
  let maxNum = 0;
  for (const s of submissions) {
    if (s.noLp && s.noLp.endsWith(`/${year}`)) {
      const firstPart = s.noLp.split('/')[0] || '';
      const digits = parseInt(firstPart.replace(/\D/g, ''), 10);
      if (!Number.isNaN(digits) && digits > maxNum && digits < 9999) {
        maxNum = digits;
      }
    }
  }
  const next = String(maxNum + 1).padStart(3, '0');
  return `LP${next}/${toRomanMonth(nowIso)}/${year}`;
}

export function generateSimponiBillingCode(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = String(Math.floor(100000 + Math.random() * 899999));
  return `8${y}${m}${d}${rand}`;
}

export async function saveDataUrlFile(
  dataUrl: string,
  name: string,
  mimeType: string,
  size: number,
  uploadedBy: string
): Promise<StoredFileMeta> {
  const fileId = `FILE_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const meta: StoredFileMeta = {
    fileId,
    name,
    mimeType,
    size,
    uploadedAt: new Date().toISOString(),
    uploadedBy,
  };
  await idbSet(FILE_STORE, fileId, dataUrl);

  if (isCloudSyncConfigured()) {
    fetch(`${SUPABASE_URL}/rest/v1/krypton_files`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        file_id: fileId,
        file_name: name,
        mime_type: mimeType,
        size_bytes: size,
        data_url: dataUrl,
        uploaded_by: uploadedBy,
      }),
    }).catch(() => {});
  }

  return meta;
}

export async function saveUploadedFile(file: File, uploadedBy: string): Promise<StoredFileMeta> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  return saveDataUrlFile(dataUrl, file.name, file.type || 'application/octet-stream', file.size, uploadedBy);
}

export async function getStoredFileDataUrl(fileId: string): Promise<string | undefined> {
  const local = await idbGet<string>(FILE_STORE, fileId);
  if (local) return local;

  if (isCloudSyncConfigured()) {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/krypton_files?file_id=eq.${encodeURIComponent(fileId)}&select=data_url`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as { data_url: string }[];
        if (rows[0]?.data_url) {
          await idbSet(FILE_STORE, fileId, rows[0].data_url);
          return rows[0].data_url;
        }
      }
    } catch {
      // fallback silently
    }
  }
  return undefined;
}

export async function resolveSiteAssetUrls(siteConfig?: SiteConfig): Promise<ResolvedAssetUrls> {
  const urls: ResolvedAssetUrls = { ...DEFAULT_ASSET_URLS };
  if (!siteConfig?.customAssets) return urls;

  const entries = Object.entries(siteConfig.customAssets) as [AssetSlotKey, StoredFileMeta | undefined][];
  await Promise.all(
    entries.map(async ([slot, meta]) => {
      if (!meta) return;
      const dataUrl = await getStoredFileDataUrl(meta.fileId);
      if (dataUrl) {
        urls[slot] = dataUrl;
      }
    })
  );
  return urls;
}

function enforceBillingExpirationRules(state: KryptonDatabaseState): boolean {
  let mutated = false;
  const now = Date.now();
  for (const sub of state.submissions) {
    if (
      sub.billingStatus === 'Menunggu Pembayaran' &&
      sub.activeBilling?.expiresAt &&
      new Date(sub.activeBilling.expiresAt).getTime() < now
    ) {
      sub.billingStatus = 'Kedaluwarsa';
      sub.history.push({
        id: `H_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actor: 'Sistem Otomatis KRYPTON',
        actorRole: 'sistem',
        category: 'billing',
        title: 'Masa Berlaku Billing Habis (Kedaluwarsa 7 Hari)',
        note: `Kode Billing ${sub.activeBilling.kodeBilling} melewati tenggat 7 hari. Pelanggan dapat mengajukan penerbitan Billing Baru.`,
      });
      mutated = true;
    }
  }
  return mutated;
}

// Clean Production State: NO fake demo customers or fake submissions!
// Only initial Administrator account (matching original BRMP Lab System: admin / admin123, changeable in Admin Settings).
function createCleanProductionState(): KryptonDatabaseState {
  const nowIso = new Date().toISOString();
  const initialAdmin: UserAccount = {
    id: 'USR_ADMIN_PRIMARY',
    username: 'admin',
    password: 'admin123',
    role: 'admin',
    namaLengkap: 'Administrator Laboratorium BRMP',
    instansi: 'Balai Perakitan dan Pengujian Unggas dan Aneka Ternak (BRMP Unggas)',
    pekerjaan: 'Pengelola Layanan & Bendahara Penerimaan',
    jabatan: 'Administrator & Bendahara PNBP',
    email: 'brmp.unggas@pertanian.go.id',
    noHp: '085888245075',
    alamat: 'Jl. Raya Veteran III No.1, Banjarwaru, Kec. Ciawi, Kab. Bogor, Jawa Barat 16720',
    createdAt: nowIso,
  };

  return {
    users: [initialAdmin],
    submissions: [],
    complaints: [],
    siteConfig: createDefaultSiteConfig(),
    updatedAt: nowIso,
  };
}

export async function loadDatabaseState(): Promise<KryptonDatabaseState> {
  if (isCloudSyncConfigured()) {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/krypton_state_kv?key=eq.${encodeURIComponent(STATE_KEY)}&select=payload`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as { payload: KryptonDatabaseState }[];
        if (rows[0]?.payload) {
          const cloudState: KryptonDatabaseState = {
            ...rows[0].payload,
            siteConfig: {
              ...createDefaultSiteConfig(),
              ...(rows[0].payload.siteConfig || {}),
            },
          };
          enforceBillingExpirationRules(cloudState);
          await idbSet(STATE_STORE, STATE_KEY, cloudState);
          return cloudState;
        }
      }
    } catch {
      // fallback to IndexedDB
    }
  }

  let local = await idbGet<KryptonDatabaseState>(STATE_STORE, STATE_KEY);
  if (!local) {
    local = createCleanProductionState();
    await idbSet(STATE_STORE, STATE_KEY, local);
  } else {
    if (!local.siteConfig) {
      local.siteConfig = createDefaultSiteConfig();
    }
    if (enforceBillingExpirationRules(local)) {
      await idbSet(STATE_STORE, STATE_KEY, local);
    }
  }
  return local;
}

export async function saveDatabaseState(state: KryptonDatabaseState): Promise<void> {
  const next: KryptonDatabaseState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };
  await idbSet(STATE_STORE, STATE_KEY, next);
  notifyAllTabs();

  if (isCloudSyncConfigured()) {
    fetch(`${SUPABASE_URL}/rest/v1/krypton_state_kv`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        key: STATE_KEY,
        payload: next,
        updated_at: next.updatedAt,
      }),
    }).catch(() => {});
  }
}

export async function exportFullBackupJson(state: KryptonDatabaseState): Promise<string> {
  const fileIds = new Set<string>();
  Object.values(state.siteConfig.customAssets || {}).forEach((m) => m && fileIds.add(m.fileId));
  (state.siteConfig.extraDocuments || []).forEach((d) => fileIds.add(d.file.fileId));
  state.submissions.forEach((s) => {
    if (s.suratPermohonan) fileIds.add(s.suratPermohonan.fileId);
    if (s.activeBilling?.fileBilling) fileIds.add(s.activeBilling.fileBilling.fileId);
    s.billingHistory.forEach((b) => b.fileBilling && fileIds.add(b.fileBilling.fileId));
    if (s.paymentProof?.fileBukti) fileIds.add(s.paymentProof.fileBukti.fileId);
    if (s.fileLhu) fileIds.add(s.fileLhu.fileId);
  });
  state.complaints.forEach((c) => {
    if (c.filePendukung) fileIds.add(c.filePendukung.fileId);
    if (c.fileTanggapanAdmin) fileIds.add(c.fileTanggapanAdmin.fileId);
  });

  const filesPayload: Record<string, string> = {};
  for (const fid of fileIds) {
    const dataUrl = await getStoredFileDataUrl(fid);
    if (dataUrl) filesPayload[fid] = dataUrl;
  }

  return JSON.stringify(
    {
      version: 'krypton-brmp-v5',
      exportedAt: new Date().toISOString(),
      state,
      files: filesPayload,
    },
    null,
    2
  );
}

export async function importFullBackupJson(rawJson: string): Promise<KryptonDatabaseState> {
  const parsed = JSON.parse(rawJson) as {
    state: KryptonDatabaseState;
    files?: Record<string, string>;
  };
  if (!parsed?.state?.users) {
    throw new Error('Format file backup tidak valid.');
  }
  if (parsed.files) {
    for (const [fid, dataUrl] of Object.entries(parsed.files)) {
      await idbSet(FILE_STORE, fid, dataUrl);
    }
  }
  const mergedState: KryptonDatabaseState = {
    ...parsed.state,
    siteConfig: {
      ...createDefaultSiteConfig(),
      ...(parsed.state.siteConfig || {}),
    },
  };
  await saveDatabaseState(mergedState);
  return mergedState;
}

export function getSavedSessionUserId(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function setSavedSessionUserId(userId: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(SESSION_KEY, userId);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function syncSampleReceiptToGoogleSheets(sub: Submission): void {
  if (!GOOGLE_SHEETS_WEBHOOK || !sub.noLp) return;
  const payload = {
    tanggal: new Date(sub.createdAt).toLocaleDateString('id-ID'),
    no_lp: sub.noLp,
    nama_pemohon: sub.namaPemohon,
    instansi: sub.namaInstansi,
    jenis_contoh: sub.jenisContoh,
    jumlah_contoh: String(sub.jumlahSampel),
    parameter_selected: sub.parameterLabels.map((p) => p.replace(' (Terakreditasi)', '').trim()),
  };
  fetch(GOOGLE_SHEETS_WEBHOOK, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

export function makeHistory(
  actor: string,
  actorRole: 'pelanggan' | 'admin' | 'sistem',
  category: StatusHistoryEntry['category'],
  title: string,
  note?: string
): StatusHistoryEntry {
  return {
    id: `H_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    actor,
    actorRole,
    category,
    title,
    note,
  };
}

export const TESTING_STAGES_ORDER: TestingStatus[] = [
  'Pengajuan Ditinjau',
  'Sampel Diterima',
  'Preparasi',
  'Analisis',
  'Validasi',
  'Selesai',
];

export function getBillingBadgeMeta(status: BillingStatus): { label: string; colorClass: string } {
  switch (status) {
    case 'Menunggu Billing':
      return { label: 'Menunggu Billing Admin', colorClass: 'bg-slate-100 text-slate-700 border-slate-300' };
    case 'Menunggu Pembayaran':
      return { label: 'Billing Aktif • Menunggu Bayar', colorClass: 'bg-amber-50 text-amber-800 border-amber-300' };
    case 'Menunggu Verifikasi':
      return { label: 'Bukti Bayar Diverifikasi', colorClass: 'bg-sky-50 text-sky-800 border-sky-300' };
    case 'Lunas':
      return { label: 'Lunas Terverifikasi', colorClass: 'bg-emerald-50 text-emerald-800 border-emerald-300' };
    case 'Bukti Ditolak':
      return { label: 'Bukti Bayar Ditolak', colorClass: 'bg-rose-50 text-rose-800 border-rose-300' };
    case 'Kedaluwarsa':
      return { label: 'Billing Kedaluwarsa (7 Hari)', colorClass: 'bg-red-50 text-red-800 border-red-300' };
    case 'Minta Billing Ulang':
      return { label: 'Permintaan Billing Baru', colorClass: 'bg-purple-50 text-purple-800 border-purple-300' };
  }
}

export function getTestingBadgeMeta(status: TestingStatus): { label: string; colorClass: string } {
  switch (status) {
    case 'Pengajuan Ditinjau':
      return { label: '1. Pengajuan Ditinjau', colorClass: 'bg-amber-100 text-amber-900 border-amber-300' };
    case 'Sampel Diterima':
      return { label: '2. Sampel Diterima (Ber-LP)', colorClass: 'bg-cyan-100 text-cyan-900 border-cyan-300' };
    case 'Preparasi':
      return { label: '3. Preparasi Sampel', colorClass: 'bg-blue-100 text-blue-900 border-blue-300' };
    case 'Analisis':
      return { label: '4. Analisis Kimia', colorClass: 'bg-indigo-100 text-indigo-900 border-indigo-300' };
    case 'Validasi':
      return { label: '5. Validasi Manajer Teknis', colorClass: 'bg-violet-100 text-violet-900 border-violet-300' };
    case 'Selesai':
      return { label: '6. Selesai (LHU Terbit)', colorClass: 'bg-emerald-100 text-emerald-900 border-emerald-300' };
    case 'Pengajuan Ditolak':
      return { label: 'Pengajuan Ditolak', colorClass: 'bg-rose-100 text-rose-900 border-rose-300' };
    case 'Dibatalkan Pelanggan':
      return { label: 'Dibatalkan Pelanggan', colorClass: 'bg-slate-200 text-slate-700 border-slate-300' };
  }
}
