import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  Eye,
  FileCheck2,
  FilePlus2,
  FileSignature,
  FileText,
  FlaskConical,
  HelpCircle,
  History,
  Home,
  LogOut,
  MessageSquareWarning,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Upload,
  UserCog,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ComplaintF79,
  PaymentProofRecord,
  StoredFileMeta,
  Submission,
  SurveyIKMRecord,
  UserAccount,
} from '../types';
import { IKM_QUESTIONS, formatRupiah } from '../data/tariffs';
import {
  TESTING_STAGES_ORDER,
  getBillingBadgeMeta,
  getTestingBadgeMeta,
  makeHistory,
  saveUploadedFile,
} from '../lib/db';
import { NewSubmissionModal } from './NewSubmissionModal';
import { SignatureCanvas } from './SignatureCanvas';
import type { OfficialDocMode } from './OfficialDocumentsModal';

interface CustomerPortalProps {
  user: UserAccount;
  submissions: Submission[];
  complaints: ComplaintF79[];
  pendingInitParams?: { codes: string[]; qty: number } | null;
  onClearPendingInitParams: () => void;
  onCreateSubmission: (sub: Submission) => void;
  onUpdateSubmission: (sub: Submission) => void;
  onCreateComplaint: (complaint: ComplaintF79, updatedSub: Submission) => void;
  onUpdateUserProfile: (updated: UserAccount) => void;
  onPreviewFile: (file: StoredFileMeta, title?: string) => void;
  onOpenOfficialDoc: (doc: OfficialDocMode) => void;
  onSwitchToAdminDemo?: () => void;
  onBackLanding: () => void;
  onLogout: () => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

export const CustomerPortal: React.FC<CustomerPortalProps> = ({
  user,
  submissions,
  complaints,
  pendingInitParams,
  onClearPendingInitParams,
  onCreateSubmission,
  onUpdateSubmission,
  onCreateComplaint,
  onUpdateUserProfile,
  onPreviewFile,
  onOpenOfficialDoc,
  onSwitchToAdminDemo,
  onBackLanding,
  onLogout,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<'pengajuan' | 'komplain' | 'panduan' | 'profil'>('pengajuan');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('semua');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Modals
  const [showNewModal, setShowNewModal] = useState(Boolean(pendingInitParams));
  const [cloneSource, setCloneSource] = useState<Submission | null>(null);

  // Upload Payment Modal State
  const [paySub, setPaySub] = useState<Submission | null>(null);
  const [payMethod, setPayMethod] = useState('BNI Mobile Banking - Penerimaan Negara (MPN)');
  const [paySender, setPaySender] = useState(user.namaLengkap);
  const [payNtpn, setPayNtpn] = useState('');
  const [payNote, setPayNote] = useState('');
  const [payFile, setPayFile] = useState<File | null>(null);
  const [payUploading, setPayUploading] = useState(false);

  // Re-Billing Request Modal State
  const [rebillSub, setRebillSub] = useState<Submission | null>(null);
  const [rebillReason, setRebillReason] = useState('Masa berlaku kode billing 7 hari telah habis, mohon diterbitkan kode billing baru.');

  // IKM Survey Modal State
  const [surveySub, setSurveySub] = useState<Submission | null>(null);
  const [ikmScores, setIkmScores] = useState<Record<string, number>>(() =>
    Object.fromEntries(IKM_QUESTIONS.map((q) => [q.id, 4]))
  );
  const [ikmSaran, setIkmSaran] = useState('');

  // F 7.9 Complaint Modal State
  const [compSub, setCompSub] = useState<Submission | null>(null);
  const [compManajemen, setCompManajemen] = useState({
    prosedur: '',
    waktuUji: '',
    waktuLaporan: '',
    barangUji: '',
    lainnya: '',
  });
  const [compTeknik, setCompTeknik] = useState({
    metode: '',
    peralatan: '',
    personel: '',
    hasil: '',
    lainnya: '',
  });
  const [compTambahan, setCompTambahan] = useState('');
  const [compSignature, setCompSignature] = useState('');
  const [compFile, setCompFile] = useState<File | null>(null);
  const [submittedWaModal, setSubmittedWaModal] = useState<{
    waUrl: string;
    noLp: string;
    jenisContoh: string;
  } | null>(null);

  // Profile Form State
  const [profNama, setProfNama] = useState(user.namaLengkap);
  const [profInstansi, setProfInstansi] = useState(user.instansi);
  const [profPekerjaan, setProfPekerjaan] = useState(user.pekerjaan);
  const [profEmail, setProfEmail] = useState(user.email);
  const [profHp, setProfHp] = useState(user.noHp);
  const [profAlamat, setProfAlamat] = useState(user.alamat);
  const [profNewPwd, setProfNewPwd] = useState('');

  const mySubmissions = useMemo(
    () =>
      submissions
        .filter((s) => s.pelangganId === user.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [submissions, user.id]
  );

  const myComplaints = useMemo(
    () =>
      complaints
        .filter((c) => c.pelangganId === user.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [complaints, user.id]
  );

  const filteredSubs = useMemo(() => {
    return mySubmissions.filter((s) => {
      if (statusFilter === 'billing_aktif' && s.billingStatus !== 'Menunggu Pembayaran' && s.billingStatus !== 'Bukti Ditolak') {
        return false;
      }
      if (statusFilter === 'proses' && (s.statusPengujian === 'Selesai' || s.statusPengujian === 'Pengajuan Ditolak' || s.statusPengujian === 'Dibatalkan Pelanggan')) {
        return false;
      }
      if (statusFilter === 'selesai' && s.statusPengujian !== 'Selesai') {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${s.kodeOrder} ${s.noLp || ''} ${s.jenisContoh} ${s.deskripsiContoh} ${s.parameterLabels.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mySubmissions, statusFilter, search]);

  const stats = useMemo(() => {
    const total = mySubmissions.length;
    const proses = mySubmissions.filter(
      (s) =>
        !['Selesai', 'Pengajuan Ditolak', 'Dibatalkan Pelanggan'].includes(s.statusPengujian)
    ).length;
    const menungguBayar = mySubmissions.filter(
      (s) => s.billingStatus === 'Menunggu Pembayaran' || s.billingStatus === 'Bukti Ditolak'
    ).length;
    const selesai = mySubmissions.filter((s) => s.statusPengujian === 'Selesai').length;
    return { total, proses, menungguBayar, selesai };
  }, [mySubmissions]);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    onNotify(`${label} (${text}) berhasil disalin!`, 'info');
  };

  const formatCountdown = (expiresIso?: string) => {
    if (!expiresIso) return '-';
    const diffMs = new Date(expiresIso).getTime() - Date.now();
    if (diffMs <= 0) return 'Kedaluwarsa';
    const days = Math.floor(diffMs / 86400000);
    const hours = Math.floor((diffMs % 86400000) / 3600000);
    return `${days} hari ${hours} jam tersisa`;
  };

  const handleCancelSubmission = (sub: Submission) => {
    if (!window.confirm(`Batalkan pengajuan ${sub.kodeOrder} (${sub.deskripsiContoh})?`)) return;
    const next: Submission = {
      ...sub,
      statusPengujian: 'Dibatalkan Pelanggan',
      updatedAt: new Date().toISOString(),
      history: [
        ...sub.history,
        makeHistory(user.namaLengkap, 'pelanggan', 'pengujian', 'Pengajuan Dibatalkan oleh Pelanggan'),
      ],
    };
    onUpdateSubmission(next);
    onNotify('Pengajuan berhasil dibatalkan.', 'info');
  };

  const handlePaymentUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paySub || !payFile) return;
    setPayUploading(true);
    try {
      const meta = await saveUploadedFile(payFile, user.namaLengkap);
      const proof: PaymentProofRecord = {
        paidAt: new Date().toISOString(),
        metodeBayar: payMethod,
        namaPengirim: paySender.trim() || user.namaLengkap,
        ntpn: payNtpn.trim() || undefined,
        nominalDibayar: paySub.activeBilling?.nominalTagihan ?? paySub.totalBiaya,
        catatanPelanggan: payNote.trim() || undefined,
        fileBukti: meta,
      };
      const updated: Submission = {
        ...paySub,
        billingStatus: 'Menunggu Verifikasi',
        paymentProof: proof,
        updatedAt: new Date().toISOString(),
        history: [
          ...paySub.history,
          makeHistory(
            user.namaLengkap,
            'pelanggan',
            'billing',
            'Bukti Pembayaran Diunggah Pelanggan',
            `${payMethod}${payNtpn ? ` (NTPN/Ref: ${payNtpn})` : ''} — Menunggu verifikasi Bendahara.`
          ),
        ],
      };
      onUpdateSubmission(updated);
      setPaySub(null);
      setPayFile(null);
      setPayNtpn('');
      setPayNote('');
      onNotify('Bukti pembayaran berhasil dikirim dan sedang diverifikasi Bendahara!', 'success');
    } catch {
      onNotify('Gagal mengunggah bukti pembayaran.', 'error');
    } finally {
      setPayUploading(false);
    }
  };

  const handleRequestRebilling = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rebillSub) return;
    const updated: Submission = {
      ...rebillSub,
      billingStatus: 'Minta Billing Ulang',
      alasanMintaBillingUlang: rebillReason.trim(),
      updatedAt: new Date().toISOString(),
      history: [
        ...rebillSub.history,
        makeHistory(
          user.namaLengkap,
          'pelanggan',
          'billing',
          'Pelanggan Mengajukan Penerbitan Billing Baru',
          rebillReason.trim()
        ),
      ],
    };
    onUpdateSubmission(updated);
    setRebillSub(null);
    onNotify('Permintaan penerbitan Billing Baru telah dikirim ke Bendahara!', 'success');
  };

  const handleSurveySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!surveySub) return;
    const vals = Object.values(ikmScores);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const ikmIndex = avg * 25;
    const record: SurveyIKMRecord = {
      submittedAt: new Date().toISOString(),
      scores: ikmScores,
      averageScore: avg,
      ikmIndex,
      kritikSaran: ikmSaran.trim() || undefined,
    };
    const updated: Submission = {
      ...surveySub,
      surveyIkm: record,
      updatedAt: new Date().toISOString(),
      history: [
        ...surveySub.history,
        makeHistory(
          user.namaLengkap,
          'pelanggan',
          'dokumen',
          `Survei Kepuasan Masyarakat (IKM: ${ikmIndex.toFixed(1)}) Disimpan`,
          'Akses unduh Laporan Hasil Uji (LHU PDF) resmi telah dibuka.'
        ),
      ],
    };
    onUpdateSubmission(updated);
    const lhuFile = surveySub.fileLhu;
    setSurveySub(null);
    setIkmSaran('');
    onNotify('Terima kasih! Survei IKM tersimpan dan LHU PDF resmi kini terbuka.', 'success');
    if (lhuFile) {
      onPreviewFile(lhuFile, `Laporan Hasil Uji Resmi — ${surveySub.noLp || surveySub.kodeOrder}`);
    }
  };

  const handleComplaintSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!compSub) return;
    if (!compSignature) {
      onNotify('Mohon bubuhkan tanda tangan digital pada Form Pengaduan F 7.9 terlebih dahulu.', 'error');
      return;
    }

    let fileMeta: StoredFileMeta | undefined;
    if (compFile) {
      fileMeta = await saveUploadedFile(compFile, user.namaLengkap);
    }

    const newComp: ComplaintF79 = {
      id: `CMP_${Date.now()}`,
      submissionId: compSub.id,
      pelangganId: user.id,
      noLp: compSub.noLp || '-',
      kodeOrder: compSub.kodeOrder,
      namaPemohon: compSub.namaPemohon,
      namaInstansi: compSub.namaInstansi,
      jenisContoh: `${compSub.jenisContoh} (${compSub.deskripsiContoh})`,
      manajemen: compManajemen,
      teknik: compTeknik,
      keteranganTambahan: compTambahan.trim(),
      tandaTanganPemohon: compSignature,
      filePendukung: fileMeta,
      statusPenanganan: 'Baru',
      createdAt: new Date().toISOString(),
    };

    const updatedSub: Submission = {
      ...compSub,
      updatedAt: new Date().toISOString(),
      history: [
        ...compSub.history,
        makeHistory(
          user.namaLengkap,
          'pelanggan',
          'komplain',
          'Form Pengaduan Pelanggan (F 7.9) Dikirim',
          compTambahan.trim() || 'Menunggu tanggapan Manajer Teknis / Admin Lab.'
        ),
      ],
    };

    onCreateComplaint(newComp, updatedSub);

    const pesanWa =
      `Halo Admin BRMP Unggas,\n\n` +
      `Saya *${user.namaLengkap}* (${user.instansi}) telah mengirimkan *Form Pengaduan (F 7.9)* di sistem KRYPTON.\n` +
      `No. LP: *${newComp.noLp}*\n` +
      `Contoh Uji: *${newComp.jenisContoh}*\n\n` +
      `Mohon konfirmasi terkait tindak lanjut penanganannya. Terima kasih.`;
    const waUrl = `https://wa.me/6285888245075?text=${encodeURIComponent(pesanWa)}`;

    setSubmittedWaModal({
      waUrl,
      noLp: newComp.noLp,
      jenisContoh: newComp.jenisContoh,
    });
    setCompSub(null);
    setCompSignature('');
    setCompFile(null);
    setCompTambahan('');
    onNotify('Pengaduan F 7.9 berhasil tercatat dan dikirim ke Admin Laboratorium!', 'success');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUserProfile({
      ...user,
      namaLengkap: profNama.trim(),
      instansi: profInstansi.trim(),
      pekerjaan: profPekerjaan.trim(),
      email: profEmail.trim(),
      noHp: profHp.trim(),
      alamat: profAlamat.trim(),
      password: profNewPwd.trim() ? profNewPwd.trim() : user.password,
    });
    setProfNewPwd('');
    onNotify('Profil akun pelanggan berhasil diperbarui!', 'success');
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-teal-800 text-white shadow-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="./assets/img/logo.png"
              alt="Logo BRMP"
              className="h-10 w-10 rounded-xl bg-white p-1 object-contain"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base tracking-wide">KRYPTON</span>
                <span className="rounded-full bg-emerald-400/20 border border-emerald-300/40 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200">
                  Portal Pelanggan
                </span>
              </div>
              <p className="text-[11px] text-teal-100 hidden sm:block">
                Laboratorium Pelayanan Kimia BRMP Unggas
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBackLanding}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20 cursor-pointer"
            >
              <Home className="h-3.5 w-3.5" /> Beranda
            </button>
            {onSwitchToAdminDemo && (
              <button
                type="button"
                onClick={onSwitchToAdminDemo}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-900 hover:bg-amber-300 shadow-xs cursor-pointer"
                title="Beralih ke Portal Admin & Bendahara untuk mencoba Upload Billing & Verifikasi"
              >
                <ShieldCheck className="h-3.5 w-3.5" /> Mode Admin / Bendahara
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/85 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-600 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Keluar
            </button>
          </div>
        </div>

        {/* Navigation Sub-tabs */}
        <div className="bg-teal-900/80 border-t border-teal-700/70">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 flex overflow-x-auto gap-1 py-1.5 text-xs font-semibold">
            {[
              ['pengajuan', 'Riwayat & Billing Pengujian', FlaskConical],
              ['komplain', `Pengaduan F 7.9 (${myComplaints.length})`, MessageSquareWarning],
              ['panduan', 'Panduan Pembayaran PNBP', CreditCard],
              ['profil', 'Profil & Akun Saya', UserCog],
            ].map(([id, label, IconComp]) => {
              const Icon = IconComp as React.ElementType;
              const active = activeTab === id;
              return (
                <button
                  key={id as string}
                  type="button"
                  onClick={() => setActiveTab(id as typeof activeTab)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 whitespace-nowrap transition cursor-pointer ${
                    active ? 'bg-white text-teal-900 font-bold shadow-2xs' : 'text-teal-100 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label as string}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl w-full px-4 sm:px-6 py-6 flex-1 space-y-6">
        {/* Welcome Banner */}
        <div className="rounded-2xl bg-white p-5 shadow-xs border border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Halo, {user.namaLengkap} 👋
            </h1>
            <p className="text-xs text-slate-500">
              {user.instansi} • {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCloneSource(null);
              setShowNewModal(true);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-teal-700 px-5 py-2.5 text-xs font-extrabold text-white shadow-md hover:bg-teal-800 transition cursor-pointer"
          >
            <FilePlus2 className="h-4 w-4" />
            Ajukan Pengujian Baru
          </button>
        </div>

        {activeTab === 'pengajuan' && (
          <>
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {[
                ['Total Pengajuan', stats.total, 'text-teal-700 bg-teal-50 border-teal-200', FileText],
                ['Sedang Diproses Lab', stats.proses, 'text-indigo-700 bg-indigo-50 border-indigo-200', FlaskConical],
                ['Tagihan Perlu Dibayar', stats.menungguBayar, 'text-amber-700 bg-amber-50 border-amber-200', CreditCard],
                ['Selesai (LHU Terbit)', stats.selesai, 'text-emerald-700 bg-emerald-50 border-emerald-200', CheckCircle2],
              ].map(([label, val, cls, IconComp]) => {
                const Icon = IconComp as React.ElementType;
                return (
                  <div
                    key={label as string}
                    className="rounded-2xl bg-white p-4 shadow-xs border border-slate-200 flex items-center gap-3.5"
                  >
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${cls}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-2xl font-extrabold text-slate-900">{val as number}</div>
                      <div className="text-xs font-medium text-slate-500">{label as string}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Workflow Info Alert */}
            <div className="rounded-2xl border border-teal-200 bg-teal-50/75 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-teal-950">
              <div className="flex items-start gap-3 max-w-4xl">
                <HelpCircle className="h-5 w-5 text-teal-700 shrink-0 mt-0.5" />
                <div>
                  <strong>Alur Billing PNBP & Pengunduhan LHU Resmi:</strong> Lakukan pembayaran melalui M-Banking / ATM menu <strong>Penerimaan Negara (SIMPONI)</strong> hanya setelah Bendahara menerbitkan Kode Billing (masa berlaku 7 hari). Setelah status uji <strong>Selesai</strong> dan pembayaran <strong>Lunas</strong>, isi <strong>Survei Kepuasan (IKM)</strong> untuk langsung mengunduh berkas PDF LHU resmi.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('panduan')}
                className="rounded-full bg-white border border-teal-300 px-3.5 py-1.5 font-bold text-teal-800 hover:bg-teal-100 shrink-0 cursor-pointer"
              >
                <BookOpen className="inline h-3.5 w-3.5 mr-1" /> Panduan Bayar
              </button>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {[
                  ['semua', 'Semua Pengajuan'],
                  ['billing_aktif', `Perlu Dibayar (${stats.menungguBayar})`],
                  ['proses', 'Dalam Proses Lab'],
                  ['selesai', 'Selesai / LHU'],
                ].map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setStatusFilter(k)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                      statusFilter === k
                        ? 'bg-teal-800 text-white shadow-2xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari No. LP, sampel, parameter..."
                  className="w-full rounded-full border border-slate-300 bg-white py-2 pl-9 pr-4 text-xs focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Submission Cards List */}
            {filteredSubs.length === 0 ? (
              <div className="rounded-3xl bg-white p-12 text-center border border-slate-200">
                <FlaskConical className="mx-auto h-12 w-12 text-slate-300 mb-3" />
                <h3 className="font-bold text-slate-800 text-sm mb-1">Belum ada data pengajuan</h3>
                <p className="text-xs text-slate-500 mb-4">
                  Klik tombol "Ajukan Pengujian Baru" untuk mendaftarkan sampel Anda.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredSubs.map((sub) => {
                  const testBadge = getTestingBadgeMeta(sub.statusPengujian);
                  const billBadge = getBillingBadgeMeta(sub.billingStatus);
                  const bill = sub.activeBilling;
                  const isExpanded = expandedId === sub.id;
                  const stageIdx = TESTING_STAGES_ORDER.indexOf(sub.statusPengujian);

                  // Check 7-calendar-day complaint window from LHU publication
                  const daysSinceLhu = sub.tglTerbitLhu
                    ? (Date.now() - new Date(sub.tglTerbitLhu).getTime()) / 86400000
                    : 0;
                  const canComplain = sub.statusPengujian === 'Selesai' && daysSinceLhu <= 7.5;

                  return (
                    <div
                      key={sub.id}
                      className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden hover:border-teal-300 transition"
                    >
                      <div className="p-5">
                        {/* Top Header Row */}
                        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span className="rounded-lg bg-teal-800 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                                {sub.noLp || 'Menunggu Penerbitan LP'}
                              </span>
                              <span className="text-xs font-semibold text-slate-500">
                                {sub.kodeOrder} • {new Date(sub.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </span>
                              {sub.nomorSampel && (
                                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                                  Kode: {sub.nomorSampel}
                                </span>
                              )}
                            </div>
                            <h3 className="text-base font-extrabold text-slate-900">
                              {sub.jenisContoh} — {sub.deskripsiContoh}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {sub.jumlahSampel} Sampel ({sub.beratVolume}, {sub.kondisiContoh}) •{' '}
                              {sub.selectedParamCodes.length} Parameter Uji
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`rounded-full border px-3 py-1 text-xs font-bold ${testBadge.colorClass}`}>
                              {testBadge.label}
                            </span>
                            <span className={`rounded-full border px-3 py-1 text-xs font-bold ${billBadge.colorClass}`}>
                              {billBadge.label}
                            </span>
                          </div>
                        </div>

                        {/* Parameter Chips */}
                        <div className="flex flex-wrap gap-1.5 mb-4">
                          {sub.parameterLabels.map((lbl) => (
                            <span
                              key={lbl}
                              className="rounded-lg bg-teal-50 border border-teal-200/80 px-2.5 py-1 text-[11px] font-semibold text-teal-800"
                            >
                              {lbl}
                            </span>
                          ))}
                        </div>

                        {/* Admin / Rejection Message Box */}
                        {(sub.catatanAdmin || sub.alasanPenolakan) && (
                          <div
                            className={`mb-4 rounded-xl border-l-4 p-3 text-xs ${
                              sub.statusPengujian === 'Pengajuan Ditolak'
                                ? 'border-l-rose-600 bg-rose-50 text-rose-900'
                                : 'border-l-amber-500 bg-amber-50/80 text-amber-950'
                            }`}
                          >
                            <strong>Catatan Laboratorium:</strong> "{sub.alasanPenolakan || sub.catatanAdmin}"
                          </div>
                        )}

                        {/* Dedicated Dual Box: Left = Billing & Pembayaran PNBP | Right = Dokumen & LHU */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 rounded-2xl bg-slate-50 p-4 border border-slate-200/80">
                          {/* Billing & Payment Track */}
                          <div className="lg:col-span-7 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                                Tagihan Billing PNBP (SIMPONI)
                              </span>
                              <span className="text-base font-extrabold text-teal-800">
                                {formatRupiah(bill?.nominalTagihan ?? sub.totalBiaya)}
                              </span>
                            </div>

                            {sub.billingStatus === 'Menunggu Billing' && (
                              <p className="text-xs text-slate-600">
                                <Clock className="inline h-3.5 w-3.5 mr-1 text-slate-400" />
                                Menunggu Admin / Bendahara mengunggah dokumen & Kode Billing SIMPONI resmi. Masa tenggat 7 hari baru dihitung setelah Billing terbit.
                              </p>
                            )}

                            {bill && (
                              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 border border-slate-200 text-xs">
                                <div>
                                  <span className="text-slate-500 block text-[11px]">Kode Billing SIMPONI (Terbitan #{bill.version}):</span>
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono text-sm font-extrabold text-slate-900 tracking-wider">
                                      {bill.kodeBilling}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleCopy(bill.kodeBilling, 'Kode Billing')}
                                      className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-700 hover:bg-teal-100 cursor-pointer"
                                    >
                                      <Copy className="h-3 w-3" /> Salin
                                    </button>
                                  </div>
                                </div>

                                {sub.billingStatus !== 'Lunas' && (
                                  <div className="text-right">
                                    <span className="text-[11px] text-slate-500 block">Masa Berlaku (7 Hari):</span>
                                    <span
                                      className={`font-bold ${
                                        sub.billingStatus === 'Kedaluwarsa' ? 'text-rose-600' : 'text-amber-700'
                                      }`}
                                    >
                                      {formatCountdown(bill.expiresAt)}
                                    </span>
                                  </div>
                                )}
                              </div>
                            )}

                            {sub.billingStatus === 'Bukti Ditolak' && sub.paymentProof?.alasanPenolakanBukti && (
                              <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-800">
                                <strong>Bukti Pembayaran Ditolak:</strong> {sub.paymentProof.alasanPenolakanBukti}
                              </div>
                            )}

                            {/* Billing Action Buttons */}
                            <div className="flex flex-wrap gap-2 pt-1">
                              {bill?.fileBilling && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onPreviewFile(bill.fileBilling!, `Dokumen Billing Resmi — ${bill.kodeBilling}`)
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 shadow-2xs cursor-pointer"
                                >
                                  <Download className="h-3.5 w-3.5" /> Lihat / Unduh Billing
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => onOpenOfficialDoc({ type: 'invoice', submission: sub })}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                <Printer className="h-3.5 w-3.5 text-teal-700" />
                                {sub.billingStatus === 'Lunas' ? 'Cetak Kwitansi Lunas' : 'Cetak Invoice'}
                              </button>

                              {(sub.billingStatus === 'Menunggu Pembayaran' ||
                                sub.billingStatus === 'Bukti Ditolak') && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPaySub(sub);
                                    setPaySender(sub.namaPemohon);
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400 shadow-xs cursor-pointer"
                                >
                                  <Upload className="h-3.5 w-3.5" />
                                  {sub.billingStatus === 'Bukti Ditolak'
                                    ? 'Upload Ulang Bukti Bayar'
                                    : 'Upload Bukti Pembayaran'}
                                </button>
                              )}

                              {sub.billingStatus === 'Menunggu Verifikasi' && sub.paymentProof && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onPreviewFile(sub.paymentProof!.fileBukti, 'Bukti Pembayaran Anda')
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-900 hover:bg-sky-100 cursor-pointer"
                                  >
                                    <Eye className="h-3.5 w-3.5" /> Lihat Bukti Bayar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPaySub(sub)}
                                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                                  >
                                    Ganti Berkas
                                  </button>
                                </>
                              )}

                              {sub.billingStatus === 'Kedaluwarsa' &&
                                sub.statusPengujian !== 'Dibatalkan Pelanggan' && (
                                  <button
                                    type="button"
                                    onClick={() => setRebillSub(sub)}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                                  >
                                    <RefreshCw className="h-3.5 w-3.5" /> Ajukan Billing Baru
                                  </button>
                                )}
                            </div>
                          </div>

                          {/* Right Column: Documents, LHU, Survey & Complaint */}
                          <div className="lg:col-span-5 lg:border-l lg:border-slate-200 lg:pl-4 flex flex-col justify-between space-y-3">
                            <div>
                              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 block mb-2">
                                Dokumen Resmi & Hasil Uji (LHU)
                              </span>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => onOpenOfficialDoc({ type: 'kontrak_f71', submission: sub })}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                                >
                                  <FileSignature className="h-3.5 w-3.5 text-teal-700" /> Kontrak F 7.1
                                </button>
                                {sub.suratPermohonan && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onPreviewFile(sub.suratPermohonan!, 'Surat Permohonan Pengujian')
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                                  >
                                    <FileText className="h-3.5 w-3.5 text-slate-600" /> Surat Permohonan
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* LHU & Survey Gate */}
                            <div className="space-y-2">
                              {sub.statusPengujian === 'Selesai' && (
                                <>
                                  {sub.billingStatus !== 'Lunas' ? (
                                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs font-semibold text-amber-900">
                                      🔒 Selesaikan pelunasan Billing PNBP terlebih dahulu untuk membuka akses LHU PDF.
                                    </div>
                                  ) : !sub.surveyIkm ? (
                                    <button
                                      type="button"
                                      onClick={() => setSurveySub(sub)}
                                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-xs hover:bg-amber-400 cursor-pointer"
                                    >
                                      <Star className="h-4 w-4" /> Isi Survei Kepuasan (IKM) & Buka LHU
                                    </button>
                                  ) : sub.fileLhu ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onPreviewFile(
                                          sub.fileLhu!,
                                          `Laporan Hasil Uji (LHU) — ${sub.noLp || sub.kodeOrder}`
                                        )
                                      }
                                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700 cursor-pointer"
                                    >
                                      <FileCheck2 className="h-4 w-4" /> Lihat & Unduh LHU Resmi (PDF)
                                    </button>
                                  ) : (
                                    <span className="block text-xs text-slate-500 italic">
                                      Berkas PDF LHU sedang diunggah Admin.
                                    </span>
                                  )}

                                  {sub.billingStatus === 'Lunas' && canComplain && (
                                    <button
                                      type="button"
                                      onClick={() => setCompSub(sub)}
                                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                                    >
                                      <AlertTriangle className="h-3.5 w-3.5" /> Pengaduan Hasil Uji (F 7.9 • Maks 7 Hari)
                                    </button>
                                  )}
                                </>
                              )}

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => setExpandedId(isExpanded ? null : sub.id)}
                                  className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:underline cursor-pointer"
                                >
                                  <History className="h-3.5 w-3.5" />
                                  {isExpanded ? 'Tutup Timeline & Histori' : `Detail Timeline & Histori (${sub.history.length})`}
                                </button>

                                {sub.statusPengujian === 'Pengajuan Ditinjau' && !sub.noLp && (
                                  <button
                                    type="button"
                                    onClick={() => handleCancelSubmission(sub)}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                                  >
                                    <XCircle className="h-3.5 w-3.5" /> Batalkan
                                  </button>
                                )}

                                {(sub.statusPengujian === 'Pengajuan Ditolak' ||
                                  sub.statusPengujian === 'Dibatalkan Pelanggan' ||
                                  sub.statusPengujian === 'Selesai') && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCloneSource(sub);
                                      setShowNewModal(true);
                                    }}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-teal-800 cursor-pointer"
                                  >
                                    <RefreshCw className="h-3 w-3" /> Ajukan Serupa
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Expandable Visual Stepper & Full Audit Log */}
                      {isExpanded && (
                        <div className="border-t border-slate-200 bg-slate-50/90 px-5 py-4 space-y-4">
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                              <span className="text-xs font-extrabold text-slate-800">
                                Tahapan Pengujian Laboratorium (SLA 14 Hari Kerja)
                              </span>
                              {sub.estimasiSelesaiSla && (
                                <span className="text-xs font-semibold text-teal-800">
                                  Target Selesai SLA:{' '}
                                  {new Date(sub.estimasiSelesaiSla).toLocaleDateString('id-ID', {
                                    day: 'numeric',
                                    month: 'long',
                                    year: 'numeric',
                                  })}
                                </span>
                              )}
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                              {TESTING_STAGES_ORDER.map((st, idx) => {
                                const done = stageIdx >= idx;
                                const current = stageIdx === idx;
                                return (
                                  <div
                                    key={st}
                                    className={`rounded-xl border p-2.5 text-xs ${
                                      current
                                        ? 'border-teal-600 bg-teal-50 font-bold text-teal-950 ring-2 ring-teal-500/20'
                                        : done
                                        ? 'border-emerald-300 bg-emerald-50/60 text-emerald-900 font-semibold'
                                        : 'border-slate-200 bg-white text-slate-400'
                                    }`}
                                  >
                                    <div className="text-[10px] uppercase">Tahap {idx + 1}</div>
                                    <div className="truncate">{st}</div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <h5 className="text-xs font-extrabold text-slate-800 mb-2">
                              Log Audit Perubahan Status & Billing
                            </h5>
                            <div className="space-y-2 border-l-2 border-teal-600 pl-3.5">
                              {[...sub.history].reverse().map((h) => (
                                <div key={h.id} className="rounded-xl bg-white p-2.5 border border-slate-200 text-xs">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-bold text-slate-800">{h.title}</span>
                                    <span className="text-[11px] text-slate-400">
                                      {new Date(h.timestamp).toLocaleString('id-ID')} WIB
                                    </span>
                                  </div>
                                  {h.note && <p className="text-slate-600 mt-0.5">{h.note}</p>}
                                  <span className="text-[10px] text-teal-700 font-semibold">Oleh: {h.actor}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {activeTab === 'komplain' && (
          <div className="rounded-2xl bg-white p-6 shadow-xs border border-slate-200 space-y-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Riwayat Pengaduan & Tindak Lanjut Hasil Uji (Form F 7.9)
              </h2>
              <p className="text-xs text-slate-500">
                Pantau status penanganan dan balasan resmi Manajer Teknis atas pengaduan yang Anda ajukan.
              </p>
            </div>

            {myComplaints.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                Belum ada pengaduan F 7.9 yang diajukan. Pengaduan dapat diajukan dari kartu pengujian berstatus <strong>Selesai</strong> dalam batas 7 hari kalender.
              </div>
            ) : (
              <div className="space-y-3">
                {myComplaints.map((c) => (
                  <div key={c.id} className="rounded-2xl border border-slate-200 p-4 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono font-bold text-white mr-2">
                          {c.noLp}
                        </span>
                        <strong className="text-slate-900">{c.jenisContoh}</strong>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 font-bold ${
                          c.statusPenanganan === 'Selesai'
                            ? 'bg-emerald-100 text-emerald-800'
                            : c.statusPenanganan === 'Ditindaklanjuti'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        Status: {c.statusPenanganan}
                      </span>
                    </div>
                    <p className="text-slate-600">
                      Tanggal Pengaduan: {new Date(c.createdAt).toLocaleString('id-ID')} WIB
                    </p>
                    {c.tanggapanAdmin ? (
                      <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-teal-950">
                        <strong>Tanggapan Resmi Laboratorium:</strong>
                        <p className="mt-1">{c.tanggapanAdmin}</p>
                      </div>
                    ) : (
                      <p className="italic text-slate-500">Menunggu verifikasi & tanggapan Manajer Teknis.</p>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenOfficialDoc({ type: 'komplain_f79', complaint: c })}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5 text-teal-700" /> Cetak Dokumen F 7.9
                      </button>
                      {c.filePendukung && (
                        <button
                          type="button"
                          onClick={() => onPreviewFile(c.filePendukung!, 'Lampiran Pengaduan Pelanggan')}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" /> Lampiran Saya
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'panduan' && (
          <div className="rounded-2xl bg-white p-6 shadow-xs border border-slate-200 space-y-6">
            <div>
              <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-800">
                Panduan Resmi Pembayaran PNBP SIMPONI
              </span>
              <h2 className="text-xl font-extrabold text-slate-900 mt-2">
                Cara Membayar Kode Billing Pengujian Laboratorium
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Seluruh biaya pengujian disetorkan langsung ke Kas Negara (PNBP) menggunakan <strong>15 Digit Kode Billing SIMPONI</strong> yang diterbitkan Bendahara.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {[
                [
                  'BNI Mobile Banking',
                  [
                    'Login aplikasi BNI Mobile Banking.',
                    'Pilih menu Pembayaran -> Penerimaan Negara.',
                    'Masukkan 15 digit Kode Billing SIMPONI dari KRYPTON.',
                    'Periksa kecocokan nama & nominal tagihan, masukkan MPIN, lalu simpan Bukti Penerimaan Negara (BPN).',
                  ],
                ],
                [
                  'Livin’ by Mandiri / BRImo',
                  [
                    'Buka menu Bayar -> Pajak / Penerimaan Negara (MPN G3).',
                    'Tempelkan 15 digit Kode Billing yang disalin dari dashboard KRYPTON.',
                    'Konfirmasi rincian tagihan Kementerian Pertanian (BRMP Unggas).',
                    'Selesaikan pembayaran, unduh struk PDF/JPG, lalu unggah pada tombol Upload Bukti Pembayaran.',
                  ],
                ],
                [
                  'Mesin ATM Bank Persepsi',
                  [
                    'Masukkan kartu ATM & PIN.',
                    'Pilih Transaksi Lainnya -> Pembayaran -> Pajak / Penerimaan Negara (MPN).',
                    'Ketik 15 digit Kode Billing resmi laboratorium.',
                    'Simpan foto struk ATM yang mencantumkan NTPN dan unggah ke KRYPTON.',
                  ],
                ],
              ].map(([bank, steps]) => (
                <div key={bank as string} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                  <h3 className="font-extrabold text-teal-800 text-sm flex items-center gap-2">
                    <CreditCard className="h-4 w-4" /> {bank as string}
                  </h3>
                  <ol className="list-decimal pl-4 space-y-1.5 text-slate-600 leading-relaxed">
                    {(steps as string[]).map((st) => (
                      <li key={st}>{st}</li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'profil' && (
          <div className="rounded-2xl bg-white p-6 shadow-xs border border-slate-200 max-w-3xl">
            <h2 className="text-base font-extrabold text-slate-900 mb-1">Pengaturan Profil Pelanggan</h2>
            <p className="text-xs text-slate-500 mb-5">
              Data ini digunakan untuk pengisian otomatis Surat Permohonan dan Dokumen Kontrak F 7.1.
            </p>
            <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 mb-1 block">Nama Lengkap & Gelar</label>
                <input
                  type="text"
                  required
                  value={profNama}
                  onChange={(e) => setProfNama(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 mb-1 block">Instansi / Perusahaan</label>
                <input
                  type="text"
                  required
                  value={profInstansi}
                  onChange={(e) => setProfInstansi(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 mb-1 block">Pekerjaan / Jabatan</label>
                <input
                  type="text"
                  required
                  value={profPekerjaan}
                  onChange={(e) => setProfPekerjaan(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 mb-1 block">Email</label>
                <input
                  type="email"
                  required
                  value={profEmail}
                  onChange={(e) => setProfEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 mb-1 block">No. HP / WhatsApp</label>
                <input
                  type="tel"
                  required
                  value={profHp}
                  onChange={(e) => setProfHp(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 mb-1 block">Alamat Lengkap</label>
                <input
                  type="text"
                  required
                  value={profAlamat}
                  onChange={(e) => setProfAlamat(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 mb-1 block">
                  Ganti Password Baru (Kosongkan jika tidak ingin mengubah)
                </label>
                <input
                  type="password"
                  value={profNewPwd}
                  onChange={(e) => setProfNewPwd(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
                />
              </div>
              <div className="sm:col-span-2 pt-2">
                <button
                  type="submit"
                  className="rounded-xl bg-teal-700 px-6 py-2.5 font-bold text-white hover:bg-teal-800 cursor-pointer"
                >
                  Simpan Perubahan Profil
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      {/* 1. New Submission Wizard Modal */}
      {showNewModal && (
        <NewSubmissionModal
          user={user}
          existingCount={submissions.length}
          initialParamCodes={pendingInitParams?.codes}
          initialSampleCount={pendingInitParams?.qty}
          cloneSource={cloneSource}
          onClose={() => {
            setShowNewModal(false);
            setCloneSource(null);
            onClearPendingInitParams();
          }}
          onSubmitNew={(newSub) => {
            onCreateSubmission(newSub);
            setShowNewModal(false);
            setCloneSource(null);
            onClearPendingInitParams();
            onNotify(`Pengajuan ${newSub.kodeOrder} berhasil dikirim!`, 'success');
          }}
        />
      )}

      {/* 2. Upload Payment Proof Modal */}
      {paySub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Upload className="h-5 w-5 text-teal-700" />
                Upload Bukti Pembayaran Billing
              </h3>
              <button type="button" onClick={() => setPaySub(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl bg-teal-50 border border-teal-200 p-3.5 mb-4 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-slate-500">Kode Billing SIMPONI:</div>
                <div className="font-mono text-sm font-extrabold text-teal-900">
                  {paySub.activeBilling?.kodeBilling || '-'}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-500">Nominal Tagihan:</div>
                <div className="text-base font-extrabold text-teal-800">
                  {formatRupiah(paySub.activeBilling?.nominalTagihan ?? paySub.totalBiaya)}
                </div>
              </div>
            </div>

            <form onSubmit={handlePaymentUploadSubmit} className="space-y-3.5">
              <div>
                <label className="font-semibold text-slate-700 mb-1 block">Kanal / Metode Pembayaran *</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 bg-white"
                >
                  <option>BNI Mobile Banking - Penerimaan Negara (MPN)</option>
                  <option>Livin by Mandiri - Penerimaan Negara</option>
                  <option>BRImo BRI - Penerimaan Negara</option>
                  <option>BSI / BCA / Bank Persepsi Lainnya</option>
                  <option>Mesin ATM / Teller Bank</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 mb-1 block">Nama Pengirim / Wajib Bayar *</label>
                  <input
                    type="text"
                    required
                    value={paySender}
                    onChange={(e) => setPaySender(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 mb-1 block">Kode NTPN / No. Referensi (Opsional)</label>
                  <input
                    type="text"
                    value={payNtpn}
                    onChange={(e) => setPayNtpn(e.target.value.toUpperCase())}
                    placeholder="16 karakter NTPN di struk"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-700 mb-1 block">
                  Berkas Bukti Pembayaran / Struk BPN (JPG, PNG, PDF maks. 5 MB) *
                </label>
                <input
                  type="file"
                  required
                  accept="image/*,application/pdf"
                  onChange={(e) => setPayFile(e.target.files?.[0] || null)}
                  className="w-full rounded-xl border border-slate-300 p-2 bg-slate-50"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 mb-1 block">Catatan Tambahan (Opsional)</label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="Contoh: Pembayaran lunas sesuai kode billing"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPaySub(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 font-bold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!payFile || payUploading}
                  className="rounded-xl bg-teal-700 px-5 py-2 font-extrabold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                >
                  {payUploading ? 'Mengunggah...' : 'Kirim Bukti Pembayaran'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Request Re-Billing Modal */}
      {rebillSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 text-xs">
            <h3 className="text-base font-extrabold text-slate-900 mb-2">
              Ajukan Penerbitan Billing Baru
            </h3>
            <p className="text-slate-600 mb-4">
              Kode Billing sebelumnya (<strong>{rebillSub.activeBilling?.kodeBilling}</strong>) telah melewati batas 7 hari. Bendahara akan menerbitkan dokumen Billing penyesuaian baru dengan masa aktif 7 hari ke depan.
            </p>
            <form onSubmit={handleRequestRebilling} className="space-y-3">
              <div>
                <label className="font-semibold text-slate-700 mb-1 block">Keterangan Permohonan</label>
                <textarea
                  rows={3}
                  required
                  value={rebillReason}
                  onChange={(e) => setRebillReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-3"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRebillSub(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 font-bold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-rose-600 px-5 py-2 font-bold text-white hover:bg-rose-700 cursor-pointer"
                >
                  Kirim Permintaan ke Bendahara
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Integrated IKM Survey Modal (Unlocks LHU PDF immediately!) */}
      {surveySub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-3 sm:p-5 backdrop-blur-xs">
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl border border-slate-200 text-xs">
            <div className="flex items-center justify-between bg-teal-800 px-6 py-4 text-white">
              <div>
                <h3 className="text-base font-extrabold flex items-center gap-2">
                  <Star className="h-5 w-5 text-amber-300" />
                  Survei Kepuasan Masyarakat (IKM) — Pembuka LHU PDF
                </h3>
                <p className="text-[11px] text-teal-100">
                  No. LP: {surveySub.noLp || surveySub.kodeOrder} • Setelah disimpan, berkas PDF LHU resmi langsung terbuka.
                </p>
              </div>
              <button type="button" onClick={() => setSurveySub(null)} className="p-1 text-teal-100 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSurveySubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {IKM_QUESTIONS.map((q) => (
                <div key={q.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                  <div className="font-bold text-slate-800 mb-2">
                    <span className="text-teal-700 mr-1">[{q.code}]</span> {q.label}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      [1, '1 • Tidak Baik'],
                      [2, '2 • Kurang Baik'],
                      [3, '3 • Baik'],
                      [4, '4 • Sangat Baik'],
                    ].map(([val, lbl]) => {
                      const active = ikmScores[q.id] === val;
                      return (
                        <button
                          key={val as number}
                          type="button"
                          onClick={() => setIkmScores({ ...ikmScores, [q.id]: val as number })}
                          className={`rounded-lg py-2 px-2.5 font-bold border transition cursor-pointer ${
                            active
                              ? 'bg-teal-700 text-white border-teal-700'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-teal-400'
                          }`}
                        >
                          {lbl as string}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div>
                <label className="font-bold text-slate-700 mb-1 block">Kritik & Saran Peningkatan Layanan (Opsional)</label>
                <textarea
                  rows={2}
                  value={ikmSaran}
                  onChange={(e) => setIkmSaran(e.target.value)}
                  placeholder="Tuliskan masukan Anda untuk Laboratorium Pelayanan Kimia BRMP Unggas..."
                  className="w-full rounded-xl border border-slate-300 p-3"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                <a
                  href="https://forms.gle/3unCbFkn76CGYNcp7"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-semibold text-teal-700 hover:underline"
                >
                  Opsional: Buka juga Google Form IKM Balai ↗
                </a>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSurveySub(null)}
                    className="rounded-xl border border-slate-300 px-4 py-2.5 font-bold text-slate-600 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-emerald-600 px-5 py-2.5 font-extrabold text-white shadow-sm hover:bg-emerald-700 cursor-pointer"
                  >
                    Simpan Survei & Unduh LHU Sekarang
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Official F 7.9 Complaint Modal */}
      {compSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-3 sm:p-5 backdrop-blur-xs">
          <div className="flex max-h-[93vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl border border-slate-200 text-xs">
            <div className="flex items-center justify-between bg-rose-700 px-6 py-4 text-white">
              <div>
                <h3 className="text-base font-extrabold">
                  Formulir Pengaduan / Keluhan Pelanggan (Dokumen F 7.9)
                </h3>
                <p className="text-[11px] text-rose-100">
                  No. LP: {compSub.noLp || '-'} • Contoh Uji: {compSub.jenisContoh} ({compSub.deskripsiContoh})
                </p>
              </div>
              <button type="button" onClick={() => setCompSub(null)} className="p-1 text-rose-100 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleComplaintSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="rounded-2xl border border-slate-200 p-4 space-y-2.5">
                  <h4 className="font-extrabold text-slate-900 text-sm">A. Bidang Manajemen (Isi yang dikeluhkan)</h4>
                  {[
                    ['prosedur', 'Prosedur Pengajuan Pengujian'],
                    ['waktuUji', 'Waktu Pelaksanaan Pengujian'],
                    ['waktuLaporan', 'Waktu Penyelesaian Laporan'],
                    ['barangUji', 'Penanganan Barang Uji'],
                    ['lainnya', 'Keluhan Manajemen Lainnya'],
                  ].map(([k, lbl]) => (
                    <div key={k}>
                      <label className="font-semibold text-slate-600 block mb-0.5">{lbl}</label>
                      <input
                        type="text"
                        value={compManajemen[k as keyof typeof compManajemen]}
                        onChange={(e) =>
                          setCompManajemen({ ...compManajemen, [k]: e.target.value })
                        }
                        placeholder="Kosongkan bila sesuai..."
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5"
                      />
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl border border-slate-200 p-4 space-y-2.5">
                  <h4 className="font-extrabold text-slate-900 text-sm">B. Bidang Teknik (Isi yang dikeluhkan)</h4>
                  {[
                    ['metode', 'Metode Pengujian'],
                    ['peralatan', 'Peralatan / Instrumen'],
                    ['personel', 'Personel Pelaksana'],
                    ['hasil', 'Hasil Pengujian / Ketidaksesuaian Nilai'],
                    ['lainnya', 'Keluhan Teknik Lainnya'],
                  ].map(([k, lbl]) => (
                    <div key={k}>
                      <label className="font-semibold text-slate-600 block mb-0.5">{lbl}</label>
                      <input
                        type="text"
                        value={compTeknik[k as keyof typeof compTeknik]}
                        onChange={(e) => setCompTeknik({ ...compTeknik, [k]: e.target.value })}
                        placeholder="Kosongkan bila sesuai..."
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 mb-1 block">Ringkasan / Keterangan Tambahan Pengaduan *</label>
                <textarea
                  rows={2}
                  required
                  value={compTambahan}
                  onChange={(e) => setCompTambahan(e.target.value)}
                  placeholder="Jelaskan secara ringkas parameter atau hal yang perlu dikaji/diuji ulang..."
                  className="w-full rounded-xl border border-slate-300 p-3"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 mb-1 block">
                  Lampiran Dokumen Pendukung / Data Pembanding (Opsional, PDF/JPG/PNG maks. 5 MB)
                </label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  onChange={(e) => setCompFile(e.target.files?.[0] || null)}
                  className="w-full rounded-xl border border-slate-300 p-2 bg-slate-50"
                />
              </div>

              <SignatureCanvas
                onApply={(url) => setCompSignature(url)}
                label="Tanda Tangan Digital Pemohon pada Dokumen F 7.9 *"
              />

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setCompSub(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 font-bold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-rose-600 px-6 py-2.5 font-extrabold text-white shadow-sm hover:bg-rose-700 cursor-pointer"
                >
                  Kirim Pengaduan F 7.9
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. WhatsApp Follow-Up Confirmation Modal after F 7.9 Submission */}
      {submittedWaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-2xl border border-slate-200 text-xs space-y-4">
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
            <h3 className="text-lg font-extrabold text-slate-900">Pengaduan F 7.9 Terkirim!</h3>
            <p className="text-slate-600">
              Dokumen F 7.9 untuk <strong>{submittedWaModal.noLp}</strong> ({submittedWaModal.jenisContoh}) telah masuk ke kotak masuk Admin & Manajer Teknis. Anda juga dapat langsung melanjutkan konfirmasi via WhatsApp Layanan Lab.
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <a
                href={submittedWaModal.waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full rounded-xl bg-emerald-600 py-3 font-extrabold text-white hover:bg-emerald-700"
              >
                Lanjut Chat WhatsApp Admin Sekarang ↗
              </a>
              <button
                type="button"
                onClick={() => {
                  setSubmittedWaModal(null);
                  setActiveTab('komplain');
                }}
                className="w-full rounded-xl border border-slate-200 py-2.5 font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Lihat Status Pengaduan di Portal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
