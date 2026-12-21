import type {
  BillingStatus,
  CloudWorkspaceMeta,
  ComplaintF79,
  DriveUploadCategory,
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
  cloudMeta?: CloudWorkspaceMeta;
  updatedAt: string;
}

export interface FileUploadOptions {
  category?: DriveUploadCategory;
  refCode?: string;
}

const GAS_WEBAPP_URL = CLOUD_CONFIG.GOOGLE_APPS_SCRIPT_URL.trim();

let pendingCloudWrites = 0;

export function isCloudSyncConfigured(): boolean {
  return Boolean(GAS_WEBAPP_URL && GAS_WEBAPP_URL.startsWith('https://script.google.com/'));
}

export function hasPendingCloudWrites(): boolean {
  return pendingCloudWrites > 0;
}

async function cloudGet<T>(params: Record<string, string>): Promise<T | null> {
  if (!isCloudSyncConfigured()) return null;
  const qs = new URLSearchParams({ ...params, _t: String(Date.now()) });
  const sep = GAS_WEBAPP_URL.includes('?') ? '&' : '?';
  const res = await fetch(`${GAS_WEBAPP_URL}${sep}${qs.toString()}`, {
    method: 'GET',
    redirect: 'follow',
  });
  if (!res.ok) return null;
  return (await res.json()) as T;
}

async function cloudPost<T>(payload: Record<string, unknown>): Promise<T | null> {
  if (!isCloudSyncConfigured()) return null;
  pendingCloudWrites++;
  try {
    // Menggunakan Content-Type text/plain agar lolos CORS Google Apps Script tanpa preflight OPTIONS
    const res = await fetch(GAS_WEBAPP_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } finally {
    pendingCloudWrites = Math.max(0, pendingCloudWrites - 1);
  }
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

export function generateNextOrderCode(submissions: Submission[]): string {
  const year = new Date().getFullYear();
  const prefix = `REG-${year}-`;
  let maxSeq = 0;
  for (const s of submissions) {
    if (s.kodeOrder && s.kodeOrder.startsWith(prefix)) {
      const tail = s.kodeOrder.slice(prefix.length);
      const parsed = parseInt(tail.replace(/\D/g, ''), 10);
      if (!Number.isNaN(parsed) && parsed > maxSeq && parsed < 999999) {
        maxSeq = parsed;
      }
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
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
  uploadedBy: string,
  options?: FileUploadOptions
): Promise<StoredFileMeta> {
  const fileId = `FILE_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const meta: StoredFileMeta = {
    fileId,
    name,
    mimeType,
    size,
    uploadedAt: new Date().toISOString(),
    uploadedBy,
    category: options?.category,
    refCode: options?.refCode,
  };

  await idbSet(FILE_STORE, fileId, dataUrl);

  if (isCloudSyncConfigured()) {
    try {
      const resp = await cloudPost<{
        ok: boolean;
        driveFileId?: string;
        driveViewUrl?: string;
      }>({
        action: 'uploadFile',
        fileId,
        fileName: name,
        mimeType,
        size,
        dataUrl,
        uploadedBy,
        category: options?.category || 'Dokumen_Lainnya',
        refCode: options?.refCode || '',
      });
      if (resp?.ok) {
        meta.driveFileId = resp.driveFileId;
        meta.driveViewUrl = resp.driveViewUrl;
      }
    } catch {
      // Tetap lanjut menggunakan cache lokal bila jaringan sempat terputus
    }
  }

  return meta;
}

export async function saveUploadedFile(
  file: File,
  uploadedBy: string,
  options?: FileUploadOptions
): Promise<StoredFileMeta> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  return saveDataUrlFile(
    dataUrl,
    file.name,
    file.type || 'application/octet-stream',
    file.size,
    uploadedBy,
    options
  );
}

export async function getStoredFileDataUrl(
  fileId: string,
  driveFileId?: string
): Promise<string | undefined> {
  const local = await idbGet<string>(FILE_STORE, fileId);
  if (local) return local;

  if (isCloudSyncConfigured()) {
    try {
      const resp = await cloudGet<{
        ok: boolean;
        dataUrl?: string;
      }>({
        action: 'getFile',
        fileId,
        driveFileId: driveFileId || '',
      });
      if (resp?.ok && resp.dataUrl) {
        await idbSet(FILE_STORE, fileId, resp.dataUrl);
        return resp.dataUrl;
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

// === OPERASI CLOUD TERPUSAT GOOGLE DRIVE & GOOGLE SHEETS ===

export async function upsertUserRecord(
  user: UserAccount,
  currentState: KryptonDatabaseState
): Promise<KryptonDatabaseState> {
  const exists = currentState.users.some((u) => u.id === user.id);
  const nextUsers = exists
    ? currentState.users.map((u) => (u.id === user.id ? user : u))
    : [...currentState.users, user];
  const next: KryptonDatabaseState = {
    ...currentState,
    users: nextUsers,
    updatedAt: new Date().toISOString(),
  };

  await idbSet(STATE_STORE, STATE_KEY, next);
  notifyAllTabs();

  if (isCloudSyncConfigured()) {
    try {
      await cloudPost({ action: 'upsertUser', user });
    } catch {
      // ignore transient network error
    }
  }
  return next;
}

export async function deleteUserRecord(
  userId: string,
  currentState: KryptonDatabaseState
): Promise<KryptonDatabaseState> {
  const next: KryptonDatabaseState = {
    ...currentState,
    users: currentState.users.filter((u) => u.id !== userId),
    updatedAt: new Date().toISOString(),
  };
  await idbSet(STATE_STORE, STATE_KEY, next);
  notifyAllTabs();

  if (isCloudSyncConfigured()) {
    try {
      await cloudPost({ action: 'deleteUser', userId });
    } catch {
      // ignore
    }
  }
  return next;
}

export async function upsertSubmissionRecord(
  sub: Submission,
  currentState: KryptonDatabaseState
): Promise<KryptonDatabaseState> {
  const exists = currentState.submissions.some((s) => s.id === sub.id);
  const nextSubs = exists
    ? currentState.submissions.map((s) => (s.id === sub.id ? sub : s))
    : [sub, ...currentState.submissions];
  const next: KryptonDatabaseState = {
    ...currentState,
    submissions: nextSubs,
    updatedAt: new Date().toISOString(),
  };

  await idbSet(STATE_STORE, STATE_KEY, next);
  notifyAllTabs();

  if (isCloudSyncConfigured()) {
    try {
      await cloudPost({ action: 'upsertSubmission', submission: sub });
    } catch {
      // ignore
    }
  }
  return next;
}

export async function deleteSubmissionRecord(
  subId: string,
  currentState: KryptonDatabaseState
): Promise<KryptonDatabaseState> {
  const next: KryptonDatabaseState = {
    ...currentState,
    submissions: currentState.submissions.filter((s) => s.id !== subId),
    complaints: currentState.complaints.filter((c) => c.submissionId !== subId),
    updatedAt: new Date().toISOString(),
  };
  await idbSet(STATE_STORE, STATE_KEY, next);
  notifyAllTabs();

  if (isCloudSyncConfigured()) {
    try {
      await cloudPost({ action: 'deleteSubmission', submissionId: subId });
    } catch {
      // ignore
    }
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
    try {
      await cloudPost({
        action: 'upsertComplaint',
        complaint,
        updatedSubmission: updatedSub,
      });
    } catch {
      // ignore
    }
  }
  return next;
}

export async function loadDatabaseState(): Promise<KryptonDatabaseState> {
  if (isCloudSyncConfigured()) {
    try {
      const resp = await cloudGet<{
        ok: boolean;
        users?: UserAccount[];
        submissions?: Submission[];
        complaints?: ComplaintF79[];
        meta?: CloudWorkspaceMeta;
      }>({ action: 'loadState' });

      if (resp?.ok) {
        let users = Array.isArray(resp.users) ? resp.users : [];
        if (!users.some((u) => u.role === 'admin')) {
          const defaultAdmin = createDefaultAdminUser();
          users = [defaultAdmin, ...users];
          cloudPost({ action: 'upsertUser', user: defaultAdmin }).catch(() => {});
        }

        const submissions = Array.isArray(resp.submissions) ? resp.submissions : [];
        const complaints = Array.isArray(resp.complaints) ? resp.complaints : [];

        const newlyExpired = enforceBillingExpirationRules(submissions);
        for (const expSub of newlyExpired) {
          cloudPost({ action: 'upsertSubmission', submission: expSub }).catch(() => {});
        }

        const cloudState: KryptonDatabaseState = {
          users,
          submissions,
          complaints,
          cloudMeta: resp.meta,
          updatedAt: new Date().toISOString(),
        };
        await idbSet(STATE_STORE, STATE_KEY, cloudState);
        return cloudState;
      }
    } catch {
      // fallback ke cache lokal bila offline sementara
    }
  }

  const localState = await idbGet<KryptonDatabaseState>(STATE_STORE, STATE_KEY);
  if (localState && Array.isArray(localState.users) && localState.users.length > 0) {
    const newlyExpired = enforceBillingExpirationRules(localState.submissions || []);
    if (newlyExpired.length > 0) {
      await idbSet(STATE_STORE, STATE_KEY, localState);
    }
    return localState;
  }

  const clean = createCleanProductionState();
  await idbSet(STATE_STORE, STATE_KEY, clean);
  return clean;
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
