import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileCheck,
  FileSignature,
  FlaskConical,
  Send,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import type { ResolvedAssetUrls, SiteConfig, StoredFileMeta, Submission, UserAccount } from '../types';
import {
  F71_GRID_CODES,
  KONTRAK_F71_GRID,
  PARAMETER_PRESETS,
  PARAM_BY_CODE,
  TEST_PARAMETERS,
  calculateParametersTotal,
  canSelectBetn,
  formatRupiah,
  isLiquidSample,
  toggleParameterWithDependencies,
} from '../data/tariffs';
import { SignatureCanvas } from './SignatureCanvas';
import { saveDataUrlFile, saveUploadedFile } from '../lib/db';
import { generateSimpleOfficialPdfDataUrl } from '../lib/pdfGenerator';

interface NewSubmissionModalProps {
  user: UserAccount;
  siteConfig: SiteConfig;
  assets: ResolvedAssetUrls;
  existingCount: number;
  initialParamCodes?: string[];
  initialSampleCount?: number;
  cloneSource?: Submission | null;
  onPreviewFile: (file: StoredFileMeta, title?: string) => void;
  onClose: () => void;
  onSubmitNew: (newSubmission: Submission) => void;
}

export const NewSubmissionModal: React.FC<NewSubmissionModalProps> = ({
  user,
  siteConfig,
  assets,
  existingCount,
  initialParamCodes,
  initialSampleCount,
  cloneSource,
  onPreviewFile,
  onClose,
  onSubmitNew,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [useProfileData, setUseProfileData] = useState(true);

  // Step 1 Fields
  const [namaPemohon, setNamaPemohon] = useState(cloneSource?.namaPemohon || user.namaLengkap);
  const [pekerjaan, setPekerjaan] = useState(cloneSource?.pekerjaan || user.pekerjaan);
  const [namaInstansi, setNamaInstansi] = useState(cloneSource?.namaInstansi || user.instansi);
  const [alamatInstansi, setAlamatInstansi] = useState(cloneSource?.alamatInstansi || user.alamat);
  const [noHp, setNoHp] = useState(cloneSource?.noHp || user.noHp);
  const [email, setEmail] = useState(cloneSource?.email || user.email);

  const [jenisContoh, setJenisContoh] = useState(cloneSource?.jenisContoh || 'Pakan Ternak');
  const [deskripsiContoh, setDeskripsiContoh] = useState(cloneSource?.deskripsiContoh || '');
  const [jumlahSampel, setJumlahSampel] = useState(
    cloneSource?.jumlahSampel || initialSampleCount || 1
  );
  const [kondisiContoh, setKondisiContoh] = useState(cloneSource?.kondisiContoh || 'Kering / Halus');
  const [beratNilai, setBeratNilai] = useState('500');
  const [beratSatuan, setBeratSatuan] = useState<'gram' | 'kg' | 'ml' | 'liter'>('gram');
  const [catatanPemohon, setCatatanPemohon] = useState(cloneSource?.catatanPemohon || '');

  // Step 2 Fields: starts UNCHECKED ([]) unless explicitly passed from simulator or cloned!
  const [selectedCodes, setSelectedCodes] = useState<string[]>(
    cloneSource?.selectedParamCodes || initialParamCodes || []
  );
  const [depNotice, setDepNotice] = useState<string | null>(null);

  // Step 3 Fields
  const [suratMode, setSuratMode] = useState<'digital' | 'upload'>('digital');
  const [uploadedSuratFile, setUploadedSuratFile] = useState<File | null>(null);
  const [tandaTanganKontrak, setTandaTanganKontrak] = useState('');
  const [catatanKontrak, setCatatanKontrak] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const liquid = useMemo(
    () => isLiquidSample(kondisiContoh, beratSatuan),
    [kondisiContoh, beratSatuan]
  );

  const calc = useMemo(
    () => calculateParametersTotal(selectedCodes, jumlahSampel),
    [selectedCodes, jumlahSampel]
  );

  const otherParamsForF71 = useMemo(
    () =>
      selectedCodes
        .filter((c) => !F71_GRID_CODES.has(c))
        .map((c) => PARAM_BY_CODE[c]?.name || c),
    [selectedCodes]
  );

  const handleAutofillToggle = (checked: boolean) => {
    setUseProfileData(checked);
    if (checked) {
      setNamaPemohon(user.namaLengkap);
      setPekerjaan(user.pekerjaan);
      setNamaInstansi(user.instansi);
      setAlamatInstansi(user.alamat);
      setNoHp(user.noHp);
      setEmail(user.email);
    }
  };

  const handleToggleParam = (code: string) => {
    const res = toggleParameterWithDependencies(selectedCodes, code, liquid);
    setSelectedCodes(res.nextCodes);
    if (res.message) setDepNotice(res.message);
  };

  const handleSelectGroup = (accredited: boolean, check: boolean) => {
    const groupCodes = TEST_PARAMETERS.filter((p) => p.accredited === accredited).map((p) => p.code);
    if (check) {
      const next = Array.from(
        new Set([...selectedCodes, ...groupCodes.filter((c) => c !== 'BETN/TDN')])
      );
      if (!accredited && canSelectBetn(next, liquid)) {
        next.push('BETN/TDN');
      }
      setSelectedCodes(next);
    } else {
      setSelectedCodes(selectedCodes.filter((c) => !groupCodes.includes(c)));
    }
  };

  const validateStep1 = (): boolean => {
    if (
      !namaPemohon.trim() ||
      !pekerjaan.trim() ||
      !namaInstansi.trim() ||
      !alamatInstansi.trim() ||
      !noHp.trim() ||
      !email.trim() ||
      !jenisContoh.trim() ||
      !deskripsiContoh.trim() ||
      !kondisiContoh.trim() ||
      !beratNilai.trim()
    ) {
      setErrorMsg('Mohon lengkapi seluruh kolom identitas pemohon dan rincian contoh uji.');
      return false;
    }
    setErrorMsg(null);
    return true;
  };

  const validateStep2 = (): boolean => {
    if (selectedCodes.length === 0) {
      setErrorMsg('Pilih minimal 1 parameter pengujian sebelum melanjutkan ke tahap dokumen.');
      return false;
    }
    setErrorMsg(null);
    return true;
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (suratMode === 'upload' && !uploadedSuratFile) {
      setErrorMsg('Silakan unggah berkas Surat Permohonan (PDF/Gambar) atau pilih opsi Surat Permohonan Digital Otomatis.');
      return;
    }
    if (!tandaTanganKontrak) {
      setErrorMsg('Anda wajib membubuhkan & menerapkan Tanda Tangan Digital untuk mengesahkan Dokumen Tender & Kontrak (F 7.1).');
      return;
    }

    setSubmitting(true);
    try {
      const beratVolume = `${beratNilai} ${beratSatuan}`;
      let suratMeta: StoredFileMeta;

      if (suratMode === 'upload' && uploadedSuratFile) {
        suratMeta = await saveUploadedFile(uploadedSuratFile, namaPemohon);
      } else {
        const autoPdf = generateSimpleOfficialPdfDataUrl(
          'SURAT PERMOHONAN PENGUJIAN SAMPEL LABORATORIUM',
          `${namaInstansi} -> ${siteConfig.labName}`,
          [
            `Tanggal Surat   : ${new Date().toLocaleDateString('id-ID')}`,
            `Kepada Yth.     : Kepala ${siteConfig.institutionName}`,
            '',
            '## IDENTITAS PEMOHON',
            `Nama Pemohon    : ${namaPemohon}`,
            `Instansi        : ${namaInstansi}`,
            `Pekerjaan       : ${pekerjaan}`,
            `Alamat          : ${alamatInstansi}`,
            `Kontak          : ${noHp} / ${email}`,
            '',
            '## SPESIFIKASI SAMPEL & PARAMETER UJI',
            `Jenis Contoh    : ${jenisContoh} - ${deskripsiContoh}`,
            `Jumlah & Berat  : ${jumlahSampel} Sampel (${beratVolume}, Kondisi: ${kondisiContoh})`,
            `Parameter Uji   : ${calc.labels.join(', ')}`,
            `Estimasi Biaya  : ${formatRupiah(calc.grandTotal)} (PP No. 28 Tahun 2023)`,
            '',
            `Disahkan secara digital melalui ${siteConfig.appName} oleh: ${namaPemohon}`,
          ]
        );
        const safeName = namaPemohon.replace(/[^A-Za-z0-9]/g, '_');
        suratMeta = await saveDataUrlFile(
          autoPdf,
          `Surat_Permohonan_${safeName}.pdf`,
          'application/pdf',
          4050,
          namaPemohon
        );
      }

      const nowIso = new Date().toISOString();
      const orderSeq = String(existingCount + 1).padStart(4, '0');
      const kodeOrder = `REG-${new Date().getFullYear()}-${orderSeq}`;

      const newSub: Submission = {
        id: `SUB_${Date.now()}`,
        kodeOrder,
        pelangganId: user.id,
        namaPemohon: namaPemohon.trim(),
        pekerjaan: pekerjaan.trim(),
        namaInstansi: namaInstansi.trim(),
        alamatInstansi: alamatInstansi.trim(),
        noHp: noHp.trim(),
        email: email.trim(),
        jenisContoh: jenisContoh.trim(),
        deskripsiContoh: deskripsiContoh.trim(),
        jumlahSampel: Math.max(1, jumlahSampel),
        kondisiContoh: kondisiContoh.trim(),
        beratVolume,
        selectedParamCodes: selectedCodes,
        parameterLabels: calc.labels,
        biayaPerSampel: calc.perSample,
        totalBiaya: calc.grandTotal,
        catatanPemohon: catatanPemohon.trim(),
        suratPermohonan: suratMeta,
        tandaTanganSurat: tandaTanganKontrak,
        kontrakF71: {
          kesanggupanPersonil: true,
          kondisiAlatBaik: true,
          ketersediaanBahanKimia: true,
          kesanggupan14HariKerja: true,
          keabsahanMetodeUji: true,
          manajerTeknis: siteConfig.manajerTeknis,
          catatanKontrak:
            catatanKontrak.trim() ||
            (otherParamsForF71.length > 0 ? `Parameter lainnya: ${otherParamsForF71.join(', ')}` : ''),
          tandaTanganPemohon: tandaTanganKontrak,
          signedAt: nowIso,
        },
        statusPengujian: 'Pengajuan Ditinjau',
        billingStatus: 'Menunggu Billing',
        billingHistory: [],
        history: [
          {
            id: `H_${Date.now()}`,
            timestamp: nowIso,
            actor: namaPemohon.trim(),
            actorRole: 'pelanggan',
            category: 'pengujian',
            title: 'Pengajuan Pengujian & Kontrak F 7.1 Berhasil Dikirim',
            note: `${jumlahSampel} sampel ${jenisContoh} (${selectedCodes.length} parameter, estimasi ${formatRupiah(
              calc.grandTotal
            )}). Menunggu verifikasi dokumen & penerimaan sampel fisik.`,
          },
        ],
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      onSubmitNew(newSub);
    } catch {
      setErrorMsg('Gagal menyimpan berkas pengajuan. Pastikan ukuran file di bawah 10 MB.');
    } finally {
      setSubmitting(false);
    }
  };

  const accreditedParams = TEST_PARAMETERS.filter((p) => p.accredited);
  const nonAccreditedParams = TEST_PARAMETERS.filter((p) => !p.accredited);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-3 sm:p-5 backdrop-blur-xs">
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 bg-teal-800 px-6 py-4 text-white">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-emerald-300" />
              Formulir Pengajuan Pengujian Laboratorium
            </h2>
            <p className="text-xs text-teal-100">
              {siteConfig.labName} • Standar SNI ISO/IEC 17025:2017 ({siteConfig.accreditationNumber})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-teal-100 hover:bg-teal-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 px-6 py-3 gap-2">
          {[
            [1, '1. Identitas & Sampel'],
            [2, '2. Parameter & Biaya'],
            [3, '3. Surat & Kontrak F 7.1'],
          ].map(([num, title]) => {
            const sNum = num as 1 | 2 | 3;
            const active = step === sNum;
            const done = step > sNum;
            return (
              <button
                key={sNum}
                type="button"
                onClick={() => {
                  if (sNum === 2 && !validateStep1()) return;
                  if (sNum === 3 && (!validateStep1() || !validateStep2())) return;
                  setStep(sNum);
                }}
                className={`flex items-center justify-center gap-2 rounded-xl py-2 px-3 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-teal-700 text-white shadow-xs'
                    : done
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-white text-slate-500 border border-slate-200'
                }`}
              >
                {done && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                <span className="truncate">{title as string}</span>
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {errorMsg && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5 text-xs">
              <label className="inline-flex items-center gap-2.5 rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 font-semibold text-teal-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useProfileData}
                  onChange={(e) => handleAutofillToggle(e.target.checked)}
                  className="h-4 w-4 accent-teal-700"
                />
                <UserCheck className="h-4 w-4 text-teal-700" />
                Samakan identitas pemohon dengan profil akun saya ({user.namaLengkap})
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-slate-700 mb-1 block">1. Nama Pemohon *</label>
                  <input
                    type="text"
                    value={namaPemohon}
                    onChange={(e) => setNamaPemohon(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 mb-1 block">2. Pekerjaan / Profesi *</label>
                  <input
                    type="text"
                    value={pekerjaan}
                    onChange={(e) => setPekerjaan(e.target.value)}
                    placeholder="Dosen / Peneliti / Mahasiswa / Swasta"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 mb-1 block">3. Instansi / Perusahaan / Universitas *</label>
                  <input
                    type="text"
                    value={namaInstansi}
                    onChange={(e) => setNamaInstansi(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 mb-1 block">4. Alamat Lengkap Instansi *</label>
                  <input
                    type="text"
                    value={alamatInstansi}
                    onChange={(e) => setAlamatInstansi(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 mb-1 block">5. Nomor HP / WhatsApp *</label>
                  <input
                    type="tel"
                    value={noHp}
                    onChange={(e) => setNoHp(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 mb-1 block">6. Email Aktif *</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4">
                <h4 className="font-bold text-slate-800 text-sm mb-3">Spesifikasi Contoh Uji Fisik</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">7. Kategori / Jenis Contoh Uji *</label>
                    <select
                      value={jenisContoh}
                      onChange={(e) => setJenisContoh(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 bg-white focus:border-teal-600 focus:outline-none"
                    >
                      <option value="Pakan Ternak">Pakan Ternak (Ransum Unggas / Ruminansia)</option>
                      <option value="Bahan Pakan">Bahan Pakan (Jagung, Dedak, Bungkil, Tepung Ikan, dll)</option>
                      <option value="Hijauan Pakan">Hijauan / Silase / Rumput Pakan</option>
                      <option value="Cairan Rumen">Cairan Rumen</option>
                      <option value="Suplemen / Premiks">Suplemen / Konsentrat / Lainnya</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">8. Uraian / Nama Spesifik Contoh Uji *</label>
                    <input
                      type="text"
                      value={deskripsiContoh}
                      onChange={(e) => setDeskripsiContoh(e.target.value)}
                      placeholder="Contoh: Ransum Ayam Kampung Fase Layer (Kode P1-P3)"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">9. Jumlah Contoh Uji *</label>
                    <input
                      type="number"
                      min={1}
                      value={jumlahSampel}
                      onChange={(e) => setJumlahSampel(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-bold focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">10. Kondisi Fisik Contoh *</label>
                    <input
                      type="text"
                      value={kondisiContoh}
                      onChange={(e) => setKondisiContoh(e.target.value)}
                      placeholder="Kering / Halus / Crumble / Cair"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">11. Berat / Volume per Sampel *</label>
                    <div className="flex">
                      <input
                        type="number"
                        min={1}
                        value={beratNilai}
                        onChange={(e) => setBeratNilai(e.target.value)}
                        className="w-full rounded-l-xl border border-slate-300 px-3 py-2.5 focus:border-teal-600 focus:outline-none"
                      />
                      <select
                        value={beratSatuan}
                        onChange={(e) => setBeratSatuan(e.target.value as typeof beratSatuan)}
                        className="rounded-r-xl border border-l-0 border-slate-300 bg-slate-100 px-3 py-2.5 font-semibold"
                      >
                        <option value="gram">gram</option>
                        <option value="kg">kg</option>
                        <option value="ml">ml</option>
                        <option value="liter">liter</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <label className="font-semibold text-slate-700 mb-1 block">Catatan Khusus Pemohon (Opsional)</label>
                  <textarea
                    rows={2}
                    value={catatanPemohon}
                    onChange={(e) => setCatatanPemohon(e.target.value)}
                    placeholder="Contoh: Mohon pelaporan basis Bahan Kering (DM) & As Fed..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5 text-xs">
              <div className="flex flex-wrap gap-2">
                {PARAMETER_PRESETS.map((pr) => (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => {
                      setSelectedCodes(pr.codes);
                      setDepNotice(`Paket "${pr.label}" dipilih.`);
                    }}
                    className="rounded-full border border-teal-300 bg-teal-50 px-3.5 py-1.5 font-semibold text-teal-900 hover:bg-teal-100 cursor-pointer"
                  >
                    + {pr.label}
                  </button>
                ))}
              </div>

              {depNotice && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 font-medium text-amber-900 flex items-center justify-between">
                  <span>{depNotice}</span>
                  <button type="button" onClick={() => setDepNotice(null)} className="font-bold ml-3 cursor-pointer">
                    ✕
                  </button>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h4 className="font-bold text-teal-800 text-sm">
                    Parameter Pengujian Terakreditasi KAN (21 Parameter)
                  </h4>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectGroup(true, true)}
                      className="text-teal-700 font-semibold hover:underline cursor-pointer"
                    >
                      Pilih Semua
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => handleSelectGroup(true, false)}
                      className="text-slate-500 font-semibold hover:underline cursor-pointer"
                    >
                      Kosongkan
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {accreditedParams.map((p) => {
                    const checked = selectedCodes.includes(p.code);
                    return (
                      <label
                        key={p.code}
                        className={`flex items-start gap-2.5 rounded-xl border p-2.5 cursor-pointer transition ${
                          checked ? 'border-teal-600 bg-teal-50/60' : 'border-slate-200 hover:border-teal-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleParam(p.code)}
                          className="mt-0.5 h-4 w-4 accent-teal-700"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-slate-800 leading-snug">{p.name}</div>
                          <div className="font-mono font-semibold text-teal-700">{formatRupiah(p.price)}</div>
                          {p.requires && (
                            <div className="text-[10px] text-amber-700">Wajib: {p.requires.join(', ')}</div>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h4 className="font-bold text-slate-800 text-sm">
                    Parameter Di Luar Lingkup Akreditasi (10 Parameter)
                  </h4>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectGroup(false, true)}
                      className="text-teal-700 font-semibold hover:underline cursor-pointer"
                    >
                      Pilih Semua
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => handleSelectGroup(false, false)}
                      className="text-slate-500 font-semibold hover:underline cursor-pointer"
                    >
                      Kosongkan
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {nonAccreditedParams.map((p) => {
                    const checked = selectedCodes.includes(p.code);
                    const locked = p.specialBetnRule && !canSelectBetn(selectedCodes, liquid);
                    return (
                      <label
                        key={p.code}
                        className={`flex items-start gap-2.5 rounded-xl border p-2.5 cursor-pointer transition ${
                          checked
                            ? 'border-teal-600 bg-teal-50/60'
                            : locked
                            ? 'border-slate-200 bg-slate-100 opacity-65'
                            : 'border-slate-200 hover:border-teal-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleParam(p.code)}
                          className="mt-0.5 h-4 w-4 accent-teal-700"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-slate-800">{p.name}</div>
                          <div className="font-mono font-semibold text-teal-700">{formatRupiah(p.price)}</div>
                          {p.requires && (
                            <div className="text-[10px] text-amber-700">Wajib: {p.requires.join(', ')}</div>
                          )}
                          {p.specialBetnRule && (
                            <div className="text-[10px] text-amber-700">
                              {locked ? 'Terkunci: butuh Air, PK, LK, EK, SK, Abu' : '✓ Prasyarat Proksimat terpenuhi'}
                            </div>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-teal-300 bg-teal-50/70 p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-bold text-teal-950 text-sm">
                    Estimasi Total Biaya Pengujian (PP No. 28 Tahun 2023)
                  </div>
                  <div className="text-slate-600">
                    {selectedCodes.length} Parameter ({formatRupiah(calc.perSample)} / sampel) × {jumlahSampel} Sampel
                  </div>
                </div>
                <div className="text-2xl font-extrabold text-teal-800">{formatRupiah(calc.grandTotal)}</div>
              </div>
            </div>
          )}

          {step === 3 && (
            <form id="finalSubmissionForm" onSubmit={handleFinalSubmit} className="space-y-6 text-xs">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <FileCheck className="h-4 w-4 text-teal-700" />
                      A. Dokumen Surat Permohonan Pengujian
                    </h4>
                    <p className="text-slate-500">
                      Pilih surat pengantar digital otomatis atau unggah surat PDF resmi instansi Anda.
                    </p>
                  </div>
                  <div className="flex rounded-xl bg-white p-1 border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setSuratMode('digital')}
                      className={`rounded-lg px-3 py-1.5 font-bold transition cursor-pointer ${
                        suratMode === 'digital' ? 'bg-teal-700 text-white' : 'text-slate-600'
                      }`}
                    >
                      Buat Surat Digital Otomatis
                    </button>
                    <button
                      type="button"
                      onClick={() => setSuratMode('upload')}
                      className={`rounded-lg px-3 py-1.5 font-bold transition cursor-pointer ${
                        suratMode === 'upload' ? 'bg-teal-700 text-white' : 'text-slate-600'
                      }`}
                    >
                      Unggah File PDF / Gambar
                    </button>
                  </div>
                </div>

                {suratMode === 'digital' ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-emerald-900">
                    ✓ Sistem akan otomatis menerbitkan berkas PDF <strong>Surat Pengantar Permohonan Pengujian</strong> resmi atas nama <strong>{namaPemohon} ({namaInstansi})</strong> lengkap dengan rincian {jumlahSampel} sampel dan tanda tangan digital Anda di bawah.
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4">
                    <label className="flex flex-col items-center justify-center gap-2 cursor-pointer">
                      <Upload className="h-6 w-6 text-teal-700" />
                      <span className="font-semibold text-slate-700">
                        {uploadedSuratFile ? uploadedSuratFile.name : 'Klik untuk memilih berkas Surat Permohonan (PDF, JPG, PNG maks. 10 MB)'}
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                        onChange={(e) => setUploadedSuratFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                    <div className="mt-2 text-center">
                      {siteConfig.customAssets?.templateSuratPdf ? (
                        <button
                          type="button"
                          onClick={() =>
                            onPreviewFile(
                              siteConfig.customAssets!.templateSuratPdf!,
                              'Template Surat Permohonan'
                            )
                          }
                          className="text-[11px] font-semibold text-teal-700 hover:underline cursor-pointer"
                        >
                          Unduh Contoh Format Surat Permohonan
                        </button>
                      ) : (
                        <a
                          href={assets.templateSuratPdf}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-semibold text-teal-700 hover:underline"
                        >
                          Unduh Contoh Format Surat Permohonan (.PDF)
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-teal-300 bg-white p-4 sm:p-5 space-y-4">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                    <FileSignature className="h-4 w-4 text-teal-700" />
                    B. Pengesahan Kaji Ulang Permintaan, Tender dan Kontrak (Dokumen F 7.1)
                  </h4>
                  <p className="text-slate-500">
                    Periksa ringkasan dokumen kontrak F 7.1 di bawah, lalu bubuhkan tanda tangan digital Anda.
                  </p>
                </div>

                <div className="doc-serif rounded-xl border border-slate-400 bg-slate-50/40 p-4 text-[10.5pt] text-slate-900 space-y-2.5">
                  <div className="flex flex-wrap justify-between border-b border-slate-400 pb-2 font-bold uppercase">
                    <span>{siteConfig.labName}</span>
                    <span>Dokumen F 7.1 • Revisi 1/1</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10pt]">
                    <div><strong>Pihak I (Penguji):</strong> {siteConfig.labName} (Manajer Teknis: {siteConfig.manajerTeknis})</div>
                    <div><strong>Pihak II (Pemohon):</strong> {namaPemohon} — {namaInstansi}</div>
                    <div><strong>Contoh Uji:</strong> {jenisContoh} ({deskripsiContoh}) • {jumlahSampel} Sampel @ {beratNilai} {beratSatuan}</div>
                    <div><strong>Kesanggupan SLA:</strong> 14 Hari Kerja sejak sampel diterima • Total: {formatRupiah(calc.grandTotal)}</div>
                  </div>

                  <table className="w-full border border-slate-400 border-collapse text-[9.5pt] bg-white">
                    <tbody>
                      {KONTRAK_F71_GRID.map((row, idx) => (
                        <tr key={idx} className="border-b border-slate-300">
                          {row.map((cell) => {
                            const checked = cell.isOther
                              ? otherParamsForF71.length > 0
                              : Boolean(cell.code && selectedCodes.includes(cell.code));
                            return (
                              <td
                                key={cell.label}
                                className={`border-r border-slate-300 px-2 py-1 w-1/3 ${
                                  checked ? 'font-bold text-teal-900 bg-teal-50/60' : 'text-slate-500'
                                }`}
                              >
                                [{checked ? '✓' : ' '}] {cell.label}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div>
                    <label className="font-sans text-[11px] font-semibold text-slate-700 block mb-1">
                      Catatan Kontrak F 7.1:
                    </label>
                    <input
                      type="text"
                      value={
                        catatanKontrak ||
                        (otherParamsForF71.length > 0 ? `Parameter lainnya: ${otherParamsForF71.join(', ')}` : '')
                      }
                      onChange={(e) => setCatatanKontrak(e.target.value)}
                      placeholder="Ketik catatan kontrak tambahan bila diperlukan..."
                      className="font-sans w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>

                <SignatureCanvas
                  initialDataUrl={tandaTanganKontrak}
                  onApply={(url) => setTandaTanganKontrak(url)}
                  label="Bubuhkan Tanda Tangan Digital Pemohon untuk Mengesahkan Surat & Kontrak F 7.1 *"
                />
              </div>
            </form>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((step - 1) as 1 | 2)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" /> Tahap Sebelumnya
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => {
                if (step === 1 && validateStep1()) setStep(2);
                if (step === 2 && validateStep2()) setStep(3);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-800 cursor-pointer"
            >
              Lanjut ke Tahap {step + 1} <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="submit"
              form="finalSubmissionForm"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-extrabold text-white shadow-md hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Mengirim Pengajuan...' : 'Sahkan & Kirim Pengajuan'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
