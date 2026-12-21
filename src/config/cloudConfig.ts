/**
 * KONFIGURASI DATABASE CLOUD TERPUSAT (SUPABASE POSTGRESQL + STORAGE BERKAS)
 *
 * Mengapa ini penting:
 * - GitHub Pages & Vercel adalah hosting statis (tidak memiliki MySQL/harddisk server seperti cPanel).
 * - Jika URL & ANON KEY di bawah ini masih kosong, aplikasi menyimpan data & berkas upload
 *   di penyimpanan lokal browser masing-masing perangkat (IndexedDB).
 * - Agar data akun pelanggan, pengajuan uji, upload Surat Permohonan, Billing SIMPONI,
 *   Bukti Pembayaran, dan LHU PDF tersimpan TERPUSAT secara online (sinkron antara HP/Laptop
 *   Pelanggan dan Komputer Admin), isi SUPABASE_PROJECT_URL dan SUPABASE_ANON_PUBLIC_KEY
 *   dari proyek gratis https://supabase.com Anda (atau melalui Environment Variables Vercel).
 */
export const CLOUD_CONFIG = {
  SUPABASE_PROJECT_URL: (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '',
  SUPABASE_ANON_PUBLIC_KEY: (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '',
  GOOGLE_SHEETS_WEBHOOK_URL:
    (import.meta.env.VITE_GOOGLE_SHEETS_WEBHOOK_URL as string | undefined)?.trim() || '',
};
