export type UserRole = 'pelanggan' | 'admin';

export interface UserAccount {
  id: string;
  username: string;
  password: string;
  role: UserRole;
  namaLengkap: string;
  instansi: string;
  pekerjaan: string;
  email: string;
  noHp: string;
  alamat: string;
  jabatan?: string;
  avatarDataUrl?: string;
  createdAt: string;
}

export type TestingStatus =
  | 'Pengajuan Ditinjau'
  | 'Sampel Diterima'
  | 'Preparasi'
  | 'Analisis'
  | 'Validasi'
  | 'Selesai'
  | 'Pengajuan Ditolak'
  | 'Dibatalkan Pelanggan';

export type BillingStatus =
  | 'Menunggu Billing'
  | 'Menunggu Pembayaran'
  | 'Menunggu Verifikasi'
  | 'Lunas'
  | 'Bukti Ditolak'
  | 'Kedaluwarsa'
  | 'Minta Billing Ulang';

export interface StoredFileMeta {
  fileId: string;
  name: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  uploadedBy: string;
}

export type AssetSlotKey =
  | 'logo'
  | 'heroBg'
  | 'heroCardImg'
  | 'sertifikatAkreditasi'
  | 'lampiranAkreditasi'
  | 'strukturOrganisasi'
  | 'posterPengumuman'
  | 'bukuPanduanPdf'
  | 'templateSuratPdf';

export interface CustomPublicDocument {
  id: string;
  title: string;
  category: 'Panduan' | 'Formulir / Template' | 'Pengumuman' | 'Dokumen Mutu';
  description?: string;
  file: StoredFileMeta;
  published: boolean;
}

export interface SiteConfig {
  appName: string;
  appSubtitle: string;
  heroDescription: string;
  institutionName: string;
  labName: string;
  accreditationNumber: string;
  manajerTeknis: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  faxDisplay: string;
  emailLayanan: string;
  jamOperasional: string;
  alamatLengkap: string;
  videoPanduanUrl: string;
  googleFormIkmUrl: string;
  mapsEmbedUrl: string;
  showAnnouncementPopup: boolean;
  customAssets: Partial<Record<AssetSlotKey, StoredFileMeta>>;
  extraDocuments: CustomPublicDocument[];
}

export type ResolvedAssetUrls = Record<AssetSlotKey, string>;

export interface BillingRecord {
  version: number;
  kodeBilling: string;
  bankKanal: string;
  nominalTagihan: number;
  issuedAt: string;
  expiresAt: string;
  catatanBendahara?: string;
  fileBilling?: StoredFileMeta;
  issuedBy: string;
}

export interface PaymentProofRecord {
  paidAt: string;
  metodeBayar: string;
  namaPengirim: string;
  ntpn?: string;
  nominalDibayar: number;
  catatanPelanggan?: string;
  fileBukti: StoredFileMeta;
  verifiedAt?: string;
  verifiedBy?: string;
  alasanPenolakanBukti?: string;
  nomorKwitansi?: string;
}

export interface ContractF71Review {
  kesanggupanPersonil: boolean;
  kondisiAlatBaik: boolean;
  ketersediaanBahanKimia: boolean;
  kesanggupan14HariKerja: boolean;
  keabsahanMetodeUji: boolean;
  manajerTeknis: string;
  catatanKontrak?: string;
  tandaTanganPemohon: string;
  signedAt: string;
}

export interface SurveyIKMRecord {
  submittedAt: string;
  scores: Record<string, number>;
  averageScore: number;
  ikmIndex: number;
  kritikSaran?: string;
}

export interface StatusHistoryEntry {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: UserRole | 'sistem';
  category: 'pengujian' | 'billing' | 'dokumen' | 'komplain';
  title: string;
  note?: string;
}

export interface Submission {
  id: string;
  kodeOrder: string;
  noLp?: string;
  nomorSampel?: string;
  pelangganId: string;
  namaPemohon: string;
  pekerjaan: string;
  namaInstansi: string;
  alamatInstansi: string;
  noHp: string;
  email: string;
  jenisContoh: string;
  deskripsiContoh: string;
  jumlahSampel: number;
  kondisiContoh: string;
  beratVolume: string;
  selectedParamCodes: string[];
  parameterLabels: string[];
  biayaPerSampel: number;
  totalBiaya: number;
  catatanPemohon?: string;
  suratPermohonan?: StoredFileMeta;
  tandaTanganSurat?: string;
  kontrakF71: ContractF71Review;
  statusPengujian: TestingStatus;
  catatanAdmin?: string;
  alasanPenolakan?: string;
  tglSampelDiterima?: string;
  estimasiSelesaiSla?: string;
  billingStatus: BillingStatus;
  activeBilling?: BillingRecord;
  billingHistory: BillingRecord[];
  alasanMintaBillingUlang?: string;
  paymentProof?: PaymentProofRecord;
  fileLhu?: StoredFileMeta;
  tglTerbitLhu?: string;
  catatanLhu?: string;
  surveyIkm?: SurveyIKMRecord;
  history: StatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintF79 {
  id: string;
  submissionId: string;
  pelangganId: string;
  noLp: string;
  kodeOrder: string;
  namaPemohon: string;
  namaInstansi: string;
  jenisContoh: string;
  manajemen: {
    prosedur: string;
    waktuUji: string;
    waktuLaporan: string;
    barangUji: string;
    lainnya: string;
  };
  teknik: {
    metode: string;
    peralatan: string;
    personel: string;
    hasil: string;
    lainnya: string;
  };
  keteranganTambahan: string;
  tandaTanganPemohon: string;
  filePendukung?: StoredFileMeta;
  statusPenanganan: 'Baru' | 'Ditindaklanjuti' | 'Selesai';
  tanggapanAdmin?: string;
  tindakLanjutOleh?: string;
  fileTanggapanAdmin?: StoredFileMeta;
  createdAt: string;
  resolvedAt?: string;
}
