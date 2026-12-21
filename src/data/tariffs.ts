export interface TestParameter {
  code: string;
  name: string;
  price: number;
  accredited: boolean;
  category: 'Proksimat & Energi' | 'Serat & Fraksi Dinding Sel' | 'Mineral & Logam' | 'Rumen, Kecernaan & Lainnya';
  method?: string;
  requires?: string[];
  specialBetnRule?: boolean;
}

// Tarif Resmi Berdasarkan PP Nomor 28 Tahun 2023 — Laboratorium Pelayanan Kimia BRMP Unggas
export const TEST_PARAMETERS: TestParameter[] = [
  // === 21 PARAMETER TERAKREDITASI (ISO/IEC 17025:2017 LP-347-IDN) ===
  { code: 'Air', name: 'Air', price: 20000, accredited: true, category: 'Proksimat & Energi', method: 'SNI 01-2891-1992 (Gravimetri)' },
  { code: 'PK', name: 'Protein Kasar', price: 75000, accredited: true, category: 'Proksimat & Energi', method: 'AOAC (Kjeldahl)' },
  { code: 'LK', name: 'Lemak Kasar', price: 60000, accredited: true, category: 'Proksimat & Energi', method: 'SNI 01-2891-1992 (Soxhlet)' },
  { code: 'EK', name: 'Energi Kasar', price: 40000, accredited: true, category: 'Proksimat & Energi', method: 'Bomb Calorimeter' },
  { code: 'SK', name: 'Serat Kasar', price: 50000, accredited: true, category: 'Proksimat & Energi', method: 'SNI 01-2891-1992' },
  { code: 'Abu', name: 'Abu', price: 25000, accredited: true, category: 'Proksimat & Energi', method: 'SNI 01-2891-1992 (Gravimetri)' },
  { code: 'Ca', name: 'Kalsium (Ca)', price: 75000, accredited: true, category: 'Mineral & Logam', method: 'AAS', requires: ['Abu'] },
  { code: 'P', name: 'Fosfor (P)', price: 75000, accredited: true, category: 'Mineral & Logam', method: 'Spektrofotometri UV-Vis', requires: ['Abu'] },
  { code: 'SDN', name: 'Serat Deterjen Netral (SDN)', price: 60000, accredited: true, category: 'Serat & Fraksi Dinding Sel', method: 'Van Soest' },
  { code: 'SDA', name: 'Serat Deterjen Asam (SDA)', price: 60000, accredited: true, category: 'Serat & Fraksi Dinding Sel', method: 'Van Soest' },
  { code: 'Selulosa', name: 'Selulosa', price: 40000, accredited: true, category: 'Serat & Fraksi Dinding Sel', method: 'Van Soest', requires: ['SDA'] },
  { code: 'Lignin', name: 'Lignin', price: 45000, accredited: true, category: 'Serat & Fraksi Dinding Sel', method: 'Van Soest', requires: ['SDA', 'Selulosa'] },
  { code: 'KCBK & KCBO', name: 'Kecernaan Bahan Kering (KCBK) & Kecernaan Bahan Organik (KCBO)', price: 105000, accredited: true, category: 'Rumen, Kecernaan & Lainnya', method: 'In Vitro Tilley & Terry' },
  { code: 'Mg', name: 'Magnesium (Mg)', price: 75000, accredited: true, category: 'Mineral & Logam', method: 'AAS', requires: ['Abu'] },
  { code: 'K', name: 'Kalium (K)', price: 75000, accredited: true, category: 'Mineral & Logam', method: 'AAS', requires: ['Abu'] },
  { code: 'Na', name: 'Natrium (Na)', price: 75000, accredited: true, category: 'Mineral & Logam', method: 'AAS', requires: ['Abu'] },
  { code: 'Cu', name: 'Tembaga (Cu)', price: 75000, accredited: true, category: 'Mineral & Logam', method: 'AAS' },
  { code: 'Fe', name: 'Besi (Fe)', price: 75000, accredited: true, category: 'Mineral & Logam', method: 'AAS' },
  { code: 'Mn', name: 'Mangan (Mn)', price: 75000, accredited: true, category: 'Mineral & Logam', method: 'AAS' },
  { code: 'Zn', name: 'Seng (Zn)', price: 75000, accredited: true, category: 'Mineral & Logam', method: 'AAS' },
  { code: 'VFA', name: 'Volatil Fatty Acid (VFA)', price: 150000, accredited: true, category: 'Rumen, Kecernaan & Lainnya', method: 'Kromatografi Gas / Destilasi Uap' },

  // === 10 PARAMETER DI LUAR LINGKUP AKREDITASI ===
  { code: 'AIA', name: 'Acid Insoluble Ash (AIA)', price: 75000, accredited: false, category: 'Mineral & Logam', method: 'Gravimetri Asam' },
  { code: 'NaCl', name: 'NaCl', price: 75000, accredited: false, category: 'Mineral & Logam', method: 'Titrimetri Mohr' },
  { code: 'C Organik', name: 'C Organik', price: 75000, accredited: false, category: 'Rumen, Kecernaan & Lainnya', method: 'Walkley & Black' },
  { code: 'Sulfur', name: 'Sulfur', price: 75000, accredited: false, category: 'Mineral & Logam', method: 'Spektrofotometri' },
  { code: 'Asam Amino', name: 'Asam Amino', price: 500000, accredited: false, category: 'Rumen, Kecernaan & Lainnya', method: 'HPLC' },
  { code: 'pH', name: 'pH', price: 25000, accredited: false, category: 'Rumen, Kecernaan & Lainnya', method: 'Elektrometri pH Meter' },
  { code: 'Karbon', name: 'Karbon', price: 50000, accredited: false, category: 'Rumen, Kecernaan & Lainnya', method: 'Gravimetri / Pembakaran' },
  { code: 'Hemiselulosa', name: 'Hemiselulosa', price: 40000, accredited: false, category: 'Serat & Fraksi Dinding Sel', method: 'Kalkulasi SDN - SDA', requires: ['SDA', 'SDN'] },
  { code: 'BETN/TDN', name: 'BETN/TDN', price: 30000, accredited: false, category: 'Proksimat & Energi', method: 'Kalkulasi Proksimat Lengkap', specialBetnRule: true },
  { code: 'Amonia (NH3)', name: 'Amonia (NH3)', price: 40000, accredited: false, category: 'Rumen, Kecernaan & Lainnya', method: 'Mikrodifusi Conway' },
];

export const PARAM_BY_CODE: Record<string, TestParameter> = Object.fromEntries(
  TEST_PARAMETERS.map((p) => [p.code, p])
);

export const BETN_PREREQUISITES = ['Air', 'PK', 'LK', 'EK', 'SK', 'Abu'];

export interface ParameterPreset {
  id: string;
  label: string;
  description: string;
  codes: string[];
}

export const PARAMETER_PRESETS: ParameterPreset[] = [
  {
    id: 'proksimat',
    label: 'Paket Proksimat Lengkap + BETN/TDN',
    description: 'Air, Protein Kasar, Lemak Kasar, Energi Kasar, Serat Kasar, Abu + BETN/TDN',
    codes: ['Air', 'PK', 'LK', 'EK', 'SK', 'Abu', 'BETN/TDN'],
  },
  {
    id: 'proksimat-mineral',
    label: 'Paket Pakan Unggas (Proksimat + Ca & P)',
    description: 'Analisis standar mutu pakan unggas komplit (Air, PK, LK, SK, Abu, Ca, P)',
    codes: ['Air', 'PK', 'LK', 'SK', 'Abu', 'Ca', 'P'],
  },
  {
    id: 'van-soest',
    label: 'Paket Fraksi Serat Van Soest Lengkap',
    description: 'SDN, SDA, Selulosa, Lignin, dan Hemiselulosa untuk hijauan/bahan berserat',
    codes: ['SDN', 'SDA', 'Selulosa', 'Lignin', 'Hemiselulosa'],
  },
  {
    id: 'rumen',
    label: 'Paket Cairan Rumen & Kecernaan',
    description: 'pH, Amonia (NH3), VFA, serta KCBK & KCBO',
    codes: ['pH', 'Amonia (NH3)', 'VFA', 'KCBK & KCBO'],
  },
];

// Grid resmi dokumen F 7.1 Kaji Ulang Permintaan, Tender & Kontrak (3 kolom x 5 baris)
export const KONTRAK_F71_GRID: { label: string; code?: string; isOther?: boolean }[][] = [
  [
    { label: 'Air', code: 'Air' },
    { label: 'Protein Kasar', code: 'PK' },
    { label: 'Lemak Kasar', code: 'LK' },
  ],
  [
    { label: 'Energi Kasar', code: 'EK' },
    { label: 'Serat Kasar', code: 'SK' },
    { label: 'Abu', code: 'Abu' },
  ],
  [
    { label: 'Ca', code: 'Ca' },
    { label: 'P', code: 'P' },
    { label: 'Serat Deterjen Netral (SDN)', code: 'SDN' },
  ],
  [
    { label: 'Serat Deterjen Asam (SDA)', code: 'SDA' },
    { label: 'Selulosa', code: 'Selulosa' },
    { label: 'Lignin', code: 'Lignin' },
  ],
  [
    { label: 'KCBK & KCBO', code: 'KCBK & KCBO' },
    { label: 'VFA', code: 'VFA' },
    { label: 'Lainnya', isOther: true },
  ],
];

export const F71_GRID_CODES = new Set(
  KONTRAK_F71_GRID.flat()
    .map((item) => item.code)
    .filter((c): c is string => Boolean(c))
);

export function isLiquidSample(kondisiContoh: string, satuan: string): boolean {
  const k = kondisiContoh.toLowerCase();
  const s = satuan.toLowerCase();
  return k.includes('cair') || s === 'ml' || s === 'liter';
}

export function canSelectBetn(selectedCodes: string[], isLiquid: boolean): boolean {
  if (isLiquid) return true;
  return BETN_PREREQUISITES.every((req) => selectedCodes.includes(req));
}

export function toggleParameterWithDependencies(
  currentCodes: string[],
  code: string,
  isLiquid: boolean
): { nextCodes: string[]; message?: string } {
  const set = new Set(currentCodes);
  const isChecking = !set.has(code);

  if (isChecking) {
    if (code === 'BETN/TDN' && !canSelectBetn(Array.from(set), isLiquid)) {
      return {
        nextCodes: currentCodes,
        message: 'Parameter BETN/TDN pada sampel padat membutuhkan Air, Protein Kasar, Lemak Kasar, Energi Kasar, Serat Kasar, dan Abu.',
      };
    }
    const added: string[] = [];
    const ensure = (c: string, visited = new Set<string>()) => {
      if (visited.has(c)) return;
      visited.add(c);
      set.add(c);
      const param = PARAM_BY_CODE[c];
      if (param?.requires) {
        for (const req of param.requires) {
          if (!set.has(req)) {
            added.push(PARAM_BY_CODE[req]?.name || req);
          }
          ensure(req, visited);
        }
      }
    };
    ensure(code);
    const message =
      added.length > 0
        ? `Parameter "${PARAM_BY_CODE[code]?.name}" wajib disertai: ${added.join(', ')} (otomatis ikut dipilih).`
        : undefined;
    return { nextCodes: Array.from(set), message };
  } else {
    const removed: string[] = [];
    const uncheckCascade = (c: string, visited = new Set<string>()) => {
      if (visited.has(c)) return;
      visited.add(c);
      set.delete(c);
      for (const p of TEST_PARAMETERS) {
        if (p.requires?.includes(c) && set.has(p.code)) {
          removed.push(p.name);
          uncheckCascade(p.code, visited);
        }
      }
    };
    uncheckCascade(code);

    if (!isLiquid && set.has('BETN/TDN') && !canSelectBetn(Array.from(set), false)) {
      set.delete('BETN/TDN');
      removed.push('BETN/TDN');
    }

    const message =
      removed.length > 0
        ? `Melepas "${PARAM_BY_CODE[code]?.name}" ikut melepas otomatis parameter turunannya: ${removed.join(', ')}.`
        : undefined;
    return { nextCodes: Array.from(set), message };
  }
}

export function calculateParametersTotal(codes: string[], sampleCount: number): {
  perSample: number;
  grandTotal: number;
  labels: string[];
} {
  let perSample = 0;
  const labels: string[] = [];
  for (const c of codes) {
    const p = PARAM_BY_CODE[c];
    if (p) {
      perSample += p.price;
      labels.push(p.accredited ? `${p.name} (Terakreditasi)` : p.name);
    }
  }
  const qty = Math.max(1, Math.floor(sampleCount || 1));
  return {
    perSample,
    grandTotal: perSample * qty,
    labels,
  };
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

// 9 Unsur Survei Kepuasan Masyarakat (IKM) sesuai PermenPAN-RB Nomor 14 Tahun 2017
export const IKM_QUESTIONS = [
  { id: 'u1', code: 'U1', label: 'Kesesuaian persyaratan pelayanan pengujian dengan jenis pelayanannya' },
  { id: 'u2', code: 'U2', label: 'Kemudahan prosedur pendaftaran, upload billing, dan alur pelayanan di KRYPTON' },
  { id: 'u3', code: 'U3', label: 'Ketepatan waktu penyelesaian pengujian (SLA 14 Hari Kerja)' },
  { id: 'u4', code: 'U4', label: 'Kewajaran dan transparansi biaya/tarif pengujian sesuai PP No. 28 Tahun 2023' },
  { id: 'u5', code: 'U5', label: 'Kesesuaian produk Laporan Hasil Uji (LHU) dengan standar spesifikasi' },
  { id: 'u6', code: 'U6', label: 'Kompetensi dan kemampuan petugas/analis laboratorium dalam pelayanan' },
  { id: 'u7', code: 'U7', label: 'Perilaku petugas terkait kesopanan dan keramahan dalam melayani pelanggan' },
  { id: 'u8', code: 'U8', label: 'Kualitas sarana, prasarana, dan sistem informasi laboratorium online' },
  { id: 'u9', code: 'U9', label: 'Penanganan pengaduan, saran, dan masukan pelanggan (Form F 7.9 & Layanan WA)' },
];
