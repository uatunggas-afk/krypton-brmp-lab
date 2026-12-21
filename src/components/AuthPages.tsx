import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  AtSign,
  Briefcase,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  User,
} from 'lucide-react';
import type { UserAccount } from '../types';
import { isCloudSyncConfigured } from '../lib/db';

interface AuthPagesProps {
  initialMode: 'login' | 'register';
  users: UserAccount[];
  onRefreshUsers?: () => Promise<UserAccount[]>;
  onLoginSuccess: (user: UserAccount) => void;
  onRegisterUser: (newUser: Omit<UserAccount, 'id' | 'createdAt' | 'role'>) => void;
  onBackHome: () => void;
}

export const AuthPages: React.FC<AuthPagesProps> = ({
  initialMode,
  users,
  onRefreshUsers,
  onLoginSuccess,
  onRegisterUser,
  onBackHome,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [namaLengkap, setNamaLengkap] = useState('');
  const [instansi, setInstansi] = useState('');
  const [pekerjaan, setPekerjaan] = useState('');
  const [email, setEmail] = useState('');
  const [noHp, setNoHp] = useState('');
  const [alamat, setAlamat] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');

  const usernameTaken = useMemo(() => {
    const clean = regUsername.trim().toLowerCase();
    if (!clean) return false;
    return users.some((u) => u.username.toLowerCase() === clean);
  }, [regUsername, users]);

  const completionPct = useMemo(() => {
    const fields = [namaLengkap, instansi, pekerjaan, email, noHp, alamat, regUsername, regPassword, regConfirm];
    const filled = fields.filter((f) => f.trim().length > 0).length;
    return Math.round((filled / fields.length) * 100);
  }, [namaLengkap, instansi, pekerjaan, email, noHp, alamat, regUsername, regPassword, regConfirm]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const matchAccount = (list: UserAccount[]) =>
      list.find(
        (acc) =>
          (acc.username.toLowerCase() === loginUsername.trim().toLowerCase() ||
            acc.email.toLowerCase() === loginUsername.trim().toLowerCase()) &&
          acc.password === loginPassword
      );

    let u = matchAccount(users);
    if (!u && isCloudSyncConfigured() && onRefreshUsers) {
      const freshUsers = await onRefreshUsers();
      u = matchAccount(freshUsers);
    }
    if (!u) {
      setError('Username atau Password salah. Jika belum memiliki akun pelanggan, silakan pilih tab Daftar Pelanggan Baru.');
      return;
    }
    onLoginSuccess(u);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (usernameTaken) {
      setError('Username sudah digunakan, silakan pilih username lain.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Password minimal terdiri dari 6 karakter.');
      return;
    }
    if (regPassword !== regConfirm) {
      setError('Konfirmasi password belum sama dengan password.');
      return;
    }
    onRegisterUser({
      username: regUsername.trim(),
      password: regPassword,
      namaLengkap: namaLengkap.trim(),
      instansi: instansi.trim(),
      pekerjaan: pekerjaan.trim(),
      email: email.trim(),
      noHp: noHp.trim(),
      alamat: alamat.trim(),
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-900 via-teal-800 to-slate-900 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 bg-gradient-to-br from-teal-800 to-teal-950 p-7 sm:p-9 text-white flex flex-col justify-between">
          <div>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-200 hover:text-white mb-6 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" /> Kembali ke Beranda
            </button>

            <div className="flex items-center gap-3 mb-5">
              <img
                src="./assets/img/logo.png"
                alt="Logo BRMP"
                className="h-12 w-12 rounded-2xl bg-white p-1.5 object-contain shadow-xs"
              />
              <div>
                <h1 className="text-2xl font-extrabold tracking-wide">KRYPTON</h1>
                <p className="text-xs text-teal-200">Laboratorium Pelayanan Kimia BRMP</p>
              </div>
            </div>

            <h2 className="text-lg font-bold leading-snug mb-3">
              Konektivitas Registrasi, Informasi & Pelaporan Laboratorium Terpadu Online
            </h2>
            <p className="text-xs text-teal-100/85 leading-relaxed mb-6">
              Kelola permohonan pengujian sampel, kontrak digital F 7.1, tagihan Billing PNBP SIMPONI, hingga pengunduhan LHU PDF terakreditasi KAN LP-347-IDN.
            </p>

            <div className="space-y-2.5 text-xs">
              {[
                'Kalkulasi Tarif Resmi PP No. 28 Tahun 2023',
                'Penerbitan & Unduh Billing SIMPONI (7 Hari)',
                'Tracking 6 Tahapan Sampel & SLA 14 Hari Kerja',
                'Survei Kepuasan (IKM), Unduh LHU & Form F 7.9',
              ].map((feat) => (
                <div key={feat} className="flex items-center gap-2.5 rounded-xl bg-white/10 px-3.5 py-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-white/15 text-[11px] text-teal-300">
            © {new Date().getFullYear()} Balai Perakitan dan Pengujian Unggas dan Aneka Ternak
          </div>
        </div>

        <div className="lg:col-span-7 p-6 sm:p-9 max-h-[92vh] overflow-y-auto">
          <div className="flex gap-2 rounded-xl bg-slate-100 p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                mode === 'login' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                mode === 'register' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Daftar Pelanggan Baru
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <div>
              <h3 className="text-xl font-extrabold text-slate-900 mb-1">Masuk ke Portal Layanan</h3>
              <p className="text-xs text-slate-500 mb-6">
                Silakan masuk menggunakan username atau email akun Anda yang terdaftar.
              </p>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Username atau Email
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                      placeholder="Masukkan username atau email"
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                  <div className="relative">
                    <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type={showPwd ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Masukkan password"
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-10 text-sm focus:border-teal-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd(!showPwd)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-teal-700 py-3 text-sm font-bold text-white shadow-md hover:bg-teal-800 transition cursor-pointer"
                >
                  Masuk Sekarang
                </button>
              </form>

              <p className="mt-6 text-center text-xs text-slate-500">
                Belum punya akun pelanggan?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className="font-bold text-teal-700 hover:underline cursor-pointer"
                >
                  Daftar akun baru di sini
                </button>
              </p>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-xl font-extrabold text-slate-900">Daftar Akun Pelanggan</h3>
                <span className="text-xs font-bold text-teal-700">{completionPct}% Lengkap</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden mb-4">
                <div
                  className="h-full bg-teal-600 transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>

              <form onSubmit={handleRegister} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div className="sm:col-span-2">
                  <label className="font-semibold text-slate-700 mb-1 block">Nama Lengkap & Gelar</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={namaLengkap}
                      onChange={(e) => setNamaLengkap(e.target.value)}
                      placeholder="Masukkan nama lengkap beserta gelar"
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-xs focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 mb-1 block">Instansi / Perusahaan / Kampus</label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={instansi}
                      onChange={(e) => setInstansi(e.target.value)}
                      placeholder="Nama Instansi / PT / Universitas"
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-xs focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 mb-1 block">Pekerjaan / Jabatan</label>
                  <div className="relative">
                    <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={pekerjaan}
                      onChange={(e) => setPekerjaan(e.target.value)}
                      placeholder="Dosen / Peneliti / Mahasiswa / Swasta"
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-xs focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 mb-1 block">Email Aktif</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-xs focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 mb-1 block">Nomor WhatsApp / HP</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="tel"
                      required
                      value={noHp}
                      onChange={(e) => setNoHp(e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-xs focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="font-semibold text-slate-700 mb-1 block">Alamat Lengkap Instansi / Domisili</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={alamat}
                      onChange={(e) => setAlamat(e.target.value)}
                      placeholder="Jalan, Kecamatan, Kota/Kabupaten, Provinsi"
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-xs focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="font-semibold text-slate-700 mb-1 block">Username Akun</label>
                  <div className="relative">
                    <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={regUsername}
                      onChange={(e) => setRegUsername(e.target.value.replace(/\s+/g, ''))}
                      placeholder="Buat username tanpa spasi"
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-xs focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  {regUsername && (
                    <span
                      className={`mt-1 block text-[11px] font-semibold ${
                        usernameTaken ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {usernameTaken ? '✕ Username sudah terdaftar' : '✓ Username tersedia'}
                    </span>
                  )}
                </div>

                <div>
                  <label className="font-semibold text-slate-700 mb-1 block">Password (Min. 6 Karakter)</label>
                  <input
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Buat password"
                    className="w-full rounded-xl border border-slate-300 py-2.5 px-3 text-xs focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 mb-1 block">Konfirmasi Password</label>
                  <input
                    type="password"
                    required
                    value={regConfirm}
                    onChange={(e) => setRegConfirm(e.target.value)}
                    placeholder="Ulangi password"
                    className="w-full rounded-xl border border-slate-300 py-2.5 px-3 text-xs focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2 pt-2">
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-teal-700 py-3 text-sm font-bold text-white shadow-md hover:bg-teal-800 transition cursor-pointer"
                  >
                    Buat Akun & Masuk ke Portal Pelanggan
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
