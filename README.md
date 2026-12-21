# KRYPTON — Sistem Pengujian Laboratorium BRMP Unggas (Siap Online)

**Konektivitas Registrasi, Informasi & Pelaporan Laboratorium Terpadu Online**  
*Laboratorium Pelayanan Kimia — Balai Perakitan dan Pengujian Unggas dan Aneka Ternak (BRMP Unggas)*  
Terakreditasi KAN SNI ISO/IEC 17025:2017 (**LP-347-IDN**) • Dasar Tarif Resmi: **PP Nomor 28 Tahun 2023**

---

## Fitur Utama

1. **Manajer Aset, Gambar Header & Dokumen ala cPanel (`Admin → Manajer Aset & Website`)**
   - Ubah langsung dari browser tanpa edit kode: **Logo Utama**, **Gambar Background Header/Hero**, **Foto Kartu Laboratorium**, **Sertifikat & Lampiran Akreditasi**, **Struktur Organisasi**, **Poster Pengumuman/IKM** (dengan sakelar *Popup Otomatis Aktif/Nonaktif*), **Buku Panduan PDF**, dan **Template Surat Permohonan**.
   - Unggah **Dokumen Publik Tambahan** (SOP, Brosur Tarif, Pengumuman PDF/Gambar) yang otomatis muncul di bagian unduhan halaman depan.
   - Ubah teks judul header, nama instansi, nama Manajer Teknis penandatangan Kontrak F 7.1, nomor WhatsApp layanan, email, jam operasional, dan peta lokasi.
   - Tersedia juga fitur **Backup & Restore Penuh (.JSON)** untuk seluruh database beserta gambar dan dokumen.

2. **Upload & Manajemen Billing PNBP SIMPONI**
   - Masa aktif 7 hari baru berjalan saat Bendahara menerbitkan Kode & Dokumen Billing resmi (mendukung unggah **PDF, PNG, JPG, JPEG** maupun buat PDF SIMPONI otomatis).
   - Fitur **Ajukan Billing Baru** bagi pelanggan apabila masa aktif 7 hari habis, serta verifikasi bukti bayar & cetak **Kwitansi Lunas PNBP**.

3. **Workflow Pengujian 6-Tahap ISO/IEC 17025 + SLA 14 Hari Kerja**
   - Penerbitan otomatis **Nomor Penerimaan (`LP001/XII/2026`)**, tanda tangan digital **Kontrak F 7.1**, **Survei IKM 9 Unsur** pembuka **LHU PDF Resmi**, serta **Form Pengaduan F 7.9** terintegrasi WhatsApp.

4. **Kalkulator Simulasi Biaya Murni Pilihan Pengguna & Pelacakan Publik**
   - Seluruh parameter pada kalkulator simulasi dimulai dalam keadaan kosong (tidak tercentang) sehingga pelanggan bebas memilih parameter sendiri dengan validasi prasyarat kimia otomatis.

---

## Akun Administrator Awal

- **Username:** `admin`
- **Password:** `admin123`  
*(Segera ubah username dan password melalui menu **Admin → Pelanggan & Akun Admin** setelah login pertama).*
- **Pelanggan:** Mendaftar akun secara mandiri melalui menu **Daftar Pelanggan** di halaman utama.

---

## Cara Menjalankan & Deploy Online

```bash
npm install
npm run dev
npm run build
```

Proyek ini sudah dilengkapi `vercel.json` untuk **Vercel** dan `.github/workflows/deploy-pages.yml` untuk **GitHub Pages**, serta `supabase/schema.sql` apabila ingin menghubungkan database cloud lintas perangkat.
