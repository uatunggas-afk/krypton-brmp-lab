# KRYPTON v4 Online — Sistem Pengujian Laboratorium BRMP Unggas

**Konektivitas Registrasi, Informasi & Pelaporan Laboratorium Terpadu Online**  
*Laboratorium Pelayanan Kimia — Balai Perakitan dan Pengujian Unggas dan Aneka Ternak (BRMP Unggas)*  
Terakreditasi KAN SNI ISO/IEC 17025:2017 (**LP-347-IDN**) • Dasar Tarif Resmi: **PP Nomor 28 Tahun 2023**

---

## Penyempurnaan Fitur Dibanding Versi Sebelumnya (PHP v3)

1. **Alur & Upload Billing PNBP SIMPONI yang Disempurnakan Total**
   - **Tenggat 7 Hari Akurat**: Masa berlaku 7 hari baru dihitung sejak Bendahara/Admin menerbitkan Billing resmi (bukan sejak pelanggan mengisi form awal).
   - **Multi-Format Upload & Generator PDF Otomatis**: Admin/Bendahara dapat mengunggah cetakan SIMPONI berformat **PDF, PNG, JPG, maupun JPEG** atau men-generate **PDF Surat Tagihan Billing SIMPONI** otomatis cukup dengan memasukkan **15 Digit Kode Billing**.
   - **Re-Billing 1-Klik (`Ajukan Billing Baru`)**: Jika tagihan kedaluwarsa (>7 hari), pelanggan tidak lagi terkunci; tersedia tombol pengajuan penerbitan ulang billing yang langsung masuk ke antrean Bendahara dengan riwayat versi (`Terbitan #1, #2, dst.`).
   - **Verifikasi Pembayaran Berdampingan & E-Kwitansi**: Pelanggan mengunggah struk bayar beserta kanal bank & kode **NTPN**; Bendahara memeriksa bukti secara langsung di browser dan menerbitkan **Kwitansi / Bukti Lunas PNBP** resmi siap cetak.

2. **Workflow Pengujian 6-Tahap Terstandar ISO/IEC 17025 + SLA 14 Hari Kerja**
   - Standarisasi penomoran **Nomor Penerimaan (`LP001/XII/2026`)** otomatis berangka Romawi bulan saat sampel fisik diterima, diikuti tahapan:
     `1. Pengajuan Ditinjau` → `2. Sampel Diterima (LP Terbit)` → `3. Preparasi` → `4. Analisis` → `5. Validasi Manajer Teknis` → `6. Selesai (LHU Terbit)`.
   - Kalkulasi otomatis target penyelesaian **14 Hari Kerja (Senin–Jumat)** serta log audit perubahan status lengkap.

3. **Survei Kepuasan Masyarakat (IKM) Terintegrasi & Pembuka Otomatis LHU PDF**
   - Memperbaiki kendala penguncian LHU pada versi lama: pelanggan mengisi **9 Unsur IKM** langsung di dalam portal, skor IKM langsung terekap di dashboard Admin, dan tombol **Unduh LHU PDF Resmi** terbuka seketika.

4. **Dokumen Resmi Siap Cetak / PDF & Pengaduan F 7.9 Terintegrasi**
   - Pratinjau & cetak A4 untuk **Surat Permohonan**, **Kaji Ulang Tender & Kontrak (`F 7.1`)** dengan tanda tangan digital canvas, **Invoice / Kwitansi Billing**, serta **Form Pengaduan Pelanggan (`F 7.9`)** yang langsung terhubung ke Kotak Masuk Admin dan WhatsApp Layanan Lab.

5. **Pelacakan Publik Tanpa Login & Simulator Tarif PP No. 28 Tahun 2023**
   - Pelanggan dapat melacak progres sampel menggunakan **No. LP / Kode Order** langsung dari halaman depan, serta menyimulasikan biaya 31 parameter uji lengkap dengan aturan prasyarat kimia otomatis (`Ca/P/Mg/K/Na → Abu`, `Selulosa → SDA`, `Lignin → SDA + Selulosa`, `Hemiselulosa → SDA + SDN`, `BETN/TDN → Proksimat Lengkap`).

---

## Akun Demo Bawaan

| Peran | Username | Password | Keterangan |
| :--- | :--- | :--- | :--- |
| **Pelanggan** | `pelanggan` | `password123` | Dr. Budi Santoso, S.Pt., M.Si. (Fapet IPB) — tersedia juga tombol 1-klik di halaman Login |
| **Pelanggan Industri** | `pakanjaya` | `password123` | Ir. Siti Rahmawati (PT Pakan Unggas Nusantara) |
| **Admin & Bendahara** | `admin` | `password123` | Pengelola Layanan & Bendahara Penerimaan Lab Kimia BRMP Unggas |

---

## Cara Menjalankan Lokal

```bash
npm install
npm run dev
```

---

## Cara Online-kan Aplikasi via Vercel atau GitHub

### Opsi 1 — Deploy ke Vercel (Direkomendasikan, < 1 Menit)
1. Push folder proyek ini ke repositori GitHub Anda:
   ```bash
   git remote add origin https://github.com/USERNAME_ANDA/krypton-brmp-lab.git
   git push -u origin main
   ```
2. Buka [https://vercel.com/new](https://vercel.com/new), pilih repositori **`krypton-brmp-lab`**, lalu klik **Deploy** (konfigurasi `vercel.json` dan Vite sudah otomatis terdeteksi).
3. Atau gunakan Vercel CLI langsung dari terminal:
   ```bash
   npx vercel --prod
   ```

### Opsi 2 — Deploy Gratis via GitHub Pages (Otomatis dengan GitHub Actions)
Proyek ini sudah dilengkapi workflow `.github/workflows/deploy-pages.yml`:
1. Push kode ke branch `main` di GitHub.
2. Pada repositori GitHub Anda, buka **Settings → Pages → Build and deployment → Source**, lalu pilih **GitHub Actions**.
3. Setiap kali Anda melakukan `git push`, aplikasi otomatis ter-deploy online di `https://USERNAME_ANDA.github.io/krypton-brmp-lab/`.

### Opsional — Sinkronisasi Database Cloud Multi-Perangkat (Supabase)
Secara bawaan, aplikasi langsung berjalan 100% online menggunakan penyimpanan persisten **IndexedDB + Real-Time Cross-Tab Sync** (tanpa perlu setup server). Untuk menghubungkan database terpusat lintas perangkat:
1. Buat proyek gratis di [https://supabase.com](https://supabase.com) dan jalankan skrip [`supabase/schema.sql`](./supabase/schema.sql) di SQL Editor.
2. Tambahkan Environment Variables berikut di pengaturan proyek Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
