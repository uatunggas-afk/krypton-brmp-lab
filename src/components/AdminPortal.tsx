import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  CheckCircle2,
  CreditCard,
  Database,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  FolderOpen,
  Home,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MessageSquareWarning,
  Printer,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type {
  BillingRecord,
  CloudWorkspaceMeta,
  ComplaintF79,
  StoredFileMeta,
  Submission,
  TestingStatus,
  UserAccount,
} from '../types';
import { IKM_QUESTIONS, formatRupiah } from '../data/tariffs';
import {
  TESTING_STAGES_ORDER,
  addWorkingDays,
  generateNextLpNumber,
  generateSimponiBillingCode,
  getBillingBadgeMeta,
  getTestingBadgeMeta,
  isCloudSyncConfigured,
  makeHistory,
  saveDataUrlFile,
  saveUploadedFile,
} from '../lib/db';
import { generateSimpleOfficialPdfDataUrl } from '../lib/pdfGenerator';
import type { OfficialDocMode } from './OfficialDocumentsModal';

interface AdminPortalProps {
  adminUser: UserAccount;
  users: UserAccount[];
  submissions: Submission[];
  complaints: ComplaintF79[];
  cloudMeta?: CloudWorkspaceMeta;
  onRefreshCloud: () => void;
  onUpdateAdminAccount: (updated: UserAccount) => void;
  onDeleteCustomerUser: (userId: string) => void;
  onUpdateSubmission: (updated: Submission) => void;
  onDeleteSubmission: (id: string) => void;
  onUpdateComplaint: (updated: ComplaintF79) => void;
  onPreviewFile: (file: StoredFileMeta, title?: string) => void;
  onOpenOfficialDoc: (doc: OfficialDocMode) => void;
  onBackLanding: () => void;
  onLogout: () => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({
  adminUser,
  users,
  submissions,
  complaints,
  cloudMeta,
  onRefreshCloud,
  onUpdateAdminAccount,
  onDeleteCustomerUser,
  onUpdateSubmission,
  onDeleteSubmission,
  onUpdateComplaint,
  onPreviewFile,
  onOpenOfficialDoc,
  onBackLanding,
  onLogout,
  onNotify,
}) => {
  const [nav, setNav] = useState<'dashboard' | 'billing' | 'pengajuan' | 'lhu' | 'pengaduan_ikm' | 'pelanggan'>('dashboard');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('semua');
  const [billingFilter, setBillingFilter] = useState<string>('semua');

  const [billTarget, setBillTarget] = useState<Submission | null>(null);
  const [kodeBilling, setKodeBilling] = useState('');
  const [nominalBilling, setNominalBilling] = useState(0);
  const [masaAktifHari, setMasaAktifHari] = useState(7);
  const [catatanBendahara, setCatatanBendahara] = useState('');
  const [billDocMode, setBillDocMode] = useState<'upload' | 'auto_pdf'>('upload');
  const [billFile, setBillFile] = useState<File | null>(null);
  const [billSaving, setBillSaving] = useState(false);

  const [verifyTarget, setVerifyTarget] = useState<Submission | null>(null);
  const [verifyKwitansi, setVerifyKwitansi] = useState('');
  const [rejectPayReason, setRejectPayReason] = useState('');

  const [stageTarget, setStageTarget] = useState<Submission | null>(null);
  const [nextStage, setNextStage] = useState<TestingStatus>('Sampel Diterima');
  const [customNoLp, setCustomNoLp] = useState('');
  const [customNoSampel, setCustomNoSampel] = useState('');
  const [stageNote, setStageNote] = useState('');

  const [lhuTarget, setLhuTarget] = useState<Submission | null>(null);
  const [lhuFile, setLhuFile] = useState<File | null>(null);
  const [lhuNote, setLhuNote] = useState('Laporan Hasil Uji (LHU) telah disahkan Manajer Teknis.');
  const [lhuSaving, setLhuSaving] = useState(false);

  const [replyComp, setReplyComp] = useState<ComplaintF79 | null>(null);
  const [replyStatus, setReplyStatus] = useState<'Ditindaklanjuti' | 'Selesai'>('Selesai');
  const [replyText, setReplyText] = useState('');

  const [admNama, setAdmNama] = useState(adminUser.namaLengkap);
  const [admUsername, setAdmUsername] = useState(adminUser.username);
  const [admEmail, setAdmEmail] = useState(adminUser.email);
  const [admNewPwd, setAdmNewPwd] = useState('');

  const cloudActive = isCloudSyncConfigured();

  const sortedSubs = useMemo(
    () =>
      [...submissions].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [submissions]
  );

  const openComplaintsCount = useMemo(
    () => complaints.filter((c) => c.statusPenanganan !== 'Selesai').length,
    [complaints]
  );

  const kpis = useMemo(() => {
    const total = submissions.length;
    const perluTinjau = submissions.filter((s) => s.statusPengujian === 'Pengajuan Ditinjau').length;
    const antreanBilling = submissions.filter(
      (s) =>
        (s.billingStatus === 'Menunggu Billing' &&
          !['Pengajuan Ditolak', 'Dibatalkan Pelanggan'].includes(s.statusPengujian)) ||
        s.billingStatus === 'Minta Billing Ulang'
    ).length;
    const antreanVerifikasiBayar = submissions.filter(
      (s) => s.billingStatus === 'Menunggu Verifikasi'
    ).length;
    const selesai = submissions.filter((s) => s.statusPengujian === 'Selesai').length;
    const pnbpLunas = submissions
      .filter((s) => s.billingStatus === 'Lunas')
      .reduce((acc, s) => acc + (s.activeBilling?.nominalTagihan ?? s.totalBiaya), 0);

    const surveyed = submissions.filter((s) => Boolean(s.surveyIkm));
    const avgIkm =
      surveyed.length > 0
        ? surveyed.reduce((acc, s) => acc + (s.surveyIkm?.ikmIndex || 0), 0) / surveyed.length
        : 0;

    return {
      total,
      perluTinjau,
      antreanBilling,
      antreanVerifikasiBayar,
      selesai,
      pnbpLunas,
      avgIkm,
      surveyCount: surveyed.length,
    };
  }, [submissions]);

  const openBillingModal = (sub: Submission) => {
    setBillTarget(sub);
    setKodeBilling(
      sub.activeBilling?.kodeBilling &&
        sub.billingStatus !== 'Kedaluwarsa' &&
        sub.billingStatus !== 'Minta Billing Ulang'
        ? sub.activeBilling.kodeBilling
        : ''
    );
    setNominalBilling(sub.activeBilling?.nominalTagihan ?? sub.totalBiaya);
    setMasaAktifHari(7);
    setCatatanBendahara(
      sub.billingStatus === 'Minta Billing Ulang'
        ? 'Billing penyesuaian baru diterbitkan menggantikan kode billing sebelumnya yang kedaluwarsa.'
        : 'Silakan bayar melalui kanal Penerimaan Negara (SIMPONI) sebelum tenggat 7 hari.'
    );
    setBillFile(null);
    setBillDocMode('upload');
  };

  const handleSaveBilling = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!billTarget) return;
    if (!kodeBilling.trim()) {
      onNotify('Masukkan Nomor / Kode Billing terlebih dahulu.', 'error');
      return;
    }
    if (billDocMode === 'upload' && !billFile) {
      onNotify('Pilih berkas PDF/Gambar Billing atau gunakan opsi Buat PDF Tagihan SIMPONI Otomatis.', 'error');
      return;
    }

    setBillSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const expiresIso = new Date(Date.now() + masaAktifHari * 86400000).toISOString();
      const nextVersion = (billTarget.billingHistory?.length || 0) + 1;

      let fileMeta: StoredFileMeta;
      if (billDocMode === 'upload' && billFile) {
        fileMeta = await saveUploadedFile(billFile, adminUser.namaLengkap, {
          category: '02_Billing_SIMPONI',
          refCode: billTarget.kodeOrder,
        });
      } else {
        const pdfDataUrl = generateSimpleOfficialPdfDataUrl(
          'SURAT TAGIHAN BILLING PNBP RESMI (SIMPONI)',
          'Bendahara Penerimaan - Balai Perakitan dan Pengujian Unggas dan Aneka Ternak',
          [
            `## TERBITAN BILLING #${nextVersion}`,
            `Kode Billing SIMPONI : ${kodeBilling.trim()}`,
            `No. Order / No. LP   : ${billTarget.kodeOrder} / ${billTarget.noLp || 'Proses Penerimaan'}`,
            `Wajib Bayar          : ${billTarget.namaPemohon} (${billTarget.namaInstansi})`,
            `Tanggal Terbit       : ${new Date(nowIso).toLocaleString('id-ID')} WIB`,
            `Batas Tenggat Bayar  : ${new Date(expiresIso).toLocaleString('id-ID')} WIB (${masaAktifHari} Hari)`,
            '',
            '## RINCIAN PENGUJIAN (PP NO. 28 TAHUN 2023)',
            `Contoh Uji           : ${billTarget.jenisContoh} - ${billTarget.deskripsiContoh}`,
            `Jumlah Contoh        : ${billTarget.jumlahSampel} Sampel`,
            `Parameter            : ${billTarget.parameterLabels.join(', ')}`,
            `NOMINAL TAGIHAN PNBP : ${formatRupiah(nominalBilling)}`,
            '',
            `Catatan Bendahara    : ${catatanBendahara || '-'}`,
          ]
        );
        fileMeta = await saveDataUrlFile(
          pdfDataUrl,
          `Billing_SIMPONI_${kodeBilling.trim()}_v${nextVersion}.pdf`,
          'application/pdf',
          4150,
          adminUser.namaLengkap,
          {
            category: '02_Billing_SIMPONI',
            refCode: billTarget.kodeOrder,
          }
        );
      }

      const record: BillingRecord = {
        version: nextVersion,
        kodeBilling: kodeBilling.trim(),
        bankKanal: 'SIMPONI PNBP (BNI / Mandiri / BRI / ATM Persepsi)',
        nominalTagihan: nominalBilling,
        issuedAt: nowIso,
        expiresAt: expiresIso,
        catatanBendahara: catatanBendahara.trim() || undefined,
        fileBilling: fileMeta,
        issuedBy: adminUser.namaLengkap,
      };

      const updated: Submission = {
        ...billTarget,
        billingStatus: 'Menunggu Pembayaran',
        activeBilling: record,
        billingHistory: [...(billTarget.billingHistory || []), record],
        alasanMintaBillingUlang: undefined,
        updatedAt: nowIso,
        history: [
          ...billTarget.history,
          makeHistory(
            adminUser.namaLengkap,
            'admin',
            'billing',
            `Billing PNBP Terbitan #${nextVersion} Aktif (${record.kodeBilling})`,
            `Nominal ${formatRupiah(nominalBilling)}, berlaku ${masaAktifHari} hari hingga ${new Date(
              expiresIso
            ).toLocaleDateString('id-ID')}.`
          ),
        ],
      };

      onUpdateSubmission(updated);
      setBillTarget(null);
      onNotify(`Billing SIMPONI ${record.kodeBilling} berhasil diterbitkan ke akun pelanggan!`, 'success');
    } catch {
      onNotify('Gagal menyimpan dokumen Billing.', 'error');
    } finally {
      setBillSaving(false);
    }
  };

  const handleConfirmPayment = (approve: boolean) => {
    if (!verifyTarget || !verifyTarget.paymentProof) return;
    const nowIso = new Date().toISOString();

    if (!approve && !rejectPayReason.trim()) {
      onNotify('Harap isi alasan penolakan bukti pembayaran agar pelanggan dapat memperbaiki.', 'error');
      return;
    }

    const kwitansiNo =
      verifyKwitansi.trim() ||
      `KWT-PNBP/BRMP/${new Date().getFullYear()}/${String(submissions.length).padStart(4, '0')}`;

    const updated: Submission = {
      ...verifyTarget,
      billingStatus: approve ? 'Lunas' : 'Bukti Ditolak',
      paymentProof: {
        ...verifyTarget.paymentProof,
        verifiedAt: nowIso,
        verifiedBy: adminUser.namaLengkap,
        nomorKwitansi: approve ? kwitansiNo : undefined,
        alasanPenolakanBukti: approve ? undefined : rejectPayReason.trim(),
      },
      catatanAdmin: approve
        ? verifyTarget.catatanAdmin
        : `Bukti pembayaran ditolak: ${rejectPayReason.trim()}`,
      updatedAt: nowIso,
      history: [
        ...verifyTarget.history,
        makeHistory(
          adminUser.namaLengkap,
          'admin',
          'billing',
          approve
            ? `Pembayaran Diverifikasi LUNAS (${kwitansiNo})`
            : 'Bukti Pembayaran Ditolak oleh Bendahara',
          approve
            ? 'Tagihan PNBP telah dinyatakan sah dan lunas.'
            : `Alasan: ${rejectPayReason.trim()}`
        ),
      ],
    };

    onUpdateSubmission(updated);
    setVerifyTarget(null);
    setRejectPayReason('');
    setVerifyKwitansi('');
    onNotify(
      approve
        ? 'Pembayaran berhasil dikonfirmasi LUNAS!'
        : 'Bukti pembayaran ditolak, notifikasi terkirim ke pelanggan.',
      approve ? 'success' : 'info'
    );
  };

  const openStageModal = (sub: Submission, presetStage?: TestingStatus) => {
    setStageTarget(sub);
    const targetSt =
      presetStage || (sub.statusPengujian === 'Pengajuan Ditinjau' ? 'Sampel Diterima' : sub.statusPengujian);
    setNextStage(targetSt);
    setCustomNoLp(sub.noLp || generateNextLpNumber(submissions));
    setCustomNoSampel(
      sub.nomorSampel ||
        (sub.jumlahSampel > 1 ? `S-001 s/d S-${String(sub.jumlahSampel).padStart(3, '0')}` : 'S-001')
    );
    setStageNote(sub.catatanAdmin || '');
  };

  const handleSaveStage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stageTarget) return;
    if (nextStage === 'Pengajuan Ditolak' && !stageNote.trim()) {
      onNotify('Mohon isi alasan penolakan permohonan.', 'error');
      return;
    }

    const nowIso = new Date().toISOString();
    const needsLp = ['Sampel Diterima', 'Preparasi', 'Analisis', 'Validasi', 'Selesai'].includes(nextStage);
    const assignedLp = needsLp ? customNoLp.trim() || generateNextLpNumber(submissions) : stageTarget.noLp;
    const tglTerima = stageTarget.tglSampelDiterima || (needsLp ? nowIso : undefined);
    const slaIso = stageTarget.estimasiSelesaiSla || (tglTerima ? addWorkingDays(tglTerima, 14) : undefined);

    const updated: Submission = {
      ...stageTarget,
      statusPengujian: nextStage,
      noLp: assignedLp,
      nomorSampel: needsLp ? customNoSampel.trim() || stageTarget.nomorSampel : stageTarget.nomorSampel,
      tglSampelDiterima: tglTerima,
      estimasiSelesaiSla: slaIso,
      catatanAdmin: stageNote.trim() || stageTarget.catatanAdmin,
      alasanPenolakan: nextStage === 'Pengajuan Ditolak' ? stageNote.trim() : undefined,
      updatedAt: nowIso,
      history: [
        ...stageTarget.history,
        makeHistory(
          adminUser.namaLengkap,
          'admin',
          'pengujian',
          nextStage === 'Sampel Diterima' && !stageTarget.noLp
            ? `Sampel Fisik Diterima — No. LP Terbit: ${assignedLp}`
            : `Status Pengujian Diperbarui: ${nextStage}`,
          stageNote.trim() || undefined
        ),
      ],
    };

    onUpdateSubmission(updated);
    setStageTarget(null);
    onNotify(`Status pengujian diperbarui ke "${nextStage}"!`, 'success');
  };

  const handleSaveLhu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lhuTarget || !lhuFile) {
      onNotify('Silakan pilih berkas PDF Laporan Hasil Uji (LHU) terlebih dahulu.', 'error');
      return;
    }

    setLhuSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const finalLp = lhuTarget.noLp || generateNextLpNumber(submissions);
      const meta = await saveUploadedFile(lhuFile, adminUser.namaLengkap, {
        category: '04_Laporan_Hasil_Uji_LHU',
        refCode: finalLp.replace(/\//g, '-') || lhuTarget.kodeOrder,
      });

      const updated: Submission = {
        ...lhuTarget,
        noLp: finalLp,
        statusPengujian: 'Selesai',
        fileLhu: meta,
        tglTerbitLhu: nowIso,
        catatanLhu: lhuNote.trim(),
        catatanAdmin: lhuNote.trim() || 'Laporan Hasil Uji (LHU PDF) telah terbit.',
        updatedAt: nowIso,
        history: [
          ...lhuTarget.history,
          makeHistory(
            adminUser.namaLengkap,
            'admin',
            'dokumen',
            'Laporan Hasil Uji (LHU PDF) Diunggah — Status Pengujian SELESAI',
            lhuNote.trim()
          ),
        ],
      };

      onUpdateSubmission(updated);
      setLhuTarget(null);
      setLhuFile(null);
      onNotify(`LHU PDF untuk ${finalLp} berhasil diterbitkan!`, 'success');
    } catch {
      onNotify('Gagal mengunggah berkas LHU.', 'error');
    } finally {
      setLhuSaving(false);
    }
  };

  const handleSaveComplaintReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyComp || !replyText.trim()) return;
    const updated: ComplaintF79 = {
      ...replyComp,
      statusPenanganan: replyStatus,
      tanggapanAdmin: replyText.trim(),
      tindakLanjutOleh: `${adminUser.namaLengkap} / Devi Alfionita, S.Si`,
      resolvedAt: replyStatus === 'Selesai' ? new Date().toISOString() : undefined,
    };
    onUpdateComplaint(updated);
    setReplyComp(null);
    setReplyText('');
    onNotify('Tanggapan resmi pengaduan F 7.9 berhasil dikirim ke akun pelanggan!', 'success');
  };

  const handleExportCsv = () => {
    const headers = [
      'No',
      'Kode Order',
      'Tanggal Pengajuan',
      'No LP',
      'Nama Pemohon',
      'Instansi',
      'Jenis Contoh',
      'Uraian Contoh',
      'Jumlah Sampel',
      'Parameter Uji',
      'Total Biaya (Rp)',
      'Kode Billing SIMPONI',
      'Status Billing',
      'Status Pengujian',
      'Skor Survei IKM',
    ];
    const rows = sortedSubs.map((s, idx) => [
      idx + 1,
      s.kodeOrder,
      new Date(s.createdAt).toLocaleDateString('id-ID'),
      s.noLp || '-',
      `"${s.namaPemohon.replace(/"/g, '""')}"`,
      `"${s.namaInstansi.replace(/"/g, '""')}"`,
      `"${s.jenisContoh.replace(/"/g, '""')}"`,
      `"${s.deskripsiContoh.replace(/"/g, '""')}"`,
      s.jumlahSampel,
      `"${s.parameterLabels.join(', ').replace(/"/g, '""')}"`,
      s.activeBilling?.nominalTagihan ?? s.totalBiaya,
      s.activeBilling?.kodeBilling || '-',
      s.billingStatus,
      s.statusPengujian,
      s.surveyIkm ? s.surveyIkm.ikmIndex.toFixed(1) : 'Belum',
    ]);
    const csvContent =
      '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rekapitulasi_KRYPTON_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Berkas CSV Rekapitulasi (Excel-ready) berhasil diunduh!', 'success');
  };

  const handleSaveAdminCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    if (admNewPwd.trim() && admNewPwd.trim().length < 6) {
      onNotify('Password baru minimal 6 karakter.', 'error');
      return;
    }
    onUpdateAdminAccount({
      ...adminUser,
      namaLengkap: admNama.trim(),
      username: admUsername.trim(),
      email: admEmail.trim(),
      password: admNewPwd.trim() ? admNewPwd.trim() : adminUser.password,
    });
    setAdmNewPwd('');
    onNotify('Profil dan kredensial Administrator berhasil diperbarui!', 'success');
  };

  const filteredSubs = useMemo(() => {
    return sortedSubs.filter((s) => {
      if (stageFilter !== 'semua' && s.statusPengujian !== stageFilter) return false;
      if (billingFilter !== 'semua' && s.billingStatus !== billingFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${s.kodeOrder} ${s.noLp || ''} ${s.namaPemohon} ${s.namaInstansi} ${s.jenisContoh} ${s.deskripsiContoh} ${s.activeBilling?.kodeBilling || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sortedSubs, stageFilter, billingFilter, search]);

  const customerUsers = useMemo(() => users.filter((u) => u.role === 'pelanggan'), [users]);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar Admin */}
      <aside className="lg:w-68 bg-teal-900 text-white flex flex-col justify-between shrink-0">
        <div>
          <div className="p-5 border-b border-teal-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src="./assets/img/logo.png"
                alt="Logo BRMP"
                className="h-10 w-10 rounded-xl bg-white p-1 object-contain"
              />
              <div>
                <div className="font-extrabold text-base tracking-wide">KRYPTON</div>
                <div className="text-[11px] text-emerald-300 font-semibold">
                  Admin & Bendahara Lab
                </div>
              </div>
            </div>
          </div>

          <nav className="p-3 space-y-1 text-xs font-semibold">
            {[
              ['dashboard', 'Dashboard & Antrean', LayoutDashboard, 0],
              [
                'billing',
                'Pusat Billing & Verifikasi',
                CreditCard,
                kpis.antreanBilling + kpis.antreanVerifikasiBayar,
              ],
              ['pengajuan', 'Kelola Pengajuan & LP', FlaskConical, kpis.perluTinjau],
              ['lhu', 'Laporan Hasil Uji (LHU)', FileCheck2, 0],
              ['pengaduan_ikm', 'Pengaduan F 7.9 & IKM', MessageSquareWarning, openComplaintsCount],
              ['pelanggan', 'Pelanggan & Akun Admin', Users, 0],
            ].map(([id, label, IconComp, badgeCount]) => {
              const Icon = IconComp as React.ElementType;
              const active = nav === id;
              const count = badgeCount as number;
              return (
                <button
                  key={id as string}
                  type="button"
                  onClick={() => {
                    setNav(id as typeof nav);
                    setStageFilter('semua');
                    setBillingFilter('semua');
                  }}
                  className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 transition cursor-pointer ${
                    active ? 'bg-white text-teal-950 font-extrabold shadow-sm' : 'text-teal-100 hover:bg-teal-800/70'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label as string}</span>
                  </span>
                  {count > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        active ? 'bg-rose-600 text-white' : 'bg-amber-400 text-slate-950'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-teal-800 space-y-2 text-xs">
          <div className="rounded-xl bg-teal-950/70 p-3">
            <div className="font-bold text-white truncate">{adminUser.namaLengkap}</div>
            <div className="text-[11px] flex items-center gap-1.5 mt-1">
              <Database className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
              <span className={cloudActive ? 'text-emerald-300 font-semibold' : 'text-amber-300'}>
                {cloudActive ? 'Cloud: Google Drive & Sheets' : 'Penyimpanan Browser Lokal'}
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onBackLanding}
              className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-white/10 py-2 font-semibold hover:bg-white/20 cursor-pointer"
            >
              <Home className="h-3.5 w-3.5" /> Beranda
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-rose-500/80 py-2 font-bold hover:bg-rose-600 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Keluar
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-7 overflow-y-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              {nav === 'dashboard' && 'Dashboard Pengelola & Bendahara Laboratorium'}
              {nav === 'billing' && 'Pusat Penerbitan Billing SIMPONI & Verifikasi Pembayaran'}
              {nav === 'pengajuan' && 'Kelola Permohonan, Nomor LP & Tahapan Pengujian'}
              {nav === 'lhu' && 'Penerbitan Laporan Hasil Uji (LHU PDF Resmi)'}
              {nav === 'pengaduan_ikm' && 'Penanganan Pengaduan F 7.9 & Analitik Survei IKM'}
              {nav === 'pelanggan' && 'Direktori Pelanggan & Keamanan Akun Administrator'}
            </h1>
            <p className="text-xs text-slate-500">
              Balai Perakitan dan Pengujian Unggas dan Aneka Ternak (BRMP Unggas) • ISO/IEC 17025:2017 (LP-347-IDN)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {cloudMeta?.folderUrl && (
              <a
                href={cloudMeta.folderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
                title="Buka Folder Dokumen Upload di Google Drive"
              >
                <FolderOpen className="h-3.5 w-3.5 text-emerald-700" />
                Folder Drive
                <ExternalLink className="h-3 w-3 opacity-70" />
              </a>
            )}
            {cloudMeta?.spreadsheetUrl && (
              <a
                href={cloudMeta.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
                title="Buka Database & Rekap Pelayanan di Google Sheets"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                Google Sheets
                <ExternalLink className="h-3 w-3 opacity-70" />
              </a>
            )}
            <button
              type="button"
              onClick={onRefreshCloud}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              title="Segarkan Data Terbaru"
            >
              <RefreshCw className="h-3.5 w-3.5 text-teal-700" />
              Sinkronkan
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-white px-3.5 py-2 text-xs font-bold text-teal-800 shadow-2xs hover:bg-teal-50 cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              Ekspor CSV
            </button>
            <button
              type="button"
              onClick={() => setNav('pengaduan_ikm')}
              className="relative rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
              title="Pengaduan Pelanggan"
            >
              <Bell className="h-4 w-4" />
              {openComplaintsCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white">
                  {openComplaintsCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* VIEW 1: DASHBOARD & ACTION QUEUES */}
        {nav === 'dashboard' && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
              {[
                ['Total Pengajuan', kpis.total, 'text-slate-800'],
                ['Menunggu Tinjauan', kpis.perluTinjau, 'text-amber-700'],
                ['Perlu Upload Billing', kpis.antreanBilling, 'text-blue-700'],
                ['Verifikasi Bayar', kpis.antreanVerifikasiBayar, 'text-purple-700'],
                ['PNBP Terverifikasi', formatRupiah(kpis.pnbpLunas), 'text-emerald-700'],
                ['Indeks IKM', kpis.surveyCount ? `${kpis.avgIkm.toFixed(1)} / 100` : '-', 'text-teal-700'],
              ].map(([lbl, val, cls]) => (
                <div key={lbl as string} className="rounded-2xl bg-white p-4 border border-slate-200 shadow-2xs">
                  <div className="text-[11px] font-semibold text-slate-500">{lbl as string}</div>
                  <div className={`mt-1 text-lg font-extrabold truncate ${cls}`}>{val}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
                    1. Permohonan Baru (Penerimaan Sampel)
                  </h3>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                    {kpis.perluTinjau}
                  </span>
                </div>
                {sortedSubs.filter((s) => s.statusPengujian === 'Pengajuan Ditinjau').length === 0 ? (
                  <p className="text-xs text-slate-400 py-4">Belum ada permohonan baru yang menunggu tinjauan.</p>
                ) : (
                  sortedSubs
                    .filter((s) => s.statusPengujian === 'Pengajuan Ditinjau')
                    .slice(0, 4)
                    .map((s) => (
                      <div key={s.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-2">
                        <div className="flex justify-between font-bold text-slate-800">
                          <span>{s.namaPemohon}</span>
                          <span className="text-teal-700">{s.kodeOrder}</span>
                        </div>
                        <div className="text-slate-600">
                          {s.jenisContoh} — {s.deskripsiContoh} ({s.jumlahSampel} Sampel)
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => openStageModal(s, 'Sampel Diterima')}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700 cursor-pointer"
                          >
                            Terima & Terbitkan LP
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenOfficialDoc({ type: 'kontrak_f71', submission: s })}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            Cek F 7.1
                          </button>
                        </div>
                      </div>
                    ))
                )}
              </div>

              <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-blue-800">
                    2. Antrean Upload Billing Bendahara
                  </h3>
                  <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-900">
                    {kpis.antreanBilling}
                  </span>
                </div>
                {sortedSubs.filter(
                  (s) =>
                    (s.billingStatus === 'Menunggu Billing' &&
                      !['Pengajuan Ditolak', 'Dibatalkan Pelanggan'].includes(s.statusPengujian)) ||
                    s.billingStatus === 'Minta Billing Ulang'
                ).length === 0 ? (
                  <p className="text-xs text-slate-400 py-4">Tidak ada antrean penerbitan billing baru.</p>
                ) : (
                  sortedSubs
                    .filter(
                      (s) =>
                        (s.billingStatus === 'Menunggu Billing' &&
                          !['Pengajuan Ditolak', 'Dibatalkan Pelanggan'].includes(s.statusPengujian)) ||
                        s.billingStatus === 'Minta Billing Ulang'
                    )
                    .slice(0, 4)
                    .map((s) => (
                      <div key={s.id} className="rounded-xl border border-blue-200 bg-blue-50/40 p-3 text-xs space-y-2">
                        <div className="flex justify-between font-bold text-slate-800">
                          <span>{s.namaPemohon}</span>
                          <span className="text-blue-800">{formatRupiah(s.totalBiaya)}</span>
                        </div>
                        <div className="text-slate-600">
                          {s.noLp || s.kodeOrder} • {s.jenisContoh} ({s.jumlahSampel} Sampel)
                        </div>
                        {s.billingStatus === 'Minta Billing Ulang' && (
                          <div className="text-[11px] font-semibold text-purple-800">
                            ⟳ Permintaan Billing Ulang: "{s.alasanMintaBillingUlang}"
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => openBillingModal(s)}
                          className="w-full rounded-lg bg-blue-600 py-1.5 font-bold text-white hover:bg-blue-700 cursor-pointer"
                        >
                          <Upload className="inline h-3.5 w-3.5 mr-1" /> Upload / Terbitkan Billing SIMPONI
                        </button>
                      </div>
                    ))
                )}
              </div>

              <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-purple-800">
                    3. Verifikasi Bukti Pembayaran
                  </h3>
                  <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-purple-900">
                    {kpis.antreanVerifikasiBayar}
                  </span>
                </div>
                {sortedSubs.filter((s) => s.billingStatus === 'Menunggu Verifikasi').length === 0 ? (
                  <p className="text-xs text-slate-400 py-4">Belum ada bukti bayar yang menunggu verifikasi.</p>
                ) : (
                  sortedSubs
                    .filter((s) => s.billingStatus === 'Menunggu Verifikasi')
                    .slice(0, 4)
                    .map((s) => (
                      <div key={s.id} className="rounded-xl border border-purple-200 bg-purple-50/40 p-3 text-xs space-y-2">
                        <div className="flex justify-between font-bold text-slate-800">
                          <span>{s.namaPemohon}</span>
                          <span className="text-teal-800">
                            {formatRupiah(s.activeBilling?.nominalTagihan ?? s.totalBiaya)}
                          </span>
                        </div>
                        <div className="text-slate-600">
                          Billing: <span className="font-mono font-bold">{s.activeBilling?.kodeBilling}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setVerifyTarget(s)}
                          className="w-full rounded-lg bg-teal-700 py-1.5 font-bold text-white hover:bg-teal-800 cursor-pointer"
                        >
                          Periksa Bukti & Verifikasi Lunas
                        </button>
                      </div>
                    ))
                )}
              </div>
            </div>
          </>
        )}

        {/* VIEW 2 & 3: BILLING CENTER OR SUBMISSION MANAGEMENT TABLE */}
        {(nav === 'billing' || nav === 'pengajuan' || nav === 'dashboard') && (
          <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-extrabold text-slate-900">
                {nav === 'billing'
                  ? 'Daftar Tagihan Billing SIMPONI & Status Pembayaran Pelanggan'
                  : 'Daftar Permohonan Pengujian Laboratorium'}
              </h3>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                {nav === 'billing' ? (
                  <select
                    value={billingFilter}
                    onChange={(e) => setBillingFilter(e.target.value)}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold"
                  >
                    <option value="semua">Semua Status Billing</option>
                    <option value="Menunggu Billing">Menunggu Penerbitan Billing</option>
                    <option value="Minta Billing Ulang">Permintaan Billing Ulang</option>
                    <option value="Menunggu Pembayaran">Billing Aktif (Menunggu Bayar)</option>
                    <option value="Menunggu Verifikasi">Menunggu Verifikasi Bukti</option>
                    <option value="Lunas">Lunas Terverifikasi</option>
                    <option value="Bukti Ditolak">Bukti Ditolak</option>
                    <option value="Kedaluwarsa">Billing Kedaluwarsa</option>
                  </select>
                ) : (
                  <select
                    value={stageFilter}
                    onChange={(e) => setStageFilter(e.target.value)}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold"
                  >
                    <option value="semua">Semua Tahapan Uji</option>
                    {TESTING_STAGES_ORDER.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                    <option value="Pengajuan Ditolak">Pengajuan Ditolak</option>
                    <option value="Dibatalkan Pelanggan">Dibatalkan Pelanggan</option>
                  </select>
                )}

                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari pemohon, LP, kode billing..."
                    className="rounded-xl border border-slate-300 py-2 pl-8 pr-3 w-56 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {filteredSubs.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                Belum ada data permohonan pengujian yang masuk.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase text-[11px]">
                      <th className="py-3 px-3">Order / No. LP</th>
                      <th className="py-3 px-3">Pemohon & Instansi</th>
                      <th className="py-3 px-3">Contoh & Parameter</th>
                      <th className="py-3 px-3">Billing & Pembayaran</th>
                      <th className="py-3 px-3">Tahapan Uji</th>
                      <th className="py-3 px-3 text-right">Aksi Pengelola</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredSubs.map((s) => {
                      const tBadge = getTestingBadgeMeta(s.statusPengujian);
                      const bBadge = getBillingBadgeMeta(s.billingStatus);
                      return (
                        <tr key={s.id} className="hover:bg-slate-50/80">
                          <td className="py-3 px-3 align-top whitespace-nowrap">
                            <div className="font-mono font-extrabold text-teal-800">
                              {s.noLp || 'Belum Ber-LP'}
                            </div>
                            <div className="text-[11px] text-slate-500">{s.kodeOrder}</div>
                            <div className="text-[10px] text-slate-400">
                              {new Date(s.createdAt).toLocaleDateString('id-ID')}
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top">
                            <div className="font-bold text-slate-900">{s.namaPemohon}</div>
                            <div className="text-[11px] text-slate-500">{s.namaInstansi}</div>
                            <div className="text-[10px] text-slate-400">{s.noHp}</div>
                          </td>
                          <td className="py-3 px-3 align-top max-w-xs">
                            <div className="font-semibold text-slate-800">
                              {s.jenisContoh} ({s.jumlahSampel} Sampel)
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">{s.deskripsiContoh}</div>
                            <div className="text-[10px] text-teal-700 font-semibold mt-0.5">
                              {s.selectedParamCodes.length} parameter uji
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top">
                            <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${bBadge.colorClass}`}>
                              {bBadge.label}
                            </span>
                            <div className="font-extrabold text-slate-800 mt-1">
                              {formatRupiah(s.activeBilling?.nominalTagihan ?? s.totalBiaya)}
                            </div>
                            {s.activeBilling && (
                              <div className="font-mono text-[10.5px] text-slate-500">
                                Kode: {s.activeBilling.kodeBilling}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 align-top">
                            <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${tBadge.colorClass}`}>
                              {tBadge.label}
                            </span>
                            {s.fileLhu && (
                              <div className="text-[10.5px] font-bold text-emerald-700 mt-1">
                                ✓ LHU PDF Tersedia
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 align-top text-right">
                            <div className="flex flex-wrap justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openBillingModal(s)}
                                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 font-bold text-white hover:bg-blue-700 cursor-pointer"
                                title="Upload / Perbarui Dokumen Billing Bendahara"
                              >
                                <Upload className="h-3.5 w-3.5" />
                                {s.activeBilling ? 'Billing' : 'Upload Billing'}
                              </button>

                              {s.paymentProof && (
                                <button
                                  type="button"
                                  onClick={() => setVerifyTarget(s)}
                                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold cursor-pointer ${
                                    s.billingStatus === 'Menunggu Verifikasi'
                                      ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                                  }`}
                                >
                                  <CreditCard className="h-3.5 w-3.5" /> Cek Bayar
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => openStageModal(s)}
                                className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1.5 font-bold text-white hover:bg-teal-800 cursor-pointer"
                              >
                                Tahapan / LP
                              </button>

                              <button
                                type="button"
                                onClick={() => onOpenOfficialDoc({ type: 'kontrak_f71', submission: s })}
                                className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                                title="Lihat & Cetak Kontrak F 7.1"
                              >
                                F 7.1
                              </button>

                              {s.suratPermohonan && (
                                <button
                                  type="button"
                                  onClick={() => onPreviewFile(s.suratPermohonan!, 'Surat Permohonan')}
                                  className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                                  title="Lihat Surat Permohonan"
                                >
                                  <FileText className="h-3.5 w-3.5" />
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Hapus permanen data pengajuan ${s.kodeOrder}?`)) {
                                    onDeleteSubmission(s.id);
                                    onNotify('Data pengajuan dihapus.', 'info');
                                  }
                                }}
                                className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1.5 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                title="Hapus Pengajuan"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* VIEW 4: LHU MANAGEMENT */}
        {nav === 'lhu' && (
          <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-2xs space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Penerbitan & Unggah Laporan Hasil Uji (LHU PDF)
              </h3>
              <p className="text-xs text-slate-500">
                Unggah berkas LHU PDF resmi untuk pengajuan ber-LP. Begitu LHU diunggah, status otomatis berubah menjadi <strong>Selesai</strong>.
              </p>
            </div>

            {sortedSubs.filter((s) => !['Pengajuan Ditolak', 'Dibatalkan Pelanggan'].includes(s.statusPengujian)).length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                Belum ada sampel aktif untuk penerbitan LHU.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase text-[11px]">
                      <th className="py-3 px-3">No. LP</th>
                      <th className="py-3 px-3">Pemohon & Instansi</th>
                      <th className="py-3 px-3">Contoh Uji</th>
                      <th className="py-3 px-3">Status Bayar & Survei</th>
                      <th className="py-3 px-3">Berkas LHU PDF</th>
                      <th className="py-3 px-3 text-right">Aksi LHU</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {sortedSubs
                      .filter((s) => !['Pengajuan Ditolak', 'Dibatalkan Pelanggan'].includes(s.statusPengujian))
                      .map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="py-3 px-3 font-mono font-extrabold text-teal-800">
                            {s.noLp || '(Belum Terbit LP)'}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-bold text-slate-900">{s.namaPemohon}</div>
                            <div className="text-[11px] text-slate-500">{s.namaInstansi}</div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-semibold">{s.jenisContoh}</div>
                            <div className="text-[11px] text-slate-500">{s.deskripsiContoh}</div>
                          </td>
                          <td className="py-3 px-3">
                            <div>Pembayaran: <strong>{s.billingStatus}</strong></div>
                            <div className="text-[11px] text-slate-500">
                              Survei IKM:{' '}
                              <strong>{s.surveyIkm ? `Sudah (${s.surveyIkm.ikmIndex.toFixed(1)})` : 'Belum'}</strong>
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            {s.fileLhu ? (
                              <button
                                type="button"
                                onClick={() => onPreviewFile(s.fileLhu!, `LHU — ${s.noLp}`)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5" /> Lihat PDF LHU
                              </button>
                            ) : (
                              <span className="text-slate-400 italic">Belum diunggah</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setLhuTarget(s);
                                setLhuFile(null);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 font-bold text-white hover:bg-teal-800 cursor-pointer"
                            >
                              <Upload className="h-3.5 w-3.5" />
                              {s.fileLhu ? 'Ganti File LHU' : 'Upload LHU PDF'}
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* VIEW 5: COMPLAINTS F 7.9 & IKM ANALYTICS */}
        {nav === 'pengaduan_ikm' && (
          <div className="space-y-6">
            <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-2xs space-y-4">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <MessageSquareWarning className="h-4 w-4 text-rose-600" />
                Kotak Masuk & Arsip Pengaduan Pelanggan (Dokumen F 7.9)
              </h3>

              {complaints.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Belum ada pengaduan atau komplain hasil uji F 7.9 dari pelanggan.
                </p>
              ) : (
                <div className="space-y-3">
                  {complaints.map((c) => (
                    <div key={c.id} className="rounded-2xl border border-slate-200 p-4 text-xs space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono font-bold text-white mr-2">
                            {c.noLp}
                          </span>
                          <strong>{c.namaPemohon}</strong> ({c.namaInstansi}) — {c.jenisContoh}
                        </div>
                        <span
                          className={`rounded-full px-3 py-0.5 font-bold ${
                            c.statusPenanganan === 'Selesai'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {c.statusPenanganan}
                        </span>
                      </div>
                      <p className="text-slate-700">
                        <strong>Keluhan:</strong> {c.keteranganTambahan || '-'}
                      </p>
                      {c.tanggapanAdmin && (
                        <div className="rounded-xl bg-teal-50 border border-teal-200 p-2.5 text-teal-950">
                          <strong>Tanggapan Admin:</strong> {c.tanggapanAdmin}
                        </div>
                      )}
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setReplyComp(c);
                            setReplyText(c.tanggapanAdmin || '');
                            setReplyStatus('Selesai');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 font-bold text-white hover:bg-teal-800 cursor-pointer"
                        >
                          <Send className="h-3.5 w-3.5" /> Beri Tanggapan Resmi
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenOfficialDoc({ type: 'komplain_f79', complaint: c })}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5" /> Cetak F 7.9
                        </button>
                        {c.filePendukung && (
                          <button
                            type="button"
                            onClick={() => onPreviewFile(c.filePendukung!, 'Lampiran Bukti Komplain')}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" /> Lampiran
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-teal-700" />
                    Rekapitulasi Indeks Kepuasan Masyarakat (IKM — 9 Unsur Pelayanan)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Hasil survei pelanggan yang terisi otomatis saat pengunduhan LHU PDF.
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-right">
                  <div className="text-[11px] text-emerald-700 font-semibold">Nilai IKM Unit Pelayanan</div>
                  <div className="text-lg font-extrabold text-emerald-900">
                    {kpis.surveyCount > 0 ? `${kpis.avgIkm.toFixed(2)} (${kpis.surveyCount} Responden)` : 'Belum ada responden'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {IKM_QUESTIONS.map((q) => {
                  const surveyed = submissions.filter((s) => s.surveyIkm);
                  const avgU =
                    surveyed.length > 0
                      ? surveyed.reduce((acc, s) => acc + (s.surveyIkm?.scores[q.id] || 4), 0) /
                        surveyed.length
                      : 0;
                  return (
                    <div key={q.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="flex justify-between font-bold text-slate-800 mb-1">
                        <span>Unsur {q.code}</span>
                        <span className="text-teal-700">{surveyed.length ? `${avgU.toFixed(2)} / 4.00` : '-'}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-2">{q.label}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* VIEW 6: CUSTOMERS & ADMIN SECURITY */}
        {nav === 'pelanggan' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-2xl bg-white p-5 border border-slate-200 shadow-2xs space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Direktori Akun Pelanggan Terdaftar ({customerUsers.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Akun pelanggan yang mendaftar mandiri melalui halaman registrasi.
                </p>
              </div>

              {customerUsers.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Belum ada akun pelanggan terdaftar. Pelanggan baru dapat mendaftar melalui menu Daftar Pelanggan di halaman utama.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase text-[11px]">
                        <th className="py-2.5 px-3">Nama & Username</th>
                        <th className="py-2.5 px-3">Instansi</th>
                        <th className="py-2.5 px-3">Kontak</th>
                        <th className="py-2.5 px-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {customerUsers.map((u) => {
                        const count = submissions.filter((s) => s.pelangganId === u.id).length;
                        return (
                          <tr key={u.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-slate-900">{u.namaLengkap}</div>
                              <div className="font-mono text-[11px] text-teal-700">
                                @{u.username} • {count} uji
                              </div>
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-semibold">{u.instansi}</div>
                              <div className="text-[11px] text-slate-500">{u.pekerjaan}</div>
                            </td>
                            <td className="py-2.5 px-3">
                              <div>{u.email}</div>
                              <div className="text-[11px] text-slate-500">{u.noHp}</div>
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `Hapus akun pelanggan ${u.namaLengkap} (@${u.username})?`
                                    )
                                  ) {
                                    onDeleteCustomerUser(u.id);
                                  }
                                }}
                                className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                title="Hapus Akun Pelanggan"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-white p-5 border border-slate-200 shadow-2xs space-y-4 text-xs">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-teal-700" />
                  Pengaturan Akun & Password Administrator
                </h3>
                <p className="text-slate-500 mt-0.5">
                  Ubah nama tampilan, username login, atau password akun pengelola laboratorium Anda.
                </p>
              </div>

              <form onSubmit={handleSaveAdminCredentials} className="space-y-3.5">
                <div>
                  <label className="font-bold text-slate-700 mb-1 block">Nama Tampilan Admin / Bendahara</label>
                  <input
                    type="text"
                    required
                    value={admNama}
                    onChange={(e) => setAdmNama(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 mb-1 block">Username Login Admin</label>
                  <input
                    type="text"
                    required
                    value={admUsername}
                    onChange={(e) => setAdmUsername(e.target.value.replace(/\s+/g, ''))}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 mb-1 block">Email Admin</label>
                  <input
                    type="email"
                    required
                    value={admEmail}
                    onChange={(e) => setAdmEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 mb-1 block">
                    Password Baru Admin (Kosongkan jika tidak diganti)
                  </label>
                  <input
                    type="password"
                    value={admNewPwd}
                    onChange={(e) => setAdmNewPwd(e.target.value)}
                    placeholder="Masukkan password baru minimal 6 karakter"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-teal-700 py-2.5 font-extrabold text-white hover:bg-teal-800 cursor-pointer"
                >
                  Simpan Akun Administrator
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      {billTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 text-xs max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Terbitkan / Upload Dokumen Billing Bendahara
                </h3>
                <p className="text-[11px] text-slate-500">
                  {billTarget.kodeOrder} {billTarget.noLp ? `• ${billTarget.noLp}` : ''} — {billTarget.namaPemohon}
                </p>
              </div>
              <button type="button" onClick={() => setBillTarget(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            {billTarget.billingHistory.length > 0 && (
              <div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 p-3 text-amber-950">
                Pengajuan ini sudah memiliki <strong>{billTarget.billingHistory.length} riwayat billing</strong>. Menerbitkan billing baru akan memperbarui kode aktif & mereset masa tenggat bayar.
              </div>
            )}

            <form onSubmit={handleSaveBilling} className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">15 Digit Kode Billing SIMPONI *</label>
                  <button
                    type="button"
                    onClick={() => setKodeBilling(generateSimponiBillingCode())}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3" /> Isi Format Otomatis
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={kodeBilling}
                  onChange={(e) => setKodeBilling(e.target.value)}
                  placeholder="Ketik / tempel 15 digit Kode Billing SIMPONI..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm font-extrabold tracking-wider"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 mb-1 block">Nominal Tagihan PNBP (Rp) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={nominalBilling}
                    onChange={(e) => setNominalBilling(parseInt(e.target.value, 10) || 0)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 mb-1 block">Masa Aktif Billing *</label>
                  <select
                    value={masaAktifHari}
                    onChange={(e) => setMasaAktifHari(parseInt(e.target.value, 10))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 bg-white font-semibold"
                  >
                    <option value={7}>7 Hari Kalender (Standar SIMPONI)</option>
                    <option value={14}>14 Hari Kalender</option>
                    <option value={3}>3 Hari Kalender</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 mb-1.5 block">Sumber Berkas Dokumen Billing *</label>
                <div className="grid grid-cols-2 gap-2 mb-2.5">
                  <button
                    type="button"
                    onClick={() => setBillDocMode('upload')}
                    className={`rounded-xl border py-2 px-3 font-bold transition cursor-pointer ${
                      billDocMode === 'upload'
                        ? 'border-blue-600 bg-blue-50 text-blue-900'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    Unggah File PDF / Gambar
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillDocMode('auto_pdf')}
                    className={`rounded-xl border py-2 px-3 font-bold transition cursor-pointer ${
                      billDocMode === 'auto_pdf'
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    Buat PDF SIMPONI Otomatis
                  </button>
                </div>

                {billDocMode === 'upload' ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3">
                    <input
                      type="file"
                      accept=".pdf,image/png,image/jpeg,image/jpg"
                      onChange={(e) => setBillFile(e.target.files?.[0] || null)}
                      className="w-full"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      Mendukung <strong>PDF, PNG, JPG, JPEG</strong> dari cetakan SIMPONI Bendahara (Maks. 10 MB).
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-emerald-900">
                    ✓ Sistem otomatis men-generate berkas PDF resmi <strong>Surat Tagihan Billing PNBP SIMPONI</strong> dengan Kode Billing yang Anda masukkan agar langsung siap diunduh pelanggan.
                  </div>
                )}
              </div>

              <div>
                <label className="font-bold text-slate-700 mb-1 block">Catatan Bendahara untuk Pelanggan</label>
                <textarea
                  rows={2}
                  value={catatanBendahara}
                  onChange={(e) => setCatatanBendahara(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBillTarget(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 font-bold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={billSaving}
                  className="rounded-xl bg-blue-600 px-5 py-2 font-extrabold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {billSaving ? 'Menyimpan...' : 'Terbitkan & Aktifkan Billing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {verifyTarget && verifyTarget.paymentProof && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">
                Verifikasi Bukti Pembayaran PNBP
              </h3>
              <button type="button" onClick={() => setVerifyTarget(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Wajib Bayar:</span>
                <strong>{verifyTarget.namaPemohon}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Kode Billing:</span>
                <strong className="font-mono">{verifyTarget.activeBilling?.kodeBilling || '-'}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Nominal Tagihan:</span>
                <strong className="text-teal-800 text-sm">
                  {formatRupiah(verifyTarget.activeBilling?.nominalTagihan ?? verifyTarget.totalBiaya)}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Kanal Bayar Pelanggan:</span>
                <strong>{verifyTarget.paymentProof.metodeBayar}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">NTPN / Referensi:</span>
                <strong className="font-mono">{verifyTarget.paymentProof.ntpn || '-'}</strong>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  onPreviewFile(verifyTarget.paymentProof!.fileBukti, 'Bukti Pembayaran Pelanggan')
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-50 border border-teal-300 py-2.5 font-bold text-teal-900 hover:bg-teal-100 cursor-pointer"
              >
                <Eye className="h-4 w-4" /> Buka Berkas Bukti Bayar
              </button>
              {verifyTarget.activeBilling?.fileBilling && (
                <button
                  type="button"
                  onClick={() =>
                    onPreviewFile(verifyTarget.activeBilling!.fileBilling!, 'Dokumen Billing Bendahara')
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="h-4 w-4" /> Cek Billing
                </button>
              )}
            </div>

            <div>
              <label className="font-bold text-slate-700 mb-1 block">
                Nomor Kwitansi / Tanda Lunas (Otomatis jika dikosongkan)
              </label>
              <input
                type="text"
                value={verifyKwitansi}
                onChange={(e) => setVerifyKwitansi(e.target.value)}
                placeholder="Contoh: KWT-PNBP/BRMP/2026/0001"
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 mb-1 block">
                Alasan Penolakan (Isi HANYA jika bukti tidak valid / ditolak)
              </label>
              <input
                type="text"
                value={rejectPayReason}
                onChange={(e) => setRejectPayReason(e.target.value)}
                placeholder="Contoh: Nominal tidak sesuai atau foto struk buram..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>

            <div className="flex justify-between gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => handleConfirmPayment(false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 font-bold text-white hover:bg-rose-700 cursor-pointer"
              >
                <XCircle className="h-4 w-4" /> Tolak Bukti
              </button>
              <button
                type="button"
                onClick={() => handleConfirmPayment(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 font-extrabold text-white shadow-sm hover:bg-emerald-700 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" /> Konfirmasi LUNAS
              </button>
            </div>
          </div>
        </div>
      )}

      {stageTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Update Tahapan Uji & Nomor Penerimaan (LP)
                </h3>
                <p className="text-[11px] text-slate-500">
                  {stageTarget.namaPemohon} • {stageTarget.jenisContoh} ({stageTarget.jumlahSampel} Sampel)
                </p>
              </div>
              <button type="button" onClick={() => setStageTarget(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStage} className="space-y-3.5">
              <div>
                <label className="font-bold text-slate-700 mb-1 block">Pilih Tahapan Status Pengujian *</label>
                <select
                  value={nextStage}
                  onChange={(e) => setNextStage(e.target.value as TestingStatus)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 bg-white font-bold text-slate-800"
                >
                  <option value="Pengajuan Ditinjau">1. Pengajuan Ditinjau</option>
                  <option value="Sampel Diterima">2. Sampel Diterima (Terbitkan No. LP & Mulai SLA 14 Hari)</option>
                  <option value="Preparasi">3. Preparasi Sampel</option>
                  <option value="Analisis">4. Analisis Kimia Laboratorium</option>
                  <option value="Validasi">5. Validasi Hasil (Manajer Teknis)</option>
                  <option value="Selesai">6. Selesai</option>
                  <option value="Pengajuan Ditolak">✕ Pengajuan Ditolak</option>
                </select>
              </div>

              {['Sampel Diterima', 'Preparasi', 'Analisis', 'Validasi', 'Selesai'].includes(nextStage) && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 mb-1 block">Nomor Penerimaan (No. LP)</label>
                    <input
                      type="text"
                      value={customNoLp}
                      onChange={(e) => setCustomNoLp(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono font-bold text-teal-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 mb-1 block">Kode / Nomor Sampel Lab</label>
                    <input
                      type="text"
                      value={customNoSampel}
                      onChange={(e) => setCustomNoSampel(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="font-bold text-slate-700 mb-1 block">
                  {nextStage === 'Pengajuan Ditolak'
                    ? 'Alasan Penolakan Permohonan (Wajib) *'
                    : 'Pesan / Catatan Status untuk Pelanggan (Opsional)'}
                </label>
                <textarea
                  rows={3}
                  value={stageNote}
                  onChange={(e) => setStageNote(e.target.value)}
                  placeholder="Contoh: Sampel fisik diterima dalam kondisi baik dan lengkap..."
                  className="w-full rounded-xl border border-slate-300 p-3"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStageTarget(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 font-bold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-700 px-5 py-2 font-extrabold text-white hover:bg-teal-800 cursor-pointer"
                >
                  Simpan Perubahan Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {lhuTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Unggah Laporan Hasil Uji (LHU PDF Resmi)
                </h3>
                <p className="text-[11px] text-slate-500">
                  {lhuTarget.noLp || lhuTarget.kodeOrder} — {lhuTarget.namaPemohon}
                </p>
              </div>
              <button type="button" onClick={() => setLhuTarget(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLhu} className="space-y-3.5">
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
                <label className="font-bold text-slate-700 mb-1.5 block">
                  Pilih Berkas PDF Laporan Hasil Uji *
                </label>
                <input
                  type="file"
                  required
                  accept="application/pdf,.pdf"
                  onChange={(e) => setLhuFile(e.target.files?.[0] || null)}
                  className="w-full"
                />
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Format wajib <strong>.PDF</strong> resmi yang telah divalidasi Manajer Teknis (Maks. 20 MB).
                </p>
              </div>

              <div>
                <label className="font-bold text-slate-700 mb-1 block">Catatan Penerbitan LHU</label>
                <textarea
                  rows={2}
                  value={lhuNote}
                  onChange={(e) => setLhuNote(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLhuTarget(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 font-bold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!lhuFile || lhuSaving}
                  className="rounded-xl bg-emerald-600 px-5 py-2 font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                >
                  {lhuSaving ? 'Mengunggah...' : 'Unggah LHU & Tandai Selesai'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {replyComp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 text-xs">
            <h3 className="text-base font-extrabold text-slate-900 mb-1">
              Tindak Lanjut & Balasan Pengaduan F 7.9
            </h3>
            <p className="text-slate-500 mb-4">
              {replyComp.noLp} — {replyComp.namaPemohon} ({replyComp.jenisContoh})
            </p>
            <form onSubmit={handleSaveComplaintReply} className="space-y-3.5">
              <div>
                <label className="font-bold text-slate-700 mb-1 block">Status Penanganan</label>
                <select
                  value={replyStatus}
                  onChange={(e) => setReplyStatus(e.target.value as typeof replyStatus)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white font-bold"
                >
                  <option value="Ditindaklanjuti">Sedang Ditindaklanjuti / Verifikasi Ulang Lab</option>
                  <option value="Selesai">Selesai Ditangani</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700 mb-1 block">
                  Penjelasan & Tanggapan Resmi Manajer Teknis / Admin *
                </label>
                <textarea
                  rows={4}
                  required
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Tuliskan hasil verifikasi data mentah, kaji ulang metode, atau jadwal uji ulang..."
                  className="w-full rounded-xl border border-slate-300 p-3"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReplyComp(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 font-bold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-700 px-5 py-2 font-extrabold text-white hover:bg-teal-800 cursor-pointer"
                >
                  Simpan & Kirim Balasan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
