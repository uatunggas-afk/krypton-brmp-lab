# KRYPTON — Sistem Pengujian Laboratorium BRMP Unggas

**Konektivitas Registrasi, Informasi & Pelaporan Laboratorium Terpadu Online**  
*Laboratorium Pelayanan Kimia — Balai Perakitan dan Pengujian Unggas dan Aneka Ternak (BRMP Unggas)*  
Terakreditasi KAN SNI ISO/IEC 17025:2017 (**LP-347-IDN**) • Dasar Tarif Resmi: **PP Nomor 28 Tahun 2023**

---

## Di Mana Aset Gambar, Database & Upload Dokumen Pengujian Disimpan?

1. **Aset Statis Website (Logo, Background Header, Sertifikat, Buku Panduan & Template Surat):**
   Disimpan langsung di dalam folder **`public/assets/`** pada repository GitHub Anda:
   - `public/assets/img/logo.png` — Logo utama navbar & kop dokumen
   - `public/assets/img/bg-lab.jpg` — Gambar background header utama
   - `public/assets/img/laboran.jpeg` — Foto suasana laboratorium di kartu header
   - `public/assets/img/sertifikat-akreditasi.png` & `lampiran-akreditasi.png`
   - `public/assets/img/struktur-organisasi.png` & `popup2.jpeg`
   - `public/assets/panduan/buku-panduan.pdf`
   - `public/assets/template/template_surat_permohonan.pdf`
   *(Untuk mengganti gambar/PDF statis bagi seluruh pengunjung, timpa file dengan nama yang sama di folder `public/assets/` lalu `git push` atau unggah langsung lewat web GitHub).*

2. **Database Pelanggan, Pengajuan & Semua Upload Dokumen Pengujian (Google Drive & Google Sheets Terpusat — Gratis 15 GB):**
   - **Semua Dokumen PDF/Gambar** (*Surat Permohonan, Billing SIMPONI, Bukti Bayar, LHU PDF, Lampiran F 7.9*) otomatis tersimpan sebagai **file asli PDF/JPG** di dalam folder Google Drive **`KRYPTON_BRMP_Database_Cloud`** pada 5 subfolder rapi (`01_Surat_Permohonan` s.d. `05_Lampiran_Pengaduan_F79`).
   - **Semua Data Tabel & Rekap Pelayanan** (*Akun Pelanggan, 6 Tahapan Uji, Kaji Ulang F 7.1, Pengaduan F 7.9, Survei IKM*) otomatis tersimpan di Google Spreadsheet **`KRYPTON_Database_Terpusat_BRMP`** (termasuk tab **`Rekap_Pelayanan`** yang berisi tabel ringkasan siap cetak/unduh Excel beserta link klik langsung ke tiap berkas Google Drive).

---

## Cara Menghubungkan Google Drive & Google Sheets (3 Menit — 100% Gratis)

Ikuti panduan lengkap langkah demi langkah di **[`google-cloud/PANDUAN_GOOGLE_DRIVE_SHEETS.md`](./google-cloud/PANDUAN_GOOGLE_DRIVE_SHEETS.md)**:
1. Buka [https://script.google.com](https://script.google.com) → buat proyek baru → tempelkan seluruh kode dari **[`google-cloud/Kode_Google_Apps_Script.gs`](./google-cloud/Kode_Google_Apps_Script.gs)**.
2. Jalankan fungsi **`setupDatabaseAwal`** 1 kali untuk memberi izin akses & membuat folder + spreadsheet otomatis di Google Drive Anda.
3. Klik **Terapkan (Deploy) → Deployment baru → Aplikasi web** (*Jalankan sebagai: Saya*, *Akses: Siapa saja*), lalu salin URL `/exec`.
4. Tempelkan URL `/exec` tersebut ke **[`src/config/cloudConfig.ts`](./src/config/cloudConfig.ts)** lalu `git push origin main`.

---

## Akun Administrator Awal

- **Username:** `admin`
- **Password:** `admin123`  
*(Ubah password melalui menu **Admin → Pelanggan & Akun Admin**).*
