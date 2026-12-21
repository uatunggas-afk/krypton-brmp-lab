import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Info, Loader2, AlertCircle, X, Download } from 'lucide-react';
import type {
  ComplaintF79,
  ResolvedAssetUrls,
  SiteConfig,
  StoredFileMeta,
  Submission,
  UserAccount,
} from './types';
import {
  DEFAULT_ASSET_URLS,
  type KryptonDatabaseState,
  exportFullBackupJson,
  getSavedSessionUserId,
  importFullBackupJson,
  loadDatabaseState,
  resolveSiteAssetUrls,
  saveDatabaseState,
  setSavedSessionUserId,
  subscribeDbChanges,
} from './lib/db';
import { LandingPage } from './components/LandingPage';
import { AuthPages } from './components/AuthPages';
import { CustomerPortal } from './components/CustomerPortal';
import { AdminPortal } from './components/AdminPortal';
import { FilePreviewModal } from './components/FilePreviewModal';
import { OfficialDocumentsModal, type OfficialDocMode } from './components/OfficialDocumentsModal';

type ViewRoute = 'landing' | 'login' | 'register' | 'portal';

interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'info' | 'error';
}

export const App: React.FC = () => {
  const [db, setDb] = useState<KryptonDatabaseState | null>(null);
  const [assets, setAssets] = useState<ResolvedAssetUrls>(DEFAULT_ASSET_URLS);
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => getSavedSessionUserId());
  const [route, setRoute] = useState<ViewRoute>(() => (getSavedSessionUserId() ? 'portal' : 'landing'));
  const [pendingInitParams, setPendingInitParams] = useState<{ codes: string[]; qty: number } | null>(null);

  // Global Document & File Viewers
  const [previewFile, setPreviewFile] = useState<{ file: StoredFileMeta; title?: string } | null>(null);
  const [staticUrlPreview, setStaticUrlPreview] = useState<{
    url: string;
    title: string;
    kind: 'image' | 'pdf';
  } | null>(null);
  const [officialDoc, setOfficialDoc] = useState<OfficialDocMode | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const refreshFromStorage = useCallback(async () => {
    const loaded = await loadDatabaseState();
    const resolved = await resolveSiteAssetUrls(loaded.siteConfig);
    setDb(loaded);
    setAssets(resolved);
  }, []);

  useEffect(() => {
    refreshFromStorage();
    const unsub = subscribeDbChanges(() => {
      refreshFromStorage();
    });
    return unsub;
  }, [refreshFromStorage]);

  if (!db) {
    return (
      <div className="min-h-screen bg-teal-900 flex flex-col items-center justify-center text-white gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-emerald-300" />
        <div className="text-sm font-bold tracking-wide">Memuat Sistem Pelayanan Laboratorium...</div>
      </div>
    );
  }

  const currentUser: UserAccount | null =
    db.users.find((u) => u.id === currentUserId) || null;

  const commitDb = async (next: KryptonDatabaseState) => {
    setDb(next);
    const resolved = await resolveSiteAssetUrls(next.siteConfig);
    setAssets(resolved);
    await saveDatabaseState(next);
  };

  const handleLoginSuccess = (user: UserAccount) => {
    setCurrentUserId(user.id);
    setSavedSessionUserId(user.id);
    setRoute('portal');
    notify(`Selamat datang, ${user.namaLengkap}!`, 'success');
  };

  const handleRegisterUser = async (newUserInput: Omit<UserAccount, 'id' | 'createdAt' | 'role'>) => {
    const newUser: UserAccount = {
      ...newUserInput,
      id: `USR_${Date.now()}`,
      role: 'pelanggan',
      createdAt: new Date().toISOString(),
    };
    const nextDb: KryptonDatabaseState = {
      ...db,
      users: [...db.users, newUser],
    };
    await commitDb(nextDb);
    handleLoginSuccess(newUser);
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    setSavedSessionUserId(null);
    setRoute('landing');
    notify('Anda telah keluar dari sesi.', 'info');
  };

  const handleCreateSubmission = async (sub: Submission) => {
    await commitDb({
      ...db,
      submissions: [sub, ...db.submissions],
    });
  };

  const handleUpdateSubmission = async (updated: Submission) => {
    await commitDb({
      ...db,
      submissions: db.submissions.map((s) => (s.id === updated.id ? updated : s)),
    });
  };

  const handleDeleteSubmission = async (id: string) => {
    await commitDb({
      ...db,
      submissions: db.submissions.filter((s) => s.id !== id),
      complaints: db.complaints.filter((c) => c.submissionId !== id),
    });
  };

  const handleCreateComplaint = async (complaint: ComplaintF79, updatedSub: Submission) => {
    await commitDb({
      ...db,
      submissions: db.submissions.map((s) => (s.id === updatedSub.id ? updatedSub : s)),
      complaints: [complaint, ...db.complaints],
    });
  };

  const handleUpdateComplaint = async (updated: ComplaintF79) => {
    await commitDb({
      ...db,
      complaints: db.complaints.map((c) => (c.id === updated.id ? updated : c)),
    });
  };

  const handleUpdateUserProfile = async (updatedUser: UserAccount) => {
    await commitDb({
      ...db,
      users: db.users.map((u) => (u.id === updatedUser.id ? updatedUser : u)),
    });
  };

  const handleDeleteCustomerUser = async (userId: string) => {
    await commitDb({
      ...db,
      users: db.users.filter((u) => u.id !== userId),
    });
    notify('Akun pelanggan berhasil dihapus.', 'info');
  };

  const handleUpdateSiteConfig = async (nextConfig: SiteConfig) => {
    await commitDb({
      ...db,
      siteConfig: nextConfig,
    });
  };

  const handleExportBackup = async () => {
    try {
      const json = await exportFullBackupJson(db);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Backup_${db.siteConfig.appName}_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify('Backup penuh (database + gambar + dokumen) berhasil diunduh!', 'success');
    } catch {
      notify('Gagal mengekspor file backup.', 'error');
    }
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const restored = await importFullBackupJson(text);
      const resolved = await resolveSiteAssetUrls(restored.siteConfig);
      setDb(restored);
      setAssets(resolved);
      notify('Seluruh data, gambar, dan dokumen berhasil dipulihkan!', 'success');
    } catch {
      notify('File backup tidak valid atau rusak.', 'error');
    }
  };

  const handleStartSubmissionFromLanding = (codes: string[], qty: number) => {
    setPendingInitParams({ codes, qty });
    if (currentUser && currentUser.role === 'pelanggan') {
      setRoute('portal');
    } else {
      setRoute('login');
      notify('Silakan masuk atau daftar sebagai Pelanggan untuk melanjutkan pengajuan.', 'info');
    }
  };

  return (
    <>
      {route === 'landing' && (
        <LandingPage
          submissions={db.submissions}
          currentUser={currentUser}
          siteConfig={db.siteConfig}
          assets={assets}
          onPreviewFile={(file, title) => setPreviewFile({ file, title })}
          onNavigateAuth={(mode) => setRoute(mode)}
          onOpenDashboard={() => setRoute('portal')}
          onStartSubmissionWithParams={handleStartSubmissionFromLanding}
        />
      )}

      {(route === 'login' || route === 'register') && (
        <AuthPages
          initialMode={route}
          users={db.users}
          siteConfig={db.siteConfig}
          assets={assets}
          onLoginSuccess={handleLoginSuccess}
          onRegisterUser={handleRegisterUser}
          onBackHome={() => setRoute('landing')}
        />
      )}

      {route === 'portal' && currentUser?.role === 'pelanggan' && (
        <CustomerPortal
          user={currentUser}
          siteConfig={db.siteConfig}
          assets={assets}
          submissions={db.submissions}
          complaints={db.complaints}
          pendingInitParams={pendingInitParams}
          onClearPendingInitParams={() => setPendingInitParams(null)}
          onCreateSubmission={handleCreateSubmission}
          onUpdateSubmission={handleUpdateSubmission}
          onCreateComplaint={handleCreateComplaint}
          onUpdateUserProfile={handleUpdateUserProfile}
          onPreviewFile={(file, title) => setPreviewFile({ file, title })}
          onOpenOfficialDoc={(doc) => setOfficialDoc(doc)}
          onBackLanding={() => setRoute('landing')}
          onLogout={handleLogout}
          onNotify={notify}
        />
      )}

      {route === 'portal' && currentUser?.role === 'admin' && (
        <AdminPortal
          adminUser={currentUser}
          users={db.users}
          submissions={db.submissions}
          complaints={db.complaints}
          siteConfig={db.siteConfig}
          assets={assets}
          onUpdateSiteConfig={handleUpdateSiteConfig}
          onUpdateAdminAccount={handleUpdateUserProfile}
          onDeleteCustomerUser={handleDeleteCustomerUser}
          onUpdateSubmission={handleUpdateSubmission}
          onDeleteSubmission={handleDeleteSubmission}
          onUpdateComplaint={handleUpdateComplaint}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onPreviewFile={(file, title) => setPreviewFile({ file, title })}
          onPreviewUrl={(url, title, kind) => setStaticUrlPreview({ url, title, kind })}
          onOpenOfficialDoc={(doc) => setOfficialDoc(doc)}
          onBackLanding={() => setRoute('landing')}
          onLogout={handleLogout}
          onNotify={notify}
        />
      )}

      {route === 'portal' && !currentUser && (
        <AuthPages
          initialMode="login"
          users={db.users}
          siteConfig={db.siteConfig}
          assets={assets}
          onLoginSuccess={handleLoginSuccess}
          onRegisterUser={handleRegisterUser}
          onBackHome={() => setRoute('landing')}
        />
      )}

      {/* Global File Previewer for Uploaded IndexedDB/Cloud Files */}
      <FilePreviewModal
        file={previewFile?.file || null}
        title={previewFile?.title}
        onClose={() => setPreviewFile(null)}
      />

      {/* Global Previewer for Default Static Assets */}
      {staticUrlPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs">
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
              <h3 className="text-sm font-bold text-slate-800">{staticUrlPreview.title}</h3>
              <div className="flex items-center gap-2">
                <a
                  href={staticUrlPreview.url}
                  download
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  <Download className="h-3.5 w-3.5" /> Unduh
                </a>
                <button
                  type="button"
                  onClick={() => setStaticUrlPreview(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 p-4 flex items-center justify-center min-h-[55vh]">
              {staticUrlPreview.kind === 'image' ? (
                <img
                  src={staticUrlPreview.url}
                  alt={staticUrlPreview.title}
                  className="max-h-[72vh] object-contain rounded-xl bg-white shadow-md"
                />
              ) : (
                <iframe
                  src={staticUrlPreview.url}
                  title={staticUrlPreview.title}
                  className="h-[72vh] w-full rounded-xl border border-slate-300 bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Global Official Printable Documents */}
      <OfficialDocumentsModal
        doc={officialDoc}
        siteConfig={db.siteConfig}
        assets={assets}
        onClose={() => setOfficialDoc(null)}
        onCopyText={(text, label) => {
          navigator.clipboard?.writeText(text);
          notify(`${label} berhasil disalin!`, 'info');
        }}
      />

      {/* Toast Notifications */}
      <div className="no-print fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 text-xs font-bold text-white shadow-xl transition ${
              t.type === 'error'
                ? 'bg-rose-600'
                : t.type === 'info'
                ? 'bg-slate-800'
                : 'bg-teal-800'
            }`}
          >
            {t.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : t.type === 'info' ? (
              <Info className="h-4 w-4 shrink-0 text-teal-300" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
            )}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </>
  );
};

export default App;
