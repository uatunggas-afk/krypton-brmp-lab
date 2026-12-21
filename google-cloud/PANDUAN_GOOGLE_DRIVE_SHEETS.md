# Panduan Menghubungkan Google Drive & Google Sheets sebagai Database Cloud Terpusat

Dengan konektor ini, seluruh **Akun Pelanggan**, **Data Pengajuan & 6 Tahapan Uji**, **Kaji Ulang F 7.1**, **Pengaduan F 7.9**, **Survei IKM**, serta **Semua Dokumen Upload PDF/Gambar** (*Surat Permohonan, Billing SIMPONI, Bukti Pembayaran, Sertifikat LHU*) akan tersimpan **100% terpusat di Google Drive & Google Sheets Lab** (kuota gratis 15 GB akun Google, tanpa batas kedaluwarsa 7 hari).

---

## Struktur Folder yang Otomatis Dibuat di Google Drive Anda

Saat pertama kali dijalankan, skrip akan otomatis membuat folder **`KRYPTON_BRMP_Database_Cloud`** di Google Drive Anda yang berisi:

- **`KRYPTON_Database_Terpusat_BRMP`** *(Google Spreadsheet Database & Tabel `Rekap_Pelayanan`)*
- **`01_Surat_Permohonan/`** *(PDF/Gambar Surat Permohonan Pelanggan)*
- **`02_Billing_SIMPONI/`** *(PDF/Gambar Tagihan Billing PNBP dari Bendahara)*
- **`03_Bukti_Pembayaran/`** *(Bukti Transfer / Struk Pembayaran Pelanggan)*
- **`04_Laporan_Hasil_Uji_LHU/`** *(Sertifikat LHU PDF Resmi)*
- **`05_Lampiran_Pengaduan_F79/`** *(Berkas Pendukung Pengaduan Pelanggan)*

---

## Langkah Pemasangan (± 3 Menit)

### Langkah 1 — Buat Proyek Google Apps Script
1. Login ke akun Google / Gmail Laboratorium, lalu buka **https://script.google.com**.
2. Klik tombol **`+ Proyek baru`** (*New project*) di pojok kiri atas.
3. Ganti judul proyek dari *Proyek tanpa judul* menjadi **`KRYPTON Cloud BRMP`**.
4. Hapus kode `function myFunction() {}` bawaan di editor, lalu **salin & tempel seluruh isi file** `google-cloud/Kode_Google_Apps_Script.gs` dan tekan **`Ctrl + S`** (Simpan).

### Langkah 2 — Jalankan Inisialisasi Awal & Beri Izin Google Drive
1. Pada bilah menu atas editor Apps Script, pastikan pilihan fungsi di sebelah tombol **Jalankan (Run)** terpilih **`setupDatabaseAwal`**.
2. Klik **`Jalankan`** (*Run*).
3. Akan muncul jendela **Otorisasi diperlukan** (*Authorization required*) → klik **`Tinjau izin`** (*Review permissions*):
   - Pilih akun Google Lab Anda.
   - Jika muncul layar peringatan *"Google belum memverifikasi aplikasi ini"*, klik **`Lanjutan`** (*Advanced*) di kiri bawah → klik **`Buka KRYPTON Cloud BRMP (tidak aman)`** (*Go to ... (unsafe)*) → klik **`Izinkan`** (*Allow*).
4. Di bagian bawah editor (*Log Eksekusi*), akan tertulis **`=== INSTALASI DATABASE CLOUD KRYPTON BERHASIL ===`** beserta link Folder Google Drive & Spreadsheet yang baru saja dibuat!

### Langkah 3 — Deploy sebagai Web App (Dapatkan URL API `/exec`)
1. Klik tombol biru **`Terapkan`** (*Deploy*) di pojok kanan atas → pilih **`Deployment baru`** (*New deployment*).
2. Klik ikon roda gigi (⚙️) di samping *Pilih jenis* → pilih **`Aplikasi web`** (*Web app*).
3. Isi pengaturannya **persis** seperti ini:
   - **Deskripsi:** `KRYPTON Cloud API v1`
   - **Jalankan sebagai (*Execute as*):** **`Saya (...)`** (*Me*)
   - **Siapa yang memiliki akses (*Who has access*):** **`Siapa saja`** (*Anyone*) *(Penting agar pelanggan bisa mendaftar & mengunggah berkas tanpa wajib login ke Google Drive Lab)*
4. Klik **`Terapkan`** (*Deploy*), lalu klik **`Salin`** (*Copy*) pada **URL Aplikasi Web** yang berakhiran `/exec` (contoh: `https://script.google.com/macros/s/AKfycb.../exec`).

### Langkah 4 — Tempelkan URL ke Aplikasi KRYPTON & Push ke GitHub
1. Buka file `src/config/cloudConfig.ts`, lalu tempelkan URL `/exec` tadi ke dalam `GOOGLE_APPS_SCRIPT_URL`:
   ```ts
   export const CLOUD_CONFIG = {
     GOOGLE_APPS_SCRIPT_URL:
       (import.meta.env.VITE_GOOGLE_APPS_SCRIPT_URL as string | undefined)?.trim() ||
       'https://script.google.com/macros/s/ISI_DENGAN_URL_ANDA/exec',
   };
   ```
2. Simpan file lalu *commit* dan *push* ke GitHub:
   ```powershell
   git add .
   git commit -m "feat: connect centralized Google Drive and Google Sheets cloud database"
   git push origin main
   ```
3. Selesai! Setelah ter-deploy, badge di Dashboard Admin otomatis berwarna hijau **`Cloud Aktif: Google Drive & Sheets`**, lengkap dengan tombol pintas **Buka Folder Drive** dan **Buka Google Sheets**!
