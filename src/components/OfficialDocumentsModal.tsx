import React from 'react';
import { Printer, X, CheckCircle2, Copy } from 'lucide-react';
import type { ComplaintF79, Submission } from '../types';
import { F71_GRID_CODES, KONTRAK_F71_GRID, PARAM_BY_CODE, formatRupiah } from '../data/tariffs';

export type OfficialDocMode =
  | { type: 'invoice'; submission: Submission }
  | { type: 'kontrak_f71'; submission: Submission }
  | { type: 'surat_permohonan'; submission: Submission }
  | { type: 'komplain_f79'; complaint: ComplaintF79 };

interface OfficialDocumentsModalProps {
  doc: OfficialDocMode | null;
  onClose: () => void;
  onCopyText?: (text: string, label: string) => void;
}

export const OfficialDocumentsModal: React.FC<OfficialDocumentsModalProps> = ({
  doc,
  onClose,
  onCopyText,
}) => {
  if (!doc) return null;

  const handlePrint = () => {
    window.print();
  };

  const renderInvoice = (sub: Submission) => {
    const bill = sub.activeBilling;
    const isExpired =
      bill?.expiresAt &&
      new Date(bill.expiresAt).getTime() < Date.now() &&
      sub.billingStatus !== 'Lunas';
    const isPaid = sub.billingStatus === 'Lunas';

    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-300 bg-white p-6 sm:p-9 text-slate-900 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-teal-700 pb-5 mb-6">
          <div className="flex items-center gap-3.5">
            <img src="./assets/img/logo.png" alt="Logo BRMP" className="h-14 w-14 object-contain" />
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-teal-800">
                KRYPTON — BRMP UNGGAS
              </h2>
              <p className="text-xs font-semibold text-slate-700">
                Laboratorium Pelayanan Kimia • Balai Perakitan dan Pengujian Unggas dan Aneka Ternak
              </p>
              <p className="text-[11px] text-slate-500">
                Jl. Raya Veteran III No.1, Ciawi, Bogor 16720 • Terakreditasi KAN ISO/IEC 17025:2017 (LP-347-IDN)
              </p>
            </div>
          </div>
          <div className="text-right">
            <span
              className={`inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                isPaid
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : isExpired
                  ? 'bg-rose-100 text-rose-800 border border-rose-300'
                  : 'bg-amber-100 text-amber-900 border border-amber-300'
              }`}
            >
              {isPaid ? 'BUKTI LUNAS / KWITANSI PNBP' : 'TAGIHAN BILLING PNBP'}
            </span>
            <p className="mt-1.5 text-xs font-bold text-slate-800">No. Order: {sub.kodeOrder}</p>
            {sub.noLp && <p className="text-xs font-semibold text-teal-700">No. LP: {sub.noLp}</p>}
          </div>
        </div>

        {isExpired && (
          <div className="mb-5 rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-800">
            <strong>Masa Berlaku Billing (7 Hari) Telah Habis!</strong> Silakan klik tombol{' '}
            <em>"Ajukan Billing Baru"</em> pada dashboard pelanggan agar Bendahara menerbitkan Kode Billing SIMPONI penyesuaian.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 text-xs">
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
            <p className="text-[11px] font-semibold uppercase text-slate-400 mb-1">Wajib Bayar / Pemohon</p>
            <p className="text-sm font-bold text-slate-900">{sub.namaPemohon}</p>
            <p className="font-medium text-slate-700">{sub.namaInstansi}</p>
            <p className="text-slate-500 mt-1">{sub.alamatInstansi}</p>
            <p className="text-slate-500">{sub.email} • {sub.noHp}</p>
          </div>

          <div className="rounded-xl bg-teal-50/60 p-4 border border-teal-200">
            <p className="text-[11px] font-semibold uppercase text-teal-700 mb-1">Informasi Billing SIMPONI</p>
            {bill ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">Kode Billing:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-sm font-extrabold text-teal-900 tracking-wider">
                      {bill.kodeBilling}
                    </span>
                    {onCopyText && (
                      <button
                        type="button"
                        onClick={() => onCopyText(bill.kodeBilling, 'Kode Billing')}
                        className="no-print rounded p-1 text-teal-700 hover:bg-teal-100 cursor-pointer"
                        title="Salin Kode Billing"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-slate-600">Tanggal Terbit:</span>
                  <span className="font-semibold">{new Date(bill.issuedAt).toLocaleString('id-ID')}</span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-slate-600">Tenggat Bayar (7 Hari):</span>
                  <span className="font-bold text-rose-700">{new Date(bill.expiresAt).toLocaleString('id-ID')}</span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-slate-600">Versi Billing:</span>
                  <span className="font-semibold">Terbitan #{bill.version}</span>
                </div>
              </>
            ) : (
              <p className="text-slate-500 italic mt-2">
                Kode Billing SIMPONI sedang disiapkan oleh Bendahara Penerimaan. Estimasi biaya di bawah mengacu pada PP No. 28 Tahun 2023.
              </p>
            )}
          </div>
        </div>

        <div className="mb-6 overflow-hidden rounded-xl border border-slate-300">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-100 text-slate-700 border-b border-slate-300">
              <tr>
                <th className="py-2.5 px-3 font-bold">No</th>
                <th className="py-2.5 px-3 font-bold">Parameter Pengujian ({sub.jenisContoh} — {sub.deskripsiContoh})</th>
                <th className="py-2.5 px-3 text-right font-bold">Tarif / Sampel</th>
                <th className="py-2.5 px-3 text-center font-bold">Jml Sampel</th>
                <th className="py-2.5 px-3 text-right font-bold">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {sub.selectedParamCodes.map((code, idx) => {
                const p = PARAM_BY_CODE[code];
                const price = p?.price || 0;
                return (
                  <tr key={code}>
                    <td className="py-2 px-3 text-slate-500">{idx + 1}</td>
                    <td className="py-2 px-3 font-medium text-slate-800">
                      {p?.name || code}{' '}
                      {p?.accredited && (
                        <span className="text-[10px] font-semibold text-teal-700">(Terakreditasi)</span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right">{formatRupiah(price)}</td>
                    <td className="py-2 px-3 text-center">{sub.jumlahSampel}</td>
                    <td className="py-2 px-3 text-right font-semibold">
                      {formatRupiah(price * sub.jumlahSampel)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-50 border-t-2 border-slate-300">
              <tr>
                <td colSpan={4} className="py-3 px-3 text-right text-sm font-extrabold text-slate-800">
                  TOTAL TAGIHAN PNBP:
                </td>
                <td className="py-3 px-3 text-right text-sm font-extrabold text-teal-800">
                  {formatRupiah(bill?.nominalTagihan ?? sub.totalBiaya)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {isPaid && sub.paymentProof ? (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-4 text-xs mb-4">
            <div className="flex items-center gap-2 font-bold text-emerald-900 text-sm mb-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              PEMBAYARAN TELAH DIVERIFIKASI LUNAS
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
              <div>Nomor Kwitansi: <strong>{sub.paymentProof.nomorKwitansi || '-'}</strong></div>
              <div>NTPN / Referensi: <strong>{sub.paymentProof.ntpn || '-'}</strong></div>
              <div>Metode Pembayaran: <strong>{sub.paymentProof.metodeBayar}</strong></div>
              <div>Diverifikasi Oleh: <strong>{sub.paymentProof.verifiedBy || 'Bendahara PNBP'}</strong></div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
            <p className="font-bold text-slate-800 mb-1">Petunjuk Pembayaran Resmi PNBP:</p>
            <p>
              Pembayaran dilakukan melalui kanal <strong>Penerimaan Negara (MPN G3 / SIMPONI)</strong> pada Mobile Banking / ATM / Teller Bank Persepsi (BNI, Mandiri, BRI, BSI, BCA, Pos Indonesia) menggunakan <strong>Kode Billing</strong> di atas. Dasar Hukum Tarif: <strong>Peraturan Pemerintah Nomor 28 Tahun 2023</strong>.
            </p>
            {bill?.catatanBendahara && (
              <p className="mt-2 rounded-lg bg-amber-50 border border-amber-200 p-2 text-amber-900">
                <strong>Catatan Bendahara:</strong> {bill.catatanBendahara}
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderKontrakF71 = (sub: Submission) => {
    const selectedSet = new Set(sub.selectedParamCodes);
    const otherParams = sub.selectedParamCodes
      .filter((c) => !F71_GRID_CODES.has(c))
      .map((c) => PARAM_BY_CODE[c]?.name || c);

    return (
      <div className="doc-serif mx-auto max-w-3xl border border-slate-400 bg-white p-6 sm:p-10 text-[12pt] leading-snug text-black shadow-xs">
        {/* Header Resmi F 7.1 */}
        <div className="flex items-center border border-black">
          <div className="flex w-24 shrink-0 items-center justify-center border-r border-black p-2.5">
            <img src="./assets/img/logo.png" alt="Logo Kementan BRMP" className="h-16 w-16 object-contain" />
          </div>
          <div className="flex-1 p-2.5 text-center font-bold uppercase leading-tight text-[11.5pt]">
            <div>DOKUMEN FORMAT</div>
            <div>LABORATORIUM PELAYANAN KIMIA</div>
            <div>BALAI PERAKITAN DAN PENGUJIAN</div>
            <div>UNGGAS DAN ANEKA TERNAK</div>
          </div>
        </div>

        <div className="flex border-x border-b border-black mb-4">
          <div className="flex flex-1 items-center justify-center border-r border-black p-3 text-center font-bold text-[12pt]">
            Kaji Ulang (Review) Permintaan Tender dan Kontrak
          </div>
          <div className="w-60 p-2 text-[9.5pt] leading-normal">
            <div className="flex"><span className="w-28">Nomor Bagian</span><span>: F 7.1</span></div>
            <div className="flex"><span className="w-28">Terbitan / Revisi</span><span>: 1/1</span></div>
            <div className="flex"><span className="w-28">Tanggal berlaku</span><span>: 15 Desember 2025</span></div>
            <div className="flex"><span className="w-28">Halaman</span><span>: 1 dari 1</span></div>
          </div>
        </div>

        <table className="mb-3 w-full text-[11pt]">
          <tbody>
            <tr><td className="w-36">Nomor</td><td className="w-4">:</td><td>{sub.kodeOrder}</td></tr>
            <tr><td>Lampiran</td><td>:</td><td>Surat Permohonan</td></tr>
            <tr><td>Perihal</td><td>:</td><td>Kaji Ulang permintaan, tender dan kontrak</td></tr>
          </tbody>
        </table>

        <p className="mb-2 text-[11pt]">
          Pada hari ini{' '}
          <strong>
            {new Date(sub.kontrakF71.signedAt || sub.createdAt).toLocaleDateString('id-ID', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </strong>
        </p>

        <table className="mb-2 w-full text-[11pt]">
          <tbody>
            <tr><td className="w-44">Nama Instansi Penguji</td><td className="w-4">:</td><td><strong>Laboratorium Pelayanan Kimia BRMP Unggas</strong></td></tr>
            <tr><td>Alamat</td><td>:</td><td>Jl. Raya Veteran III No. 1 Ciawi - Bogor</td></tr>
          </tbody>
        </table>
        <p className="mb-3 text-center italic text-[10.5pt]">Dalam hal ini disebut juga sebagai Pihak I</p>

        <p className="font-bold text-[11pt] mb-1.5">Daftar Jenis Kaji Ulang Permintaan, tender dan kontrak :</p>
        <table className="mb-3 w-full border border-black text-[10.5pt] border-collapse">
          <tbody>
            {[
              ['1. Kesanggupan Personil', sub.kontrakF71.kesanggupanPersonil, 'YA', 'TIDAK'],
              ['2. Kondisi Alat dan Instrumentasi', sub.kontrakF71.kondisiAlatBaik, 'BAIK', 'RUSAK'],
              ['3. Ketersediaan Bahan Kimia', sub.kontrakF71.ketersediaanBahanKimia, 'TERSEDIA', 'TIDAK TERSEDIA'],
              ['4. Kesanggupan 14 hari kerja', sub.kontrakF71.kesanggupan14HariKerja, 'YA', 'TIDAK'],
              ['5. Keabsahan Metode Uji', sub.kontrakF71.keabsahanMetodeUji, 'VALID', 'TIDAK VALID'],
            ].map(([label, ok, yesLbl, noLbl]) => (
              <tr key={String(label)} className="border-b border-black">
                <td className="border-r border-black px-2.5 py-1 w-1/2">{label as string}</td>
                <td className="border-r border-black px-2.5 py-1 w-1/4 font-semibold">
                  [{ok ? '✓' : ' '}] {yesLbl as string}
                </td>
                <td className="px-2.5 py-1 w-1/4">
                  [{!ok ? '✓' : ' '}] {noLbl as string}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="mb-2 text-justify text-[10.5pt]">
          Menyatakan telah melakukan kaji ulang bahwa : personil, alat/instrumentasi, bahan kimia dan metode uji Laboratorium Pelayanan Kimia BRMP Unggas dan Aneka Ternak telah memenuhi persyaratan seperti yang diinginkan dengan:
        </p>

        <table className="mb-3 w-full text-[11pt]">
          <tbody>
            <tr><td className="w-44">Nama Pemohon Uji</td><td className="w-4">:</td><td><strong>{sub.namaPemohon}</strong> ({sub.namaInstansi})</td></tr>
            <tr><td>Alamat</td><td>:</td><td>{sub.alamatInstansi}</td></tr>
            <tr><td>Nomor Penerimaan</td><td>:</td><td><strong>{sub.noLp || '-'}</strong></td></tr>
            <tr><td>Nomor Sampel</td><td>:</td><td>{sub.nomorSampel || `${sub.jumlahSampel} Sampel (${sub.beratVolume})`}</td></tr>
            <tr><td>Jenis Sampel</td><td>:</td><td>{sub.jenisContoh} — {sub.deskripsiContoh}</td></tr>
          </tbody>
        </table>

        <p className="font-bold text-[11pt] mb-1">Parameter :</p>
        <table className="mb-2 w-full border border-black text-[10pt] border-collapse">
          <tbody>
            {KONTRAK_F71_GRID.map((row, rIdx) => (
              <tr key={rIdx} className="border-b border-black">
                {row.map((cell) => {
                  const checked = cell.isOther
                    ? otherParams.length > 0
                    : Boolean(cell.code && selectedSet.has(cell.code));
                  return (
                    <td
                      key={cell.label}
                      className={`border-r border-black px-2 py-1 w-1/3 ${checked ? 'font-bold bg-teal-50/40' : ''}`}
                    >
                      [{checked ? '✓' : ' '}] {cell.label}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mb-3 border border-black p-2 text-[10pt]">
          <strong>Catatan :</strong>{' '}
          {otherParams.length > 0
            ? `Parameter lainnya: ${otherParams.join(', ')}`
            : sub.kontrakF71.catatanKontrak || '-'}
        </div>

        <p className="mb-5 text-justify text-[10.5pt]">
          <em>Dalam hal ini disebut juga sebagai Pihak II.</em> Dan selanjutnya Pihak I telah sepakat dengan Pihak II untuk melakukan pengujian sesuai dengan permintaan Pihak II.
        </p>

        <div className="grid grid-cols-2 gap-6 text-center text-[11pt]">
          <div>
            <div>Yang Melaksanakan Kaji Ulang</div>
            <div className="font-bold">Manajer Teknis,</div>
            <div className="h-20 flex items-center justify-center text-xs italic text-slate-500">
              (Tersertifikasi Sistem KRYPTON)
            </div>
            <div className="font-bold underline">{sub.kontrakF71.manajerTeknis}</div>
          </div>
          <div>
            <div className="font-bold">Pemohon Uji</div>
            <div className="text-[10pt]">{sub.namaInstansi}</div>
            <div className="h-20 flex items-center justify-center">
              {sub.kontrakF71.tandaTanganPemohon ? (
                <img
                  src={sub.kontrakF71.tandaTanganPemohon}
                  alt="TTD Pemohon"
                  className="max-h-16 object-contain"
                />
              ) : (
                <span className="text-xs italic text-slate-400">(Tertanda)</span>
              )}
            </div>
            <div className="font-bold">({sub.namaPemohon})</div>
          </div>
        </div>
      </div>
    );
  };

  const renderSuratPermohonan = (sub: Submission) => (
    <div className="doc-serif mx-auto max-w-3xl border border-slate-300 bg-white p-8 sm:p-10 text-[12pt] leading-relaxed text-black shadow-xs">
      <div className="text-center font-bold uppercase underline text-[14pt] mb-4">
        SURAT PENGANTAR PERMOHONAN PENGUJIAN
      </div>
      <div className="text-right mb-4 text-[11pt]">
        Tanggal: {new Date(sub.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
      </div>
      <p className="mb-4 text-[11pt]">
        Kepada Yth.<br />
        <strong>Kepala Balai Perakitan dan Pengujian Unggas dan Aneka Ternak</strong><br />
        c.q. Kepala Laboratorium Pelayanan Kimia<br />
        di Bogor
      </p>
      <p className="mb-2 text-[11pt]">Dengan hormat, saya yang bertanda tangan di bawah ini:</p>
      <table className="mb-4 w-full text-[11pt]">
        <tbody>
          <tr><td className="w-36">Nama</td><td className="w-4">:</td><td><strong>{sub.namaPemohon}</strong></td></tr>
          <tr><td>Instansi</td><td>:</td><td>{sub.namaInstansi}</td></tr>
          <tr><td>Pekerjaan</td><td>:</td><td>{sub.pekerjaan}</td></tr>
          <tr><td>Alamat</td><td>:</td><td>{sub.alamatInstansi}</td></tr>
          <tr><td>No. HP / Email</td><td>:</td><td>{sub.noHp} / {sub.email}</td></tr>
        </tbody>
      </table>
      <p className="mb-3 text-[11pt]">
        Bermaksud mengajukan pengujian contoh di Laboratorium Pelayanan Kimia BRMP Unggas dengan rincian sebagai berikut:
      </p>
      <table className="mb-4 w-full border border-black border-collapse text-[10.5pt]">
        <thead className="bg-slate-100">
          <tr>
            <th className="border border-black p-2 w-12 text-center">No.</th>
            <th className="border border-black p-2">Jenis & Uraian Contoh</th>
            <th className="border border-black p-2 w-32 text-center">Jumlah / Berat</th>
            <th className="border border-black p-2">Parameter Analisis</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border border-black p-2 text-center">1.</td>
            <td className="border border-black p-2">
              <strong>{sub.jenisContoh}</strong><br />
              {sub.deskripsiContoh}<br />
              <span className="text-[9.5pt]">Kondisi: {sub.kondisiContoh}</span>
            </td>
            <td className="border border-black p-2 text-center">
              {sub.jumlahSampel} Sampel<br />({sub.beratVolume})
            </td>
            <td className="border border-black p-2">
              <ol className="list-decimal pl-4">
                {sub.parameterLabels.map((lbl) => (
                  <li key={lbl}>{lbl}</li>
                ))}
              </ol>
            </td>
          </tr>
        </tbody>
      </table>
      <p className="mb-6 text-[11pt]">
        Demikian surat permohonan ini kami sampaikan. Atas perhatian dan kerja samanya kami ucapkan terima kasih.
      </p>
      <div className="ml-auto w-64 text-center text-[11pt]">
        <div>Hormat Saya,</div>
        <div className="h-20 flex items-center justify-center">
          {(sub.tandaTanganSurat || sub.kontrakF71.tandaTanganPemohon) && (
            <img
              src={sub.tandaTanganSurat || sub.kontrakF71.tandaTanganPemohon}
              alt="TTD"
              className="max-h-16 object-contain"
            />
          )}
        </div>
        <div className="font-bold">({sub.namaPemohon})</div>
      </div>
    </div>
  );

  const renderKomplainF79 = (c: ComplaintF79) => (
    <div className="doc-serif mx-auto max-w-3xl border border-slate-400 bg-white p-6 sm:p-10 text-[11.5pt] leading-snug text-black shadow-xs">
      <div className="flex border border-black bg-slate-200/70 mb-4">
        <div className="flex-1 border-r border-black p-3 text-center font-bold text-[11pt]">
          DOKUMEN FORMAT LABORATORIUM PELAYANAN KIMIA<br />
          BALAI PERAKITAN DAN PENGUJIAN UNGGAS DAN ANEKA TERNAK
        </div>
        <div className="w-60 p-2.5 text-[9.5pt]">
          <div><strong>Nomor Bagian</strong> : F 7.9</div>
          <div><strong>Terbitan / Revisi</strong> : 3/0</div>
          <div><strong>Tanggal Pengaduan</strong> : {new Date(c.createdAt).toLocaleDateString('id-ID')}</div>
          <div><strong>Halaman</strong> : 1 dari 1</div>
        </div>
      </div>

      <h3 className="text-center font-bold text-[13pt] mb-3">Pengaduan / Keluhan Pelanggan</h3>

      <p className="mb-3 text-[11pt]">
        Kepada Yth.<br />
        <strong>Manajer Puncak</strong> c/q Manajer Teknis<br />
        Laboratorium BRMP Unggas dan Aneka Ternak<br />
        Bogor
      </p>

      <table className="mb-3 w-full text-[11pt]">
        <tbody>
          <tr><td className="w-60">1. Pemohon Uji</td><td className="w-4">:</td><td><strong>{c.namaPemohon}</strong> ({c.namaInstansi})</td></tr>
          <tr><td>2. Contoh Uji yang Diuji</td><td>:</td><td><strong>{c.jenisContoh}</strong></td></tr>
          <tr><td>3. Nomor Laporan Hasil Analisis</td><td>:</td><td><strong>{c.noLp}</strong> ({c.kodeOrder})</td></tr>
        </tbody>
      </table>

      <p className="mb-2 text-justify text-[10.5pt]">
        Setelah kami membaca dan memeriksa hasil pengujian yang dilakukan oleh Laboratorium Balai Perakitan dan Pengujian Unggas dan Aneka Ternak, kami menyampaikan pengaduan ketidaksesuaian pada rincian berikut:
      </p>

      <p className="font-bold mt-2 mb-1">Bidang Manajemen</p>
      <table className="w-full text-[10.5pt] mb-2">
        <tbody>
          <tr><td className="w-64">- Prosedur Pengajuan Pengujian</td><td className="w-4">:</td><td className="border-b border-slate-400">{c.manajemen.prosedur || '-'}</td></tr>
          <tr><td>- Waktu Pelaksanaan Pengujian</td><td>:</td><td className="border-b border-slate-400">{c.manajemen.waktuUji || '-'}</td></tr>
          <tr><td>- Waktu Penyelesaian Laporan</td><td>:</td><td className="border-b border-slate-400">{c.manajemen.waktuLaporan || '-'}</td></tr>
          <tr><td>- Penanganan Barang Uji</td><td>:</td><td className="border-b border-slate-400">{c.manajemen.barangUji || '-'}</td></tr>
          <tr><td>- Keluhan lainnya</td><td>:</td><td className="border-b border-slate-400">{c.manajemen.lainnya || '-'}</td></tr>
        </tbody>
      </table>

      <p className="font-bold mt-3 mb-1">Bidang Teknik</p>
      <table className="w-full text-[10.5pt] mb-3">
        <tbody>
          <tr><td className="w-64">- Metode Pengujian</td><td className="w-4">:</td><td className="border-b border-slate-400">{c.teknik.metode || '-'}</td></tr>
          <tr><td>- Peralatan / Instrumen</td><td>:</td><td className="border-b border-slate-400">{c.teknik.peralatan || '-'}</td></tr>
          <tr><td>- Personel Pelaksana</td><td>:</td><td className="border-b border-slate-400">{c.teknik.personel || '-'}</td></tr>
          <tr><td>- Hasil Pengujian</td><td>:</td><td className="border-b border-slate-400">{c.teknik.hasil || '-'}</td></tr>
          <tr><td>- Keluhan lainnya</td><td>:</td><td className="border-b border-slate-400">{c.teknik.lainnya || '-'}</td></tr>
        </tbody>
      </table>

      {c.keteranganTambahan && (
        <div className="mb-3 border border-slate-400 p-2.5 text-[10.5pt]">
          <strong>Uraian Tambahan:</strong> {c.keteranganTambahan}
        </div>
      )}

      {c.tanggapanAdmin && (
        <div className="mb-4 border-2 border-teal-700 bg-teal-50/40 p-3 text-[10.5pt]">
          <strong>Tanggapan & Tindak Lanjut Resmi Laboratorium ({c.statusPenanganan}):</strong>
          <p className="mt-1">{c.tanggapanAdmin}</p>
          {c.tindakLanjutOleh && (
            <p className="mt-1 text-[9.5pt] text-slate-600">Ditangani oleh: {c.tindakLanjutOleh}</p>
          )}
        </div>
      )}

      <div className="ml-auto w-60 text-center mt-4">
        <div>Pemohon Uji,</div>
        <div className="h-16 flex items-center justify-center">
          {c.tandaTanganPemohon && (
            <img src={c.tandaTanganPemohon} alt="TTD Pemohon" className="max-h-14 object-contain" />
          )}
        </div>
        <div className="font-bold">({c.namaPemohon})</div>
      </div>
    </div>
  );

  const titleMap = {
    invoice: 'Invoice Tagihan Billing PNBP / Bukti Lunas',
    kontrak_f71: 'Dokumen Kaji Ulang Tender & Kontrak (F 7.1)',
    surat_permohonan: 'Surat Pengantar Permohonan Pengujian',
    komplain_f79: 'Dokumen Pengaduan / Keluhan Pelanggan (F 7.9)',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-3 sm:p-5 backdrop-blur-xs">
      <div className="flex max-h-[93vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-slate-100 shadow-2xl border border-slate-200">
        <div className="no-print flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3.5">
          <h3 className="text-sm font-bold text-slate-800">{titleMap[doc.type]}</h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 shadow-xs cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak / Simpan PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-6">
          <div id="krypton-print-area">
            {doc.type === 'invoice' && renderInvoice(doc.submission)}
            {doc.type === 'kontrak_f71' && renderKontrakF71(doc.submission)}
            {doc.type === 'surat_permohonan' && renderSuratPermohonan(doc.submission)}
            {doc.type === 'komplain_f79' && renderKomplainF79(doc.complaint)}
          </div>
        </div>
      </div>
    </div>
  );
};
