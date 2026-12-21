import type {
  BillingStatus,
  ComplaintF79,
  StatusHistoryEntry,
  StoredFileMeta,
  Submission,
  TestingStatus,
  UserAccount,
} from '../types';
import { CLOUD_CONFIG } from '../config/cloudConfig';

const DB_NAME = 'krypton_brmp_prod_v6';
const DB_VERSION = 1;
const STATE_STORE = 'app_state';
const FILE_STORE = 'files';
const STATE_KEY = 'krypton_prod_state_v6';
const SESSION_KEY = 'krypton_prod_session_v6';
const CHANNEL_NAME = 'krypton_brmp_prod_sync_v6';

export interface KryptonDatabaseState {
  users: UserAccount[];
  submissions: Submission[];
  complaints: ComplaintF79[];
  updatedAt: string;
}

const SUPABASE_URL = CLOUD_CONFIG.SUPABASE_PROJECT_URL.replace(/\/+$/, '');
const SUPABASE_KEY = CLOUD_CONFIG.SUPABASE_ANON_PUBLIC_KEY;
const GOOGLE_SHEETS_WEBHOOK = CLOUD_CONFIG.GOOGLE_SHEETS_WEBHOOK_URL;

export function isCloudSyncConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

function supabaseHeaders(extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    'Content-Type': 'application/json',
    ...extra,
  };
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
    await fetch(`${SUPABASE_URL}/rest/v1/krypton_files`, {
      method: 'POST',
      headers: supabaseHeaders({ Prefer: 'resolution=merge-duplicates' }),
      body: JSON.stringify({
        file_id: fileId,
        file_name: name,
        mime_type: mimeType,
        size_bytes: size,
        data_url: dataUrl,
        uploaded_by: uploadedBy,
      }),
    });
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
        { headers: supabaseHeaders() }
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

function createDefaultAdminUser(): UserAccount {
  return {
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
    createdAt: new Date().toISOString(),
  };
}

function createCleanProductionState(): KryptonDatabaseState {
  return {
    users: [createDefaultAdminUser()],
    submissions: [],
    complaints: [],
    updatedAt: new Date().toISOString(),
  };
}

function enforceBillingExpirationRules(submissions: Submission[]): Submission[] {
  const now = Date.now();
  const expiredAdjusted: Submission[] = [];
  for (const sub of submissions) {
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
      expiredAdjusted.push(sub);
    }
  }
  return expiredAdjusted;
}

// === ROW-LEVEL CLOUD OPERATIONS (SAFE FOR CONCURRENT CUSTOMERS & ADMIN) ===

export async function upsertUserRecord(user: UserAccount, currentState: KryptonDatabaseState): Promise<KryptonDatabaseState> {
  const exists = currentState.users.some((u) => u.id === user.id);
  const nextUsers = exists
    ? currentState.users.map((u) => (u.id === user.id ? user : u))
    : [...currentState.users, user];
  const next: KryptonDatabaseState = { ...currentState, users: nextUsers, updatedAt: new Date().toISOString() };

  await idbSet(STATE_STORE, STATE_KEY, next);
  notifyAllTabs();

  if (isCloudSyncConfigured()) {
    await fetch(`${SUPABASE_URL}/rest/v1/krypton_users`, {
      method: 'POST',
      headers: supabaseHeaders({ Prefer: 'resolution=merge-duplicates' }),
      body: JSON.stringify({
        id: user.id,
        username: user.username,
        role: user.role,
        payload: user,
        updated_at: new Date().toISOString(),
      }),
    });
  }
  return next;
}

export async function deleteUserRecord(userId: string, currentState: KryptonDatabaseState): Promise<KryptonDatabaseState> {
  const next: KryptonDatabaseState = {
    ...currentState,
    users: currentState.users.filter((u) => u.id !== userId),
    updatedAt: new Date().toISOString(),
  };
  await idbSet(STATE_STORE, STATE_KEY, next);
  notifyAllTabs();

  if (isCloudSyncConfigured()) {
    await fetch(`${SUPABASE_URL}/rest/v1/krypton_users?id=eq.${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: supabaseHeaders(),
    });
  }
  return next;
}

export async function upsertSubmissionRecord(sub: Submission, currentState: KryptonDatabaseState): Promise<KryptonDatabaseState> {
  const exists = currentState.submissions.some((s) => s.id === sub.id);
  const nextSubs = exists
    ? currentState.submissions.map((s) => (s.id === sub.id ? sub : s))
    : [sub, ...currentState.submissions];
  const next: KryptonDatabaseState = { ...currentState, submissions: nextSubs, updatedAt: new Date().toISOString() };

  await idbSet(STATE_STORE, STATE_KEY, next);
  notifyAllTabs();

  if (isCloudSyncConfigured()) {
    await fetch(`${SUPABASE_URL}/rest/v1/krypton_submissions`, {
      method: 'POST',
      headers: supabaseHeaders({ Prefer: 'resolution=merge-duplicates' }),
      body: JSON.stringify({
        id: sub.id,
        kode_order: sub.kodeOrder,
        pelanggan_id: sub.pelangganId,
        payload: sub,
        updated_at: new Date().toISOString(),
      }),
    });
  }
  return next;
}

export async function deleteSubmissionRecord(subId: string, currentState: KryptonDatabaseState): Promise<KryptonDatabaseState> {
  const next: KryptonDatabaseState = {
    ...currentState,
    submissions: currentState.submissions.filter((s) => s.id !== subId),
    complaints: currentState.complaints.filter((c) => c.submissionId !== subId),
    updatedAt: new Date().toISOString(),
  };
  await idbSet(STATE_STORE, STATE_KEY, next);
  notifyAllTabs();

  if (isCloudSyncConfigured()) {
    await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/krypton_submissions?id=eq.${encodeURIComponent(subId)}`, {
        method: 'DELETE',
        headers: supabaseHeaders(),
      }),
      fetch(`${SUPABASE_URL}/rest/v1/krypton_complaints?submission_id=eq.${encodeURIComponent(subId)}`, {
        method: 'DELETE',
        headers: supabaseHeaders(),
      }),
    ]);
  }
  return next;
}

export async function upsertComplaintRecord(
  complaint: ComplaintF79,
  currentState: KryptonDatabaseState,
  updatedSub?: Submission
): Promise<KryptonDatabaseState> {
  const exists = currentState.complaints.some((c) => c.id === complaint.id);
  const nextComplaints = exists
    ? currentState.complaints.map((c) => (c.id === complaint.id ? complaint : c))
    : [complaint, ...currentState.complaints];
  const nextSubs = updatedSub
    ? currentState.submissions.map((s) => (s.id === updatedSub.id ? updatedSub : s))
    : currentState.submissions;

  const next: KryptonDatabaseState = {
    ...currentState,
    submissions: nextSubs,
    complaints: nextComplaints,
    updatedAt: new Date().toISOString(),
  };
  await idbSet(STATE_STORE, STATE_KEY, next);
  notifyAllTabs();

  if (isCloudSyncConfigured()) {
    const reqs: Promise<Response>[] = [
      fetch(`${SUPABASE_URL}/rest/v1/krypton_complaints`, {
        method: 'POST',
        headers: supabaseHeaders({ Prefer: 'resolution=merge-duplicates' }),
        body: JSON.stringify({
          id: complaint.id,
          submission_id: complaint.submissionId,
          pelanggan_id: complaint.pelangganId,
          payload: complaint,
          updated_at: new Date().toISOString(),
        }),
      }),
    ];
    if (updatedSub) {
      reqs.push(
        fetch(`${SUPABASE_URL}/rest/v1/krypton_submissions`, {
          method: 'POST',
          headers: supabaseHeaders({ Prefer: 'resolution=merge-duplicates' }),
          body: JSON.stringify({
            id: updatedSub.id,
            kode_order: updatedSub.kodeOrder,
            pelanggan_id: updatedSub.pelangganId,
            payload: updatedSub,
            updated_at: new Date().toISOString(),
          }),
        })
      );
    }
    await Promise.all(reqs);
  }
  return next;
}

export async function loadDatabaseState(): Promise<KryptonDatabaseState> {
  if (isCloudSyncConfigured()) {
    try {
      const [uRes, sRes, cRes] = await Promise.all([
        fetch(`${SUPABASE_URL}/rest/v1/krypton_users?select=payload`, { headers: supabaseHeaders() }),
        fetch(`${SUPABASE_URL}/rest/v1/krypton_submissions?select=payload`, { headers: supabaseHeaders() }),
        fetch(`${SUPABASE_URL}/rest/v1/krypton_complaints?select=payload`, { headers: supabaseHeaders() }),
      ]);

      if (uRes.ok && sRes.ok && cRes.ok) {
        const uRows = (await uRes.json()) as { payload: UserAccount }[];
        const sRows = (await sRes.json()) as { payload: Submission }[];
        const cRows = (await cRes.json()) as { payload: ComplaintF79 }[];

        let users = uRows.map((r) => r.payload);
        // Bootstrap initial admin in Supabase if table is still empty
        if (!users.some((u) => u.role === 'admin')) {
          const defaultAdmin = createDefaultAdminUser();
          users = [defaultAdmin, ...users];
          fetch(`${SUPABASE_URL}/rest/v1/krypton_users`, {
            method: 'POST',
            headers: supabaseHeaders({ Prefer: 'resolution=merge-duplicates' }),
            body: JSON.stringify({
              id: defaultAdmin.id,
              username: defaultAdmin.username,
              role: defaultAdmin.role,
              payload: defaultAdmin,
            }),
          }).catch(() => {});
        }

        const submissions = sRows.map((r) => r.payload);
        const expired = enforceBillingExpirationRules(submissions);
        for (const exp of expired) {
          fetch(`${SUPABASE_URL}/rest/v1/krypton_submissions`, {
            method: 'POST',
            headers: supabaseHeaders({ Prefer: 'resolution=merge-duplicates' }),
            body: JSON.stringify({
              id: exp.id,
              kode_order: exp.kodeOrder,
              pelanggan_id: exp.pelangganId,
              payload: exp,
            }),
          }).catch(() => {});
        }

        const cloudState: KryptonDatabaseState = {
          users,
          submissions,
          complaints: cRows.map((r) => r.payload),
          updatedAt: new Date().toISOString(),
        };
        await idbSet(STATE_STORE, STATE_KEY, cloudState);
        return cloudState;
      }
    } catch {
      // fallback to IndexedDB cache if offline
    }
  }

  let local = await idbGet<KryptonDatabaseState>(STATE_STORE, STATE_KEY);
  if (!local) {
    local = createCleanProductionState();
    await idbSet(STATE_STORE, STATE_KEY, local);
  } else if (enforceBillingExpirationRules(local.submissions).length > 0) {
    await idbSet(STATE_STORE, STATE_KEY, local);
  }
  return local;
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
