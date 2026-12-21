/**
 * KONFIGURASI DATABASE CLOUD TERPUSAT — GOOGLE DRIVE & GOOGLE SHEETS
 *
 * Cara Menghubungkan:
 * 1. Ikuti panduan singkat di `google-cloud/PANDUAN_GOOGLE_DRIVE_SHEETS.md`
 *    untuk men-deploy file `google-cloud/Kode_Google_Apps_Script.gs` di akun Google Lab Anda.
 * 2. Tempelkan URL Web App Google Apps Script (berakhiran `/exec`) pada
 *    `GOOGLE_APPS_SCRIPT_URL` di bawah ini (atau isi Environment Variable
 *    `VITE_GOOGLE_APPS_SCRIPT_URL` di GitHub / Vercel).
 * 3. Selama masih kosong (''), aplikasi berjalan dalam mode Penyimpanan Browser Lokal (IndexedDB).
 *    Setelah diisi, seluruh akun pelanggan, data pengajuan, dan semua berkas PDF/Gambar
 *    (Surat Permohonan, Billing SIMPONI, Bukti Bayar, LHU PDF) otomatis tersimpan terpusat
 *    di Google Drive & Google Sheets Lab Anda!
 */
export const CLOUD_CONFIG = {
  GOOGLE_APPS_SCRIPT_URL:
    (import.meta.env.VITE_GOOGLE_APPS_SCRIPT_URL as string | undefined)?.trim() || 'https://script.google.com/macros/s/AKfycbzf63CuAeQDLis7gQt2lnHSuM5YdT4CxzPBgHvuej6tuK-LMC5KyuBc4LZz6a4FZzsn/exec',
};
