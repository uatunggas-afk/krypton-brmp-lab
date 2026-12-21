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
   *(Untuk mengganti gambar/PDF statis secara permanen bagi seluruh pengunjung, timpa file dengan nama yang sama di folder `public/assets/` lalu `git push` atau unggah langsung di GitHub).*

2. **Database Pelanggan, Pengajuan & Semua Upload Dokumen Pengujian (Surat Permohonan, Billing SIMPONI, Bukti Bayar, LHU PDF):**
   - **Sebelum menghubungkan Supabase:** Tersimpan di penyimpanan lokal browser masing-masing perangkat (**IndexedDB** — hanya terlihat di perangkat/browser tempat data tersebut diinput).
   - **Setelah menghubungkan Supabase (Gratis, Terpusat Online):** Tersimpan di **PostgreSQL & Tabel Berkas Cloud Supabase** (`krypton_users`, `krypton_submissions`, `krypton_complaints`, `krypton_files`), sehingga pengajuan & upload file dari HP/Laptop Pelanggan langsung masuk ke komputer Admin/Bendahara secara *real-time*.

---

## Cara Menghubungkan Database Cloud Supabase (3 Menit — Gratis)

1. Buat akun & proyek baru gratis di [https://supabase.com](https://supabase.com).
2. Buka menu **SQL Editor** di Supabase → salin seluruh isi file [`supabase/schema.sql`](./supabase/schema.sql) → klik **Run**.
3. Buka **Project Settings → API** di Supabase, lalu salin **Project URL** dan **anon public key**.
4. Tempelkan keduanya pada [`src/config/cloudConfig.ts`](./src/config/cloudConfig.ts) (atau isi sebagai Environment Variables `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` di Vercel / GitHub Repository Variables), lalu `git push`.

---

## Akun Administrator Awal

- **Username:** `admin`
- **Password:** `admin123`  
*(Ubah password melalui menu **Admin → Pelanggan & Akun Admin**).*
