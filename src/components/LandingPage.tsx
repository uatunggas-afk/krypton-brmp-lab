import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileCheck2,
  FileText,
  FlaskConical,
  Landmark,
  LogIn,
  MapPin,
  Menu,
  Phone,
  PlayCircle,
  Search,
  ShieldCheck,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import type { ResolvedAssetUrls, SiteConfig, StoredFileMeta, Submission, UserAccount } from '../types';
import {
  PARAMETER_PRESETS,
  TEST_PARAMETERS,
  calculateParametersTotal,
  canSelectBetn,
  formatRupiah,
  toggleParameterWithDependencies,
} from '../data/tariffs';
import { TESTING_STAGES_ORDER, getBillingBadgeMeta, getTestingBadgeMeta } from '../lib/db';

interface LandingPageProps {
  submissions: Submission[];
  currentUser: UserAccount | null;
  siteConfig: SiteConfig;
  assets: ResolvedAssetUrls;
  onPreviewFile: (file: StoredFileMeta, title?: string) => void;
  onNavigateAuth: (mode: 'login' | 'register') => void;
  onOpenDashboard: () => void;
  onStartSubmissionWithParams: (codes: string[], sampleCount: number) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  submissions,
  currentUser,
  siteConfig,
  assets,
  onPreviewFile,
  onNavigateAuth,
  onOpenDashboard,
  onStartSubmissionWithParams,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [trackQuery, setTrackQuery] = useState('');
  const [trackedSub, setTrackedSub] = useState<Submission | null | 'not_found'>(null);

  // Public Tariff Simulator: starts completely UNCHECKED so the user chooses their own parameters!
  const [simCodes, setSimCodes] = useState<string[]>([]);
  const [simQty, setSimQty] = useState(1);
  const [simHint, setSimHint] = useState<string | null>(null);
  const [paramFilter, setParamFilter] = useState<'all' | 'akreditasi' | 'non'>('all');

  // Lightbox Modals
  const [zoomImage, setZoomImage] = useState<{ src: string; title: string } | null>(null);

  useEffect(() => {
    if (siteConfig.showAnnouncementPopup) {
      const seen = sessionStorage.getItem('krypton_popup_seen');
      if (!seen) {
        sessionStorage.setItem('krypton_popup_seen', '1');
        setZoomImage({
          src: assets.posterPengumuman,
          title: `Pengumuman & Informasi Pelayanan — ${siteConfig.institutionName}`,
        });
      }
    }
  }, [siteConfig.showAnnouncementPopup, assets.posterPengumuman, siteConfig.institutionName]);

  const handleTrackSearch = (qOverride?: string) => {
    const q = (qOverride ?? trackQuery).trim().toLowerCase();
    if (!q) return;
    const found = submissions.find(
      (s) =>
        s.kodeOrder.toLowerCase() === q ||
        (s.noLp && s.noLp.toLowerCase() === q) ||
        (s.noLp && s.noLp.toLowerCase().includes(q))
    );
    setTrackedSub(found || 'not_found');
  };

  const handleToggleSimParam = (code: string) => {
    const res = toggleParameterWithDependencies(simCodes, code, false);
    setSimCodes(res.nextCodes);
    setSimHint(res.message || null);
  };

  const simCalc = calculateParametersTotal(simCodes, simQty);

  const filteredParams = TEST_PARAMETERS.filter((p) => {
    if (paramFilter === 'akreditasi') return p.accredited;
    if (paramFilter === 'non') return !p.accredited;
    return true;
  });

  const publishedExtraDocs = (siteConfig.extraDocuments || []).filter((d) => d.published);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-teal-800/95 backdrop-blur-md text-white shadow-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 py-3">
          <a href="#beranda" className="flex items-center gap-3">
            <img
              src={assets.logo}
              alt="Logo"
              className="h-11 w-11 rounded-xl bg-white/95 p-1 object-contain shadow-xs"
            />
            <div>
              <span className="block text-lg font-extrabold tracking-wide leading-none">
                {siteConfig.appName}
              </span>
              <span className="block text-[11px] text-teal-100 font-medium">
                {siteConfig.labName}
              </span>
            </div>
          </a>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
            <a href="#lacak" className="hover:text-teal-200 transition">Lacak Status</a>
            <a href="#simulasi-tarif" className="hover:text-teal-200 transition">Simulasi Tarif</a>
            <a href="#dokumen-resmi" className="hover:text-teal-200 transition">Dokumen</a>
            <a href="#tentang" className="hover:text-teal-200 transition">Akreditasi & Profil</a>
            <a
              href={assets.bukuPanduanPdf}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (siteConfig.customAssets?.bukuPanduanPdf) {
                  e.preventDefault();
                  onPreviewFile(siteConfig.customAssets.bukuPanduanPdf, 'Buku Panduan Pelanggan');
                }
              }}
              className="inline-flex items-center gap-1.5 hover:text-teal-200 transition"
            >
              <BookOpen className="h-4 w-4" /> Buku Panduan
            </a>
            {siteConfig.videoPanduanUrl && (
              <a
                href={siteConfig.videoPanduanUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-teal-200 transition"
              >
                <PlayCircle className="h-4 w-4" /> Video
              </a>
            )}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            {currentUser ? (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-xs font-bold text-teal-800 shadow-sm hover:bg-teal-50 transition cursor-pointer"
              >
                Buka Dashboard ({currentUser.role === 'admin' ? 'Admin' : 'Pelanggan'})
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigateAuth('login')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/40 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 transition cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" /> Masuk
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateAuth('register')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-900 shadow-sm hover:bg-emerald-300 transition cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" /> Daftar Pelanggan
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden rounded-lg p-2 hover:bg-teal-700 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-teal-700 bg-teal-900 px-4 py-4 space-y-3 text-sm">
            <a href="#lacak" onClick={() => setMobileMenuOpen(false)} className="block py-1">Lacak Status Uji</a>
            <a href="#simulasi-tarif" onClick={() => setMobileMenuOpen(false)} className="block py-1">Simulasi Tarif PP 28/2023</a>
            <a href="#dokumen-resmi" onClick={() => setMobileMenuOpen(false)} className="block py-1">Unduh Dokumen & Template</a>
            <a href="#tentang" onClick={() => setMobileMenuOpen(false)} className="block py-1">Profil & Akreditasi</a>
            <div className="pt-2 flex gap-2">
              {currentUser ? (
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="w-full rounded-xl bg-white py-2.5 text-center text-xs font-bold text-teal-900"
                >
                  Buka Dashboard
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigateAuth('login')}
                    className="flex-1 rounded-xl border border-white/30 py-2 text-xs font-semibold"
                  >
                    Masuk
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateAuth('register')}
                    className="flex-1 rounded-xl bg-emerald-400 py-2 text-xs font-bold text-slate-900"
                  >
                    Daftar
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section id="beranda" className="relative overflow-hidden bg-slate-900 text-white">
        <div className="absolute inset-0 overflow-hidden">
          <img
            src={assets.heroBg}
            alt="Header Laboratorium"
            className="h-full w-full object-cover opacity-35 animate-hero-zoom"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-teal-950/90 via-slate-900/80 to-teal-900/75" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-200">
              <Award className="h-4 w-4 text-emerald-300" />
              Terakreditasi KAN ISO/IEC 17025:2017 • {siteConfig.accreditationNumber}
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              {siteConfig.appName}
            </h1>
            <h2 className="text-lg sm:text-xl font-semibold text-teal-100 leading-snug">
              {siteConfig.appSubtitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
              {siteConfig.heroDescription}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => (currentUser ? onOpenDashboard() : onNavigateAuth('login'))}
                className="inline-flex items-center gap-2 rounded-full bg-teal-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-teal-950/50 hover:bg-teal-500 transition cursor-pointer"
              >
                <FlaskConical className="h-4 w-4" />
                {currentUser ? 'Masuk ke Portal Pengujian' : 'Ajukan Pengujian Sekarang'}
              </button>
              <a
                href="#simulasi-tarif"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-xs hover:bg-white/20 transition"
              >
                <Calculator className="h-4 w-4" />
                Hitung Simulasi Biaya
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              {[
                ['31 Parameter', '21 Terakreditasi KAN'],
                ['14 Hari Kerja', 'Standar SLA Pengujian'],
                ['SIMPONI PNBP', 'Billing Resmi PP 28/2023'],
                ['LHU Digital', 'Unduh PDF Real-time'],
              ].map(([title, desc]) => (
                <div key={title} className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-xs">
                  <div className="text-sm font-extrabold text-emerald-300">{title}</div>
                  <div className="text-[11px] text-slate-200">{desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/20 bg-white/10 p-5 backdrop-blur-md shadow-2xl">
              <div className="overflow-hidden rounded-2xl aspect-[4/3] mb-4 border border-white/15">
                <img
                  src={assets.heroCardImg}
                  alt={siteConfig.labName}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-white text-base">{siteConfig.labName}</h3>
                  <p className="text-xs text-teal-200">Cepat • Akurat • Transparan • Terintegrasi</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setZoomImage({
                      src: assets.posterPengumuman,
                      title: `Informasi & Indeks Kepuasan Masyarakat — ${siteConfig.institutionName}`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-semibold text-white hover:bg-white/25 transition cursor-pointer shrink-0"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  Info Layanan
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Alur Layanan 6 Tahap */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 -mt-8 relative z-10">
        <div className="rounded-2xl bg-white p-6 shadow-xl border border-slate-200/80">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-teal-800">
              Alur Terpadu Pengujian & Billing PNBP {siteConfig.appName}
            </h3>
            <span className="text-xs text-slate-500">
              Terintegrasi penuh dari permohonan hingga LHU PDF resmi
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            {[
              ['01', 'Registrasi & Kontrak', 'Pilih parameter, unggah/buat Surat Permohonan & tanda tangan Kontrak F 7.1'],
              ['02', 'Kirim & Terima Sampel', 'Sampel fisik diterima loket, Nomor LP resmi otomatis diterbitkan'],
              ['03', 'Billing Bendahara', 'Admin unggah Kode & Dokumen Billing SIMPONI (masa aktif 7 hari)'],
              ['04', 'Bayar & Upload Bukti', 'Bayar via M-Banking/ATM MPN & unggah bukti untuk verifikasi Lunas'],
              ['05', 'Preparasi & Analisis', 'Proses pengujian kimia & validasi mutu oleh Manajer Teknis'],
              ['06', 'Survei IKM & LHU', 'Isi survei kepuasan singkat & unduh Laporan Hasil Uji (LHU PDF)'],
            ].map(([num, title, desc]) => (
              <div
                key={num}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 hover:border-teal-500 hover:bg-teal-50/30 transition"
              >
                <span className="inline-block rounded-md bg-teal-700 px-2 py-0.5 text-[11px] font-bold text-white mb-2">
                  Tahap {num}
                </span>
                <h4 className="text-xs font-bold text-slate-800 mb-1">{title}</h4>
                <p className="text-[11px] text-slate-500 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Public Live Tracking Section */}
      <section id="lacak" className="mx-auto max-w-7xl w-full px-4 sm:px-6 pt-14 pb-8">
        <div className="rounded-3xl bg-gradient-to-br from-teal-800 to-slate-900 p-6 sm:p-10 text-white shadow-xl">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-teal-200 mb-3">
              <Eye className="h-3.5 w-3.5" /> Pelacakan Real-Time Tanpa Login
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-2">
              Lacak Status Sampel & Billing Pengujian
            </h2>
            <p className="text-xs sm:text-sm text-teal-100 mb-6">
              Masukkan <strong>Nomor Penerimaan (No. LP)</strong> atau <strong>Nomor Order Registrasi</strong> Anda untuk memantau tahapan pengujian sampel secara langsung.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleTrackSearch();
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  placeholder="Masukkan Nomor LP (misal: LP001/XII/2026) atau Nomor Order"
                  className="w-full rounded-xl bg-white py-3.5 pl-11 pr-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-emerald-400"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-emerald-400 px-6 py-3.5 text-sm font-extrabold text-slate-900 hover:bg-emerald-300 transition cursor-pointer shrink-0"
              >
                Cek Status Sekarang
              </button>
            </form>
          </div>

          {trackedSub === 'not_found' && (
            <div className="mt-6 rounded-2xl bg-rose-500/20 border border-rose-300/40 p-4 text-xs sm:text-sm text-rose-100">
              Nomor LP atau Nomor Order tidak ditemukan. Pastikan nomor yang Anda masukkan sesuai dengan bukti pengajuan Anda.
            </div>
          )}

          {trackedSub && trackedSub !== 'not_found' && (
            <div className="mt-6 rounded-2xl bg-white p-5 sm:p-6 text-slate-800 shadow-lg">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4 mb-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="rounded-lg bg-teal-800 px-2.5 py-1 font-mono text-xs font-bold text-white">
                      {trackedSub.noLp || 'Belum Terbit LP'}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      Order: {trackedSub.kodeOrder}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {trackedSub.jenisContoh} — {trackedSub.deskripsiContoh}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Instansi: <strong>{trackedSub.namaInstansi}</strong> • Jumlah: {trackedSub.jumlahSampel} Sampel
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold ${
                      getTestingBadgeMeta(trackedSub.statusPengujian).colorClass
                    }`}
                  >
                    {getTestingBadgeMeta(trackedSub.statusPengujian).label}
                  </span>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold ${
                      getBillingBadgeMeta(trackedSub.billingStatus).colorClass
                    }`}
                  >
                    {getBillingBadgeMeta(trackedSub.billingStatus).label}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 mb-4">
                {TESTING_STAGES_ORDER.map((stage, idx) => {
                  const currentIdx = TESTING_STAGES_ORDER.indexOf(trackedSub.statusPengujian);
                  const done = currentIdx >= idx;
                  const active = currentIdx === idx;
                  return (
                    <div
                      key={stage}
                      className={`rounded-xl border p-2.5 text-center ${
                        active
                          ? 'border-teal-600 bg-teal-50 ring-2 ring-teal-600/20'
                          : done
                          ? 'border-emerald-200 bg-emerald-50/60'
                          : 'border-slate-200 bg-slate-50 opacity-60'
                      }`}
                    >
                      <div className="text-[11px] font-bold text-teal-800">Tahap {idx + 1}</div>
                      <div className="text-xs font-semibold text-slate-800 truncate">{stage}</div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-200">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-teal-700" />
                  Estimasi Selesai (SLA 14 Hari Kerja):{' '}
                  <strong>
                    {trackedSub.estimasiSelesaiSla
                      ? new Date(trackedSub.estimasiSelesaiSla).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })
                      : 'Menunggu sampel fisik diterima'}
                  </strong>
                </span>
                <span className="flex items-center gap-1.5">
                  <FileCheck2 className="h-4 w-4 text-emerald-700" />
                  Dokumen LHU:{' '}
                  <strong>{trackedSub.fileLhu ? 'Tersedia di Akun Pelanggan' : 'Dalam Proses'}</strong>
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Public Tariff Simulator Section (Starts with ZERO checked!) */}
      <section id="simulasi-tarif" className="mx-auto max-w-7xl w-full px-4 sm:px-6 py-12">
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
              Dasar Hukum: PP Nomor 28 Tahun 2023
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              Katalog Parameter & Kalkulator Biaya Uji
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Silakan centang parameter pengujian yang Anda butuhkan untuk menghitung estimasi biaya secara otomatis.
            </p>
          </div>
          <div className="flex gap-1.5 rounded-xl bg-slate-200/75 p-1 text-xs font-semibold self-start">
            {[
              ['all', 'Semua (31)'],
              ['akreditasi', 'Terakreditasi (21)'],
              ['non', 'Non-Akreditasi (10)'],
            ].map(([key, lbl]) => (
              <button
                key={key}
                type="button"
                onClick={() => setParamFilter(key as typeof paramFilter)}
                className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                  paramFilter === key ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* Optional Quick Presets */}
        <div className="mb-5">
          <div className="text-xs font-semibold text-slate-500 mb-2">
            Pilihan Paket Cepat (Opsional — klik jika ingin memilih paket sekaligus):
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PARAMETER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setSimCodes(preset.codes);
                  setSimHint(`Paket "${preset.label}" dipilih.`);
                }}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left hover:border-teal-600 hover:shadow-md transition cursor-pointer"
              >
                <div className="text-xs font-bold text-teal-800 mb-1">{preset.label}</div>
                <p className="text-[11px] text-slate-500 line-clamp-2">{preset.description}</p>
              </button>
            ))}
          </div>
        </div>

        {simHint && (
          <div className="mb-4 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-medium text-teal-900 flex items-center justify-between">
            <span>{simHint}</span>
            <button type="button" onClick={() => setSimHint(null)} className="text-teal-700 font-bold ml-3 cursor-pointer">
              ✕
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {filteredParams.map((p) => {
              const checked = simCodes.includes(p.code);
              const betnLocked = p.specialBetnRule && !canSelectBetn(simCodes, false);
              return (
                <label
                  key={p.code}
                  className={`flex items-start gap-3 rounded-xl border p-3 text-xs transition cursor-pointer ${
                    checked
                      ? 'border-teal-600 bg-teal-50/60 shadow-2xs'
                      : betnLocked
                      ? 'border-slate-200 bg-slate-100/70 opacity-65'
                      : 'border-slate-200 bg-white hover:border-teal-400'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleSimParam(p.code)}
                    className="mt-0.5 h-4 w-4 accent-teal-700 rounded"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800">{p.name}</span>
                      <span className="font-mono font-bold text-teal-800 shrink-0">
                        {formatRupiah(p.price)}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-500">
                      <span
                        className={`rounded px-1.5 py-0.2 font-semibold ${
                          p.accredited ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {p.accredited ? 'Terakreditasi' : 'Non-Akreditasi'}
                      </span>
                      {p.requires && (
                        <span className="text-amber-700 font-medium">
                          • Wajib bersama: {p.requires.join(', ')}
                        </span>
                      )}
                      {p.specialBetnRule && (
                        <span className="text-amber-700 font-medium">
                          • Butuh Air, PK, LK, EK, SK & Abu
                        </span>
                      )}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>

          {/* Sticky Cost Summary Card */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 rounded-2xl border border-teal-200 bg-white p-6 shadow-lg">
            <div className="flex items-center gap-2 text-teal-800 font-extrabold text-base mb-4">
              <Calculator className="h-5 w-5" />
              Ringkasan Simulasi Biaya
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Jumlah Contoh / Sampel Uji
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSimQty(Math.max(1, simQty - 1))}
                  className="h-9 w-9 rounded-lg border border-slate-300 font-bold hover:bg-slate-100 cursor-pointer"
                >
                  -
                </button>
                <input
                  type="number"
                  min={1}
                  value={simQty}
                  onChange={(e) => setSimQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="h-9 w-20 rounded-lg border border-slate-300 text-center text-sm font-bold"
                />
                <button
                  type="button"
                  onClick={() => setSimQty(simQty + 1)}
                  className="h-9 w-9 rounded-lg border border-slate-300 font-bold hover:bg-slate-100 cursor-pointer"
                >
                  +
                </button>
                <span className="text-xs text-slate-500">Sampel</span>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-3 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Parameter Dipilih:</span>
                <span className="font-bold text-slate-800">{simCodes.length} Parameter</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Subtotal per 1 Sampel:</span>
                <span className="font-semibold text-slate-800">{formatRupiah(simCalc.perSample)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-teal-800 border-t border-slate-200 pt-2.5">
                <span>Estimasi Total:</span>
                <span>{formatRupiah(simCalc.grandTotal)}</span>
              </div>
            </div>

            {simCodes.length === 0 && (
              <p className="mt-3 rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-[11px] text-slate-500">
                Belum ada parameter yang dicentang. Silakan pilih parameter di sebelah kiri untuk melihat rincian biaya.
              </p>
            )}

            <div className="mt-5 space-y-2">
              <button
                type="button"
                disabled={simCodes.length === 0}
                onClick={() => onStartSubmissionWithParams(simCodes, simQty)}
                className="w-full rounded-xl bg-teal-700 py-3 text-xs font-bold text-white shadow-sm hover:bg-teal-800 disabled:opacity-40 transition cursor-pointer"
              >
                Lanjut Ajukan dengan Parameter Ini
              </button>
              {simCodes.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSimCodes([]);
                    setSimHint(null);
                  }}
                  className="w-full rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Kosongkan Pilihan
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Pusat Unduhan Dokumen & Formulir Resmi */}
      <section id="dokumen-resmi" className="mx-auto max-w-7xl w-full px-4 sm:px-6 pb-12">
        <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200 shadow-xs space-y-5">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
              Pusat Dokumen Pelayanan
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
              Unduh Panduan, Template & Dokumen Resmi
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            {/* Core Doc 1: Buku Panduan */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3">
              <div>
                <span className="rounded-md bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                  Panduan Resmi
                </span>
                <h4 className="font-extrabold text-slate-900 text-sm mt-2">
                  Buku Panduan Penggunaan {siteConfig.appName}
                </h4>
                <p className="text-slate-500 mt-1">
                  Petunjuk lengkap pendaftaran akun, pengajuan sampel, pembayaran billing SIMPONI, dan unduh LHU.
                </p>
              </div>
              {siteConfig.customAssets?.bukuPanduanPdf ? (
                <button
                  type="button"
                  onClick={() =>
                    onPreviewFile(siteConfig.customAssets!.bukuPanduanPdf!, 'Buku Panduan Pelanggan')
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 py-2 font-bold text-white hover:bg-teal-800 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" /> Buka / Unduh Panduan
                </button>
              ) : (
                <a
                  href={assets.bukuPanduanPdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 py-2 font-bold text-white hover:bg-teal-800"
                >
                  <Download className="h-3.5 w-3.5" /> Buka / Unduh Panduan (.PDF)
                </a>
              )}
            </div>

            {/* Core Doc 2: Template Surat Permohonan */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3">
              <div>
                <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                  Formulir / Template
                </span>
                <h4 className="font-extrabold text-slate-900 text-sm mt-2">
                  Template Surat Permohonan Pengujian
                </h4>
                <p className="text-slate-500 mt-1">
                  Contoh format surat pengantar permohonan pengujian sampel laboratorium bagi instansi/peneliti.
                </p>
              </div>
              {siteConfig.customAssets?.templateSuratPdf ? (
                <button
                  type="button"
                  onClick={() =>
                    onPreviewFile(
                      siteConfig.customAssets!.templateSuratPdf!,
                      'Template Surat Permohonan'
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-300 bg-white py-2 font-bold text-teal-800 hover:bg-teal-50 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" /> Buka / Unduh Template
                </button>
              ) : (
                <a
                  href={assets.templateSuratPdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-300 bg-white py-2 font-bold text-teal-800 hover:bg-teal-50"
                >
                  <Download className="h-3.5 w-3.5" /> Unduh Template (.PDF)
                </a>
              )}
            </div>

            {/* Extra Dynamic Documents uploaded via Admin cPanel Manager */}
            {publishedExtraDocs.map((doc) => (
              <div
                key={doc.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    {doc.category}
                  </span>
                  <h4 className="font-extrabold text-slate-900 text-sm mt-2">{doc.title}</h4>
                  <p className="text-slate-500 mt-1">
                    {doc.description || `${doc.file.name} (${(doc.file.size / 1024).toFixed(1)} KB)`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onPreviewFile(doc.file, doc.title)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2 font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-teal-700" /> Lihat & Unduh Dokumen
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About, Accreditation & Org Structure */}
      <section id="tentang" className="bg-white border-t border-slate-200 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 grid grid-cols-2 gap-4">
              <div
                onClick={() =>
                  setZoomImage({
                    src: assets.sertifikatAkreditasi,
                    title: `Sertifikat Akreditasi KAN ISO/IEC 17025:2017 (${siteConfig.accreditationNumber})`,
                  })
                }
                className="group cursor-zoom-in overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-2 shadow-sm hover:shadow-md transition"
              >
                <img
                  src={assets.sertifikatAkreditasi}
                  alt="Sertifikat Akreditasi"
                  className="h-56 w-full object-contain group-hover:scale-103 transition"
                />
                <p className="mt-2 text-center text-[11px] font-semibold text-slate-600">
                  Sertifikat Akreditasi {siteConfig.accreditationNumber} (Klik Perbesar)
                </p>
              </div>
              <div
                onClick={() =>
                  setZoomImage({
                    src: assets.lampiranAkreditasi,
                    title: `Lampiran Lingkup Akreditasi ${siteConfig.accreditationNumber}`,
                  })
                }
                className="group cursor-zoom-in overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-2 shadow-sm hover:shadow-md transition"
              >
                <img
                  src={assets.lampiranAkreditasi}
                  alt="Lampiran Akreditasi"
                  className="h-56 w-full object-contain group-hover:scale-103 transition"
                />
                <p className="mt-2 text-center text-[11px] font-semibold text-slate-600">
                  Lampiran Lingkup Akreditasi (Klik Perbesar)
                </p>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-teal-700">
                <ShieldCheck className="h-4 w-4" /> Jaminan Mutu Internasional
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Laboratorium Pengujian Pakan, Bahan Pakan & Cairan Rumen
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {siteConfig.labName} <strong>{siteConfig.institutionName}</strong> menerapkan standar internasional <strong>SNI ISO/IEC 17025:2017 ({siteConfig.accreditationNumber})</strong> untuk menjamin integritas, presisi, dan keandalan setiap hasil analisis nutrisi ternak bagi peternak, peneliti, akademisi, dan industri pakan nasional.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {[
                  ['Sejarah 1981', 'Berakar dari penggabungan lembaga riset peternakan LPP & P3T di Bogor.'],
                  ['Permentan 02/2025', 'Transformasi resmi menjadi BRMP Unggas di bawah Badan Perakitan & Modernisasi Pertanian.'],
                  ['Transparan & Akuntabel', 'Seluruh tarif PNBP mengikuti PP No. 28 Tahun 2023 tanpa biaya tersembunyi.'],
                ].map(([h, p]) => (
                  <div key={h} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <div className="text-xs font-bold text-teal-800 mb-1 flex items-center gap-1.5">
                      <Landmark className="h-3.5 w-3.5" /> {h}
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{p}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Visi & Misi + Struktur Organisasi */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-t border-slate-100 pt-12">
            <div className="lg:col-span-5 space-y-4">
              <span className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
                Tata Kelola & Arah Strategis
              </span>
              <h3 className="text-2xl font-extrabold text-slate-900">Visi, Misi & Struktur Organisasi</h3>
              <div className="rounded-2xl border-l-4 border-teal-700 bg-slate-50 p-4 text-xs space-y-2">
                <div className="font-bold text-slate-800">Visi Kementerian Pertanian & BRMP:</div>
                <p className="italic text-slate-600">
                  “Mewujudkan Lembaga Unggul dalam Perekayasaan dan Perakitan Teknologi Pertanian Terapan Modern yang Inovatif untuk Pertanian yang Maju, Mandiri, dan Modern.”
                </p>
              </div>
              <ul className="space-y-2 text-xs text-slate-600">
                {[
                  'Melaksanakan pengujian standar instrumen perunggasan dan aneka ternak secara akurat.',
                  'Meningkatkan kapasitas SDM analis dan instrumen laboratorium berstandar ISO/IEC 17025.',
                  'Memfasilitasi pelayanan publik digital yang cepat, transparan, dan terintegrasi.',
                ].map((m) => (
                  <li key={m} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" />
                    <span>{m}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-7">
              <div
                onClick={() =>
                  setZoomImage({
                    src: assets.strukturOrganisasi,
                    title: `Struktur Organisasi — ${siteConfig.institutionName}`,
                  })
                }
                className="cursor-zoom-in rounded-2xl border border-slate-200 bg-slate-50 p-3 shadow-sm hover:shadow-md transition"
              >
                <img
                  src={assets.strukturOrganisasi}
                  alt="Struktur Organisasi"
                  className="max-h-80 w-full object-contain rounded-xl"
                />
                <p className="mt-2 text-center text-xs font-semibold text-teal-700">
                  Klik bagan Struktur Organisasi untuk memperbesar
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-teal-950 text-teal-100 py-12 mt-auto">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="space-y-2.5 text-xs">
            <h4 className="text-base font-extrabold text-white">{siteConfig.institutionName}</h4>
            <p className="flex items-start gap-2 text-teal-200">
              <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{siteConfig.alamatLengkap}</span>
            </p>
            <p className="flex items-center gap-2 text-teal-200">
              <Phone className="h-4 w-4 shrink-0" />
              <span>
                WA Layanan: {siteConfig.whatsappDisplay}
                {siteConfig.faxDisplay ? ` • Fax: ${siteConfig.faxDisplay}` : ''}
              </span>
            </p>
            <p className="text-teal-300">
              Email: {siteConfig.emailLayanan} • Jam Operasional: {siteConfig.jamOperasional}
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-teal-800 h-48">
            <iframe
              title="Lokasi Laboratorium"
              src={siteConfig.mapsEmbedUrl}
              className="h-full w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 mt-8 pt-6 border-t border-teal-900 text-center text-xs text-teal-400">
          © {new Date().getFullYear()} {siteConfig.appName} — {siteConfig.institutionName}. All Rights Reserved.
        </div>
      </footer>

      {/* Image Zoom Lightbox */}
      {zoomImage && (
        <div
          onClick={() => setZoomImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full rounded-2xl bg-white p-3 shadow-2xl"
          >
            <div className="flex items-center justify-between px-2 pb-2">
              <span className="text-xs font-bold text-slate-800">{zoomImage.title}</span>
              <button
                type="button"
                onClick={() => setZoomImage(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={zoomImage.src}
              alt={zoomImage.title}
              className="max-h-[80vh] w-full object-contain rounded-xl bg-slate-50"
            />
          </div>
        </div>
      )}
    </div>
  );
};
