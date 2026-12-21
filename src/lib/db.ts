import type {
  BillingRecord,
  BillingStatus,
  ComplaintF79,
  StatusHistoryEntry,
  StoredFileMeta,
  Submission,
  SurveyIKMRecord,
  TestingStatus,
  UserAccount,
} from '../types';
import { calculateParametersTotal, formatRupiah } from '../data/tariffs';
import { generateDemoSignatureDataUrl, generateSimpleOfficialPdfDataUrl } from './pdfGenerator';

const DB_NAME = 'krypton_brmp_db_v4';
const DB_VERSION = 1;
const STATE_STORE = 'app_state';
const FILE_STORE = 'files';
const STATE_KEY = 'krypton_main_state_v4';
const SESSION_KEY = 'krypton_current_user_id_v4';
const CHANNEL_NAME = 'krypton_brmp_realtime_sync';

export interface KryptonDatabaseState {
  users: UserAccount[];
  submissions: Submission[];
  complaints: ComplaintF79[];
  updatedAt: string;
}

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';
const GOOGLE_SHEETS_WEBHOOK = (import.meta.env.VITE_GOOGLE_SHEETS_WEBHOOK_URL as string | undefined)?.trim() || '';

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

// Helper: Add working days (Mon-Fri) for ISO 17025 14-working-day SLA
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

// Auto-update any expired 7-day billings on load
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

async function createInitialSeedState(): Promise<KryptonDatabaseState> {
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();
  const daysFromNow = (d: number) => new Date(now.getTime() + d * 86400000).toISOString();

  const users: UserAccount[] = [
    {
      id: 'USR_ADMIN_01',
      username: 'admin',
      password: 'password123',
      role: 'admin',
      namaLengkap: 'Admin & Bendahara Lab Kimia BRMP',
      instansi: 'Balai Perakitan dan Pengujian Unggas dan Aneka Ternak (BRMP Unggas)',
      pekerjaan: 'Pengelola Layanan & Bendahara Penerimaan PNBP',
      jabatan: 'Admin Pelayanan & Bendahara PNBP',
      email: 'brmp.unggas@pertanian.go.id',
      noHp: '085888245075',
      alamat: 'Jl. Raya Veteran III No.1, Banjarwaru, Kec. Ciawi, Kab. Bogor, Jawa Barat 16720',
      createdAt: daysAgo(120),
    },
    {
      id: 'USR_CUST_01',
      username: 'pelanggan',
      password: 'password123',
      role: 'pelanggan',
      namaLengkap: 'Dr. Budi Santoso, S.Pt., M.Si.',
      instansi: 'Fakultas Peternakan IPB University',
      pekerjaan: 'Dosen & Peneliti Nutrisi Unggas',
      email: 'budi.santoso@apps.ipb.ac.id',
      noHp: '081288997766',
      alamat: 'Jl. Agatis Kampus IPB Dramaga, Bogor, Jawa Barat 16680',
      createdAt: daysAgo(45),
    },
    {
      id: 'USR_CUST_02',
      username: 'pakanjaya',
      password: 'password123',
      role: 'pelanggan',
      namaLengkap: 'Ir. Siti Rahmawati',
      instansi: 'PT Pakan Unggas Nusantara',
      pekerjaan: 'Quality Assurance Manager',
      email: 'qa@pakanunggasnusantara.co.id',
      noHp: '081311223344',
      alamat: 'Kawasan Industri Cikupa Mas Kav. 12, Tangerang, Banten',
      createdAt: daysAgo(30),
    },
  ];

  const sigBudi = generateDemoSignatureDataUrl('Dr. Budi Santoso');
  const sigSiti = generateDemoSignatureDataUrl('Ir. Siti Rahmawati');

  // Seed authentic downloadable PDF files in IndexedDB
  const surat1Pdf = generateSimpleOfficialPdfDataUrl(
    'SURAT PERMOHONAN PENGUJIAN LABORATORIUM',
    'Fakultas Peternakan IPB University -> Laboratorium Pelayanan Kimia BRMP Unggas',
    [
      `Tanggal Surat   : ${new Date(daysAgo(16)).toLocaleDateString('id-ID')}`,
      'Kepada Yth.     : Kepala Balai Perakitan dan Pengujian Unggas dan Aneka Ternak di Bogor',
      '',
      '## IDENTITAS PEMOHON',
      'Nama Pemohon    : Dr. Budi Santoso, S.Pt., M.Si.',
      'Instansi        : Fakultas Peternakan IPB University',
      'Email / No. HP  : budi.santoso@apps.ipb.ac.id / 081288997766',
      '',
      '## RINCIAN CONTOH UJI',
      'Jenis Contoh    : Pakan Ternak - Ransum Ayam Broiler Starter Fase 1',
      'Jumlah & Berat  : 3 Sampel (@ 500 gram, kondisi Kering Halus)',
      'Parameter Uji   : Air, Protein Kasar, Lemak Kasar, Serat Kasar, Abu, Kalsium (Ca), Fosfor (P)',
      '',
      'Demikian surat permohonan ini kami sampaikan. Terima kasih atas kerja samanya.',
      'Tertanda Digital: Dr. Budi Santoso, S.Pt., M.Si.',
    ]
  );
  const metaSurat1 = await saveDataUrlFile(surat1Pdf, 'Surat_Permohonan_IPB_Broiler.pdf', 'application/pdf', 3840, 'Dr. Budi Santoso, S.Pt., M.Si.');

  const bill1Pdf = generateSimpleOfficialPdfDataUrl(
    'BUKTI PEMBUATAN TAGIHAN PNBP (SIMPONI)',
    'Kementerian Pertanian RI - Balai Perakitan dan Pengujian Unggas dan Aneka Ternak',
    [
      '## DATA TAGIHAN PENERIMAAN NEGARA BUKAN PAJAK (PNBP)',
      'Kode Billing SIMPONI : 820261205001140',
      'Nomor Order / LP     : REG-2026-0001 / LP001/XII/2026',
      'Nama Wajib Bayar     : Dr. Budi Santoso, S.Pt., M.Si. (Fakultas Peternakan IPB University)',
      'Dasar Hukum Tarif    : Peraturan Pemerintah (PP) Nomor 28 Tahun 2023',
      '',
      '## RINCIAN LAYANAN PENGUJIAN LABORATORIUM KIMIA',
      'Contoh Uji           : Pakan Ternak - Ransum Ayam Broiler Starter (3 Sampel)',
      'Parameter            : Air, Protein Kasar, Lemak Kasar, Serat Kasar, Abu, Ca, P',
      'Biaya per Sampel     : Rp 380.000 x 3 Sampel',
      'TOTAL TAGIHAN PNBP   : Rp 1.140.000 (Satu Juta Seratus Empat Puluh Ribu Rupiah)',
      '',
      'Kanal Pembayaran     : Semua Bank Persepsi / Pos / M-Banking Menu Penerimaan Negara (MPN G3)',
      'Status Tagihan       : LUNAS TERVERIFIKASI (NTPN: A7F92B4410C8D12E)',
    ]
  );
  const metaBill1 = await saveDataUrlFile(bill1Pdf, 'Billing_SIMPONI_LP001_XII_2026.pdf', 'application/pdf', 4120, 'Admin & Bendahara Lab Kimia BRMP');

  const bukti1Pdf = generateSimpleOfficialPdfDataUrl(
    'BUKTI PENERIMAAN NEGARA (BPN) - BNI MOBILE',
    'Pembayaran Tagihan PNBP SIMPONI Kementerian Pertanian RI',
    [
      '## TRANSAKSI BERHASIL',
      'Kode Billing         : 820261205001140',
      'NTPN                 : A7F92B4410C8D12E',
      'NTB / No. Referensi  : 000984127361',
      'Nama Wajib Bayar     : DR BUDI SANTOSO',
      'Nominal Pembayaran   : Rp 1.140.000',
      'Bank Persepsi        : PT Bank Negara Indonesia (Persero) Tbk',
    ]
  );
  const metaBukti1 = await saveDataUrlFile(bukti1Pdf, 'Bukti_Bayar_BNI_820261205001140.pdf', 'application/pdf', 3210, 'Dr. Budi Santoso, S.Pt., M.Si.');

  const lhu1Pdf = generateSimpleOfficialPdfDataUrl(
    'LAPORAN HASIL UJI (LHU) - LP-347-IDN',
    'Laboratorium Pelayanan Kimia - Balai Perakitan dan Pengujian Unggas dan Aneka Ternak',
    [
      '## IDENTITAS LAPORAN HASIL UJI (ISO/IEC 17025:2017)',
      'Nomor LHU / No. LP   : LHU-001/LPK-BRMP/XII/2026  (No. Penerimaan: LP001/XII/2026)',
      'Nama Pelanggan       : Dr. Budi Santoso, S.Pt., M.Si.',
      'Instansi             : Fakultas Peternakan IPB University',
      'Jenis & Kode Sampel  : Pakan Ternak - Ransum Ayam Broiler Starter (S-001 s/d S-003)',
      '',
      '## RINGKASAN RATA-RATA HASIL ANALISIS KIMIA (AS FED)',
      '1. Kadar Air (Terakreditasi)         : 11.42 %   (Metode: SNI 01-2891-1992)',
      '2. Protein Kasar (Terakreditasi)     : 21.85 %   (Metode: AOAC Kjeldahl)',
      '3. Lemak Kasar (Terakreditasi)       :  5.64 %   (Metode: SNI 01-2891-1992 Soxhlet)',
      '4. Serat Kasar (Terakreditasi)       :  3.91 %   (Metode: SNI 01-2891-1992)',
      '5. Abu (Terakreditasi)               :  6.18 %   (Metode: SNI 01-2891-1992)',
      '6. Kalsium / Ca (Terakreditasi)      :  0.98 %   (Metode: AAS)',
      '7. Fosfor / P (Terakreditasi)        :  0.71 %   (Metode: Spektrofotometri UV-Vis)',
      '',
      'Disahkan di Bogor oleh Manajer Teknis Laboratorium Pelayanan Kimia:',
      'Devi Alfionita, S.Si',
    ]
  );
  const metaLhu1 = await saveDataUrlFile(lhu1Pdf, 'LHU_Resmi_LP001_XII_2026.pdf', 'application/pdf', 4680, 'Admin & Bendahara Lab Kimia BRMP');

  const bill2Pdf = generateSimpleOfficialPdfDataUrl(
    'SURAT TAGIHAN BILLING PNBP (SIMPONI)',
    'Balai Perakitan dan Pengujian Unggas dan Aneka Ternak - BRMP Unggas',
    [
      '## KODE BILLING RESMI BENDAHARA PENERIMAAN',
      'Kode Billing SIMPONI : 820261219000600',
      'Nomor Order / No. LP : REG-2026-0002 / LP002/XII/2026',
      'Nama Pemohon         : Dr. Budi Santoso, S.Pt., M.Si. (Fakultas Peternakan IPB University)',
      'Masa Berlaku Billing : 7 Hari Kalender sejak diterbitkan',
      '',
      '## RINCIAN BIAYA PENGUJIAN (PP NO. 28 TAHUN 2023)',
      'Contoh Uji           : Bahan Pakan - Dedak Padi & Bungkil Kedelai (2 Sampel)',
      'Parameter            : Air, PK, LK, EK, SK, Abu, BETN/TDN (Paket Proksimat Lengkap)',
      'Biaya per Sampel     : Rp 300.000 x 2 Sampel',
      'TOTAL TAGIHAN        : Rp 600.000 (Enam Ratus Ribu Rupiah)',
      '',
      'Silakan lakukan pembayaran melalui menu Penerimaan Negara (MPN/SIMPONI) dan unggah bukti bayar di KRYPTON.',
    ]
  );
  const metaBill2 = await saveDataUrlFile(bill2Pdf, 'Billing_SIMPONI_LP002_XII_2026.pdf', 'application/pdf', 3990, 'Admin & Bendahara Lab Kimia BRMP');

  const metaSurat2 = await saveDataUrlFile(surat1Pdf, 'Surat_Permohonan_Proksimat_Dedak.pdf', 'application/pdf', 3840, 'Dr. Budi Santoso, S.Pt., M.Si.');
  const metaSurat3 = await saveDataUrlFile(surat1Pdf, 'Surat_Permohonan_Cairan_Rumen.pdf', 'application/pdf', 3840, 'Dr. Budi Santoso, S.Pt., M.Si.');
  const metaSurat4 = await saveDataUrlFile(surat1Pdf, 'Surat_Permohonan_PT_Pakan_Unggas.pdf', 'application/pdf', 3840, 'Ir. Siti Rahmawati');
  const metaBill4 = await saveDataUrlFile(bill2Pdf, 'Billing_SIMPONI_LP003_XII_2026.pdf', 'application/pdf', 3990, 'Admin & Bendahara Lab Kimia BRMP');
  const metaBukti4 = await saveDataUrlFile(bukti1Pdf, 'Bukti_Transfer_Mandiri_PT_PUN.pdf', 'application/pdf', 3210, 'Ir. Siti Rahmawati');

  const c1 = calculateParametersTotal(['Air', 'PK', 'LK', 'SK', 'Abu', 'Ca', 'P'], 3);
  const c2 = calculateParametersTotal(['Air', 'PK', 'LK', 'EK', 'SK', 'Abu', 'BETN/TDN'], 2);
  const c3 = calculateParametersTotal(['pH', 'Amonia (NH3)', 'VFA', 'KCBK & KCBO'], 4);
  const c4 = calculateParametersTotal(['Air', 'PK', 'Abu', 'Ca', 'P'], 2);

  const sub1Bill: BillingRecord = {
    version: 1,
    kodeBilling: '820261205001140',
    bankKanal: 'SIMPONI PNBP (BNI / Mandiri / BRI / ATM Persepsi)',
    nominalTagihan: c1.grandTotal,
    issuedAt: daysAgo(15),
    expiresAt: daysAgo(8),
    catatanBendahara: 'Tagihan resmi PNBP sesuai PP No. 28 Tahun 2023 untuk 3 sampel Ransum Broiler.',
    fileBilling: metaBill1,
    issuedBy: 'Admin & Bendahara Lab Kimia BRMP',
  };

  const sub2Bill: BillingRecord = {
    version: 1,
    kodeBilling: '820261219000600',
    bankKanal: 'SIMPONI PNBP (BNI / Mandiri / BRI / ATM Persepsi)',
    nominalTagihan: c2.grandTotal,
    issuedAt: daysAgo(1),
    expiresAt: daysFromNow(6),
    catatanBendahara: 'Silakan bayar melalui menu Bayar -> Penerimaan Negara dengan Kode Billing 15 digit di atas sebelum masa aktif 7 hari berakhir.',
    fileBilling: metaBill2,
    issuedBy: 'Admin & Bendahara Lab Kimia BRMP',
  };

  const sub4Bill: BillingRecord = {
    version: 1,
    kodeBilling: '820261215000540',
    bankKanal: 'SIMPONI PNBP (BNI / Mandiri / BRI / ATM Persepsi)',
    nominalTagihan: c4.grandTotal,
    issuedAt: daysAgo(5),
    expiresAt: daysFromNow(2),
    catatanBendahara: 'Billing PNBP untuk 2 sampel Konsentrat Itik Petelur.',
    fileBilling: metaBill4,
    issuedBy: 'Admin & Bendahara Lab Kimia BRMP',
  };

  const submissions: Submission[] = [
    {
      id: 'SUB_001',
      kodeOrder: 'REG-2026-0001',
      noLp: 'LP001/XII/2026',
      nomorSampel: 'S-001 s/d S-003',
      pelangganId: 'USR_CUST_01',
      namaPemohon: 'Dr. Budi Santoso, S.Pt., M.Si.',
      pekerjaan: 'Dosen & Peneliti Nutrisi Unggas',
      namaInstansi: 'Fakultas Peternakan IPB University',
      alamatInstansi: 'Jl. Agatis Kampus IPB Dramaga, Bogor, Jawa Barat 16680',
      noHp: '081288997766',
      email: 'budi.santoso@apps.ipb.ac.id',
      jenisContoh: 'Pakan Ternak',
      deskripsiContoh: 'Ransum Ayam Broiler Starter Fase 1 (Kode Perlakuan R1, R2, R3)',
      jumlahSampel: 3,
      kondisiContoh: 'Kering / Halus (Kemasan Kedap)',
      beratVolume: '500 gram',
      selectedParamCodes: ['Air', 'PK', 'LK', 'SK', 'Abu', 'Ca', 'P'],
      parameterLabels: c1.labels,
      biayaPerSampel: c1.perSample,
      totalBiaya: c1.grandTotal,
      catatanPemohon: 'Mohon hasil dilaporkan dalam basis As Fed.',
      suratPermohonan: metaSurat1,
      tandaTanganSurat: sigBudi,
      kontrakF71: {
        kesanggupanPersonil: true,
        kondisiAlatBaik: true,
        ketersediaanBahanKimia: true,
        kesanggupan14HariKerja: true,
        keabsahanMetodeUji: true,
        manajerTeknis: 'Devi Alfionita, S.Si',
        catatanKontrak: '',
        tandaTanganPemohon: sigBudi,
        signedAt: daysAgo(16),
      },
      statusPengujian: 'Selesai',
      catatanAdmin: 'Pengujian telah selesai dan tervalidasi. Silakan isi Survei Kepuasan Masyarakat (IKM) untuk mengunduh LHU PDF resmi.',
      tglSampelDiterima: daysAgo(15),
      estimasiSelesaiSla: addWorkingDays(daysAgo(15), 14),
      billingStatus: 'Lunas',
      activeBilling: sub1Bill,
      billingHistory: [sub1Bill],
      paymentProof: {
        paidAt: daysAgo(14),
        metodeBayar: 'BNI Mobile Banking - Penerimaan Negara (MPN)',
        namaPengirim: 'Dr. Budi Santoso',
        ntpn: 'A7F92B4410C8D12E',
        nominalDibayar: c1.grandTotal,
        catatanPelanggan: 'Pembayaran lunas sesuai kode billing SIMPONI.',
        fileBukti: metaBukti1,
        verifiedAt: daysAgo(14),
        verifiedBy: 'Admin & Bendahara Lab Kimia BRMP',
        nomorKwitansi: 'KWT-PNBP/BRMP/2026/0001',
      },
      fileLhu: metaLhu1,
      tglTerbitLhu: daysAgo(2),
      catatanLhu: 'LHU Resmi terakreditasi KAN LP-347-IDN.',
      history: [
        { id: 'H1_1', timestamp: daysAgo(16), actor: 'Dr. Budi Santoso, S.Pt., M.Si.', actorRole: 'pelanggan', category: 'pengujian', title: 'Pengajuan & Kontrak F 7.1 Dikirim', note: '3 sampel Pakan Ternak diajukan secara online.' },
        { id: 'H1_2', timestamp: daysAgo(15), actor: 'Admin & Bendahara Lab Kimia BRMP', actorRole: 'admin', category: 'pengujian', title: 'Sampel Fisik Diterima — LP001/XII/2026 Terbit', note: 'Kondisi sampel baik & sesuai. SLA 14 hari kerja dimulai.' },
        { id: 'H1_3', timestamp: daysAgo(15), actor: 'Admin & Bendahara Lab Kimia BRMP', actorRole: 'admin', category: 'billing', title: 'Billing PNBP Diterbitkan (820261205001140)', note: `Nominal ${formatRupiah(c1.grandTotal)}, masa aktif 7 hari.` },
        { id: 'H1_4', timestamp: daysAgo(14), actor: 'Dr. Budi Santoso, S.Pt., M.Si.', actorRole: 'pelanggan', category: 'billing', title: 'Bukti Pembayaran Diunggah', note: 'BNI Mobile Banking - NTPN A7F92B4410C8D12E.' },
        { id: 'H1_5', timestamp: daysAgo(14), actor: 'Admin & Bendahara Lab Kimia BRMP', actorRole: 'admin', category: 'billing', title: 'Pembayaran Diverifikasi LUNAS', note: 'Kwitansi KWT-PNBP/BRMP/2026/0001 diterbitkan.' },
        { id: 'H1_6', timestamp: daysAgo(12), actor: 'Admin & Bendahara Lab Kimia BRMP', actorRole: 'admin', category: 'pengujian', title: 'Preparasi Sampel', note: 'Penggilingan mesh 1 mm & homogenisasi.' },
        { id: 'H1_7', timestamp: daysAgo(8), actor: 'Admin & Bendahara Lab Kimia BRMP', actorRole: 'admin', category: 'pengujian', title: 'Analisis Kimia Laboratorium', note: 'Pengujian Proksimat, AAS (Ca), dan UV-Vis (P).' },
        { id: 'H1_8', timestamp: daysAgo(4), actor: 'Devi Alfionita, S.Si', actorRole: 'admin', category: 'pengujian', title: 'Validasi Hasil Uji oleh Manajer Teknis', note: 'Kontrol mutu duplo memenuhi syarat keberterimaan.' },
        { id: 'H1_9', timestamp: daysAgo(2), actor: 'Admin & Bendahara Lab Kimia BRMP', actorRole: 'admin', category: 'dokumen', title: 'Laporan Hasil Uji (LHU PDF) Diterbitkan — Status Selesai', note: 'Pelanggan dapat mengisi Survei IKM untuk mengunduh LHU.' },
      ],
      createdAt: daysAgo(16),
      updatedAt: daysAgo(2),
    },
    {
      id: 'SUB_002',
      kodeOrder: 'REG-2026-0002',
      noLp: 'LP002/XII/2026',
      nomorSampel: 'S-004 s/d S-005',
      pelangganId: 'USR_CUST_01',
      namaPemohon: 'Dr. Budi Santoso, S.Pt., M.Si.',
      pekerjaan: 'Dosen & Peneliti Nutrisi Unggas',
      namaInstansi: 'Fakultas Peternakan IPB University',
      alamatInstansi: 'Jl. Agatis Kampus IPB Dramaga, Bogor, Jawa Barat 16680',
      noHp: '081288997766',
      email: 'budi.santoso@apps.ipb.ac.id',
      jenisContoh: 'Bahan Pakan',
      deskripsiContoh: 'Dedak Padi Halus Cianjur & Bungkil Kedelai Lokal',
      jumlahSampel: 2,
      kondisiContoh: 'Kering / Halus',
      beratVolume: '400 gram',
      selectedParamCodes: ['Air', 'PK', 'LK', 'EK', 'SK', 'Abu', 'BETN/TDN'],
      parameterLabels: c2.labels,
      biayaPerSampel: c2.perSample,
      totalBiaya: c2.grandTotal,
      catatanPemohon: 'Untuk evaluasi bahan baku ransum penelitian hibah.',
      suratPermohonan: metaSurat2,
      tandaTanganSurat: sigBudi,
      kontrakF71: {
        kesanggupanPersonil: true,
        kondisiAlatBaik: true,
        ketersediaanBahanKimia: true,
        kesanggupan14HariKerja: true,
        keabsahanMetodeUji: true,
        manajerTeknis: 'Devi Alfionita, S.Si',
        catatanKontrak: 'Parameter lainnya: BETN/TDN',
        tandaTanganPemohon: sigBudi,
        signedAt: daysAgo(3),
      },
      statusPengujian: 'Analisis',
      catatanAdmin: 'Sampel sedang dalam tahap analisis proksimat & kalorimetri. Dokumen Billing SIMPONI sudah aktif, silakan lakukan pembayaran.',
      tglSampelDiterima: daysAgo(2),
      estimasiSelesaiSla: addWorkingDays(daysAgo(2), 14),
      billingStatus: 'Menunggu Pembayaran',
      activeBilling: sub2Bill,
      billingHistory: [sub2Bill],
      history: [
        { id: 'H2_1', timestamp: daysAgo(3), actor: 'Dr. Budi Santoso, S.Pt., M.Si.', actorRole: 'pelanggan', category: 'pengujian', title: 'Pengajuan & Kontrak F 7.1 Dikirim', note: '2 sampel Bahan Pakan (Paket Proksimat + BETN/TDN).' },
        { id: 'H2_2', timestamp: daysAgo(2), actor: 'Admin & Bendahara Lab Kimia BRMP', actorRole: 'admin', category: 'pengujian', title: 'Sampel Fisik Diterima — LP002/XII/2026 Terbit', note: '2 kemasan sampel diterima utuh di loket pelayanan.' },
        { id: 'H2_3', timestamp: daysAgo(1), actor: 'Admin & Bendahara Lab Kimia BRMP', actorRole: 'admin', category: 'billing', title: 'Dokumen Billing Bendahara Diunggah (820261219000600)', note: 'Tenggat pembayaran 7 hari kalender.' },
        { id: 'H2_4', timestamp: daysAgo(1), actor: 'Admin & Bendahara Lab Kimia BRMP', actorRole: 'admin', category: 'pengujian', title: 'Analisis Laboratorium Berlangsung', note: 'Tahap ekstraksi Soxhlet & destruksi Kjeldahl.' },
      ],
      createdAt: daysAgo(3),
      updatedAt: daysAgo(1),
    },
    {
      id: 'SUB_003',
      kodeOrder: 'REG-2026-0003',
      pelangganId: 'USR_CUST_01',
      namaPemohon: 'Dr. Budi Santoso, S.Pt., M.Si.',
      pekerjaan: 'Dosen & Peneliti Nutrisi Unggas',
      namaInstansi: 'Fakultas Peternakan IPB University',
      alamatInstansi: 'Jl. Agatis Kampus IPB Dramaga, Bogor, Jawa Barat 16680',
      noHp: '081288997766',
      email: 'budi.santoso@apps.ipb.ac.id',
      jenisContoh: 'Cairan Rumen',
      deskripsiContoh: 'Cairan Rumen In Vitro Perlakuan Suplementasi Tanin',
      jumlahSampel: 4,
      kondisiContoh: 'Cair Dingin (Coolbox 4°C)',
      beratVolume: '250 ml',
      selectedParamCodes: ['pH', 'Amonia (NH3)', 'VFA', 'KCBK & KCBO'],
      parameterLabels: c3.labels,
      biayaPerSampel: c3.perSample,
      totalBiaya: c3.grandTotal,
      catatanPemohon: 'Sampel dikirim via kurir instan menggunakan coolbox hari ini.',
      suratPermohonan: metaSurat3,
      tandaTanganSurat: sigBudi,
      kontrakF71: {
        kesanggupanPersonil: true,
        kondisiAlatBaik: true,
        ketersediaanBahanKimia: true,
        kesanggupan14HariKerja: true,
        keabsahanMetodeUji: true,
        manajerTeknis: 'Devi Alfionita, S.Si',
        catatanKontrak: 'Parameter lainnya: pH, Amonia (NH3)',
        tandaTanganPemohon: sigBudi,
        signedAt: daysAgo(0.3),
      },
      statusPengujian: 'Pengajuan Ditinjau',
      billingStatus: 'Menunggu Billing',
      billingHistory: [],
      history: [
        { id: 'H3_1', timestamp: daysAgo(0.3), actor: 'Dr. Budi Santoso, S.Pt., M.Si.', actorRole: 'pelanggan', category: 'pengujian', title: 'Pengajuan Baru Menunggu Verifikasi & Penerimaan Sampel', note: 'Dokumen Surat Permohonan & Kontrak F 7.1 lengkap.' },
      ],
      createdAt: daysAgo(0.3),
      updatedAt: daysAgo(0.3),
    },
    {
      id: 'SUB_004',
      kodeOrder: 'REG-2026-0004',
      noLp: 'LP003/XII/2026',
      nomorSampel: 'S-006 s/d S-007',
      pelangganId: 'USR_CUST_02',
      namaPemohon: 'Ir. Siti Rahmawati',
      pekerjaan: 'Quality Assurance Manager',
      namaInstansi: 'PT Pakan Unggas Nusantara',
      alamatInstansi: 'Kawasan Industri Cikupa Mas Kav. 12, Tangerang, Banten',
      noHp: '081311223344',
      email: 'qa@pakanunggasnusantara.co.id',
      jenisContoh: 'Pakan Ternak',
      deskripsiContoh: 'Konsentrat Itik Petelur Layer-36 Batch Desember',
      jumlahSampel: 2,
      kondisiContoh: 'Kering / Crumble',
      beratVolume: '1 kg',
      selectedParamCodes: ['Air', 'PK', 'Abu', 'Ca', 'P'],
      parameterLabels: c4.labels,
      biayaPerSampel: c4.perSample,
      totalBiaya: c4.grandTotal,
      suratPermohonan: metaSurat4,
      tandaTanganSurat: sigSiti,
      kontrakF71: {
        kesanggupanPersonil: true,
        kondisiAlatBaik: true,
        ketersediaanBahanKimia: true,
        kesanggupan14HariKerja: true,
        keabsahanMetodeUji: true,
        manajerTeknis: 'Devi Alfionita, S.Si',
        catatanKontrak: '',
        tandaTanganPemohon: sigSiti,
        signedAt: daysAgo(6),
      },
      statusPengujian: 'Validasi',
      catatanAdmin: 'Menunggu verifikasi pembayaran Bendahara & pengesahan akhir LHU.',
      tglSampelDiterima: daysAgo(5),
      estimasiSelesaiSla: addWorkingDays(daysAgo(5), 14),
      billingStatus: 'Menunggu Verifikasi',
      activeBilling: sub4Bill,
      billingHistory: [sub4Bill],
      paymentProof: {
        paidAt: daysAgo(0.5),
        metodeBayar: 'Livin by Mandiri - Penerimaan Negara',
        namaPengirim: 'PT Pakan Unggas Nusantara',
        ntpn: 'C91E4D8832A10F77',
        nominalDibayar: c4.grandTotal,
        catatanPelanggan: 'Bukti bayar MPN Mandiri terlampir, mohon diverifikasi.',
        fileBukti: metaBukti4,
      },
      history: [
        { id: 'H4_1', timestamp: daysAgo(6), actor: 'Ir. Siti Rahmawati', actorRole: 'pelanggan', category: 'pengujian', title: 'Pengajuan & Kontrak F 7.1 Dikirim' },
        { id: 'H4_2', timestamp: daysAgo(5), actor: 'Admin & Bendahara Lab Kimia BRMP', actorRole: 'admin', category: 'pengujian', title: 'Sampel Diterima — LP003/XII/2026 Terbit' },
        { id: 'H4_3', timestamp: daysAgo(5), actor: 'Admin & Bendahara Lab Kimia BRMP', actorRole: 'admin', category: 'billing', title: 'Billing PNBP Diterbitkan (820261215000540)' },
        { id: 'H4_4', timestamp: daysAgo(1), actor: 'Devi Alfionita, S.Si', actorRole: 'admin', category: 'pengujian', title: 'Tahap Validasi Hasil Analisis' },
        { id: 'H4_5', timestamp: daysAgo(0.5), actor: 'Ir. Siti Rahmawati', actorRole: 'pelanggan', category: 'billing', title: 'Bukti Pembayaran Diunggah — Menunggu Verifikasi Bendahara' },
      ],
      createdAt: daysAgo(6),
      updatedAt: daysAgo(0.5),
    },
  ];

  return {
    users,
    submissions,
    complaints: [],
    updatedAt: new Date().toISOString(),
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
          const cloudState = rows[0].payload;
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
    local = await createInitialSeedState();
    await idbSet(STATE_STORE, STATE_KEY, local);
  } else if (enforceBillingExpirationRules(local)) {
    await idbSet(STATE_STORE, STATE_KEY, local);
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

export async function resetDemoDatabase(): Promise<KryptonDatabaseState> {
  const seeded = await createInitialSeedState();
  await saveDatabaseState(seeded);
  return seeded;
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

// Optional Google Sheets webhook sync on Sample Receipt (matching original proses_update_pengajuan.php)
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

// Helper: Append history entry cleanly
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

export function applySurveyAndUnlockLhu(
  sub: Submission,
  survey: SurveyIKMRecord,
  actorName: string
): Submission {
  return {
    ...sub,
    surveyIkm: survey,
    updatedAt: new Date().toISOString(),
    history: [
      ...sub.history,
      makeHistory(
        actorName,
        'pelanggan',
        'dokumen',
        `Survei Kepuasan Masyarakat (IKM: ${survey.ikmIndex.toFixed(1)}) Selesai Diisi`,
        'Akses unduh Laporan Hasil Uji (LHU PDF) resmi kini terbuka.'
      ),
    ],
  };
}
