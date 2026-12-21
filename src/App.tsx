import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Info, Loader2, AlertCircle } from 'lucide-react';
import type { ComplaintF79, StoredFileMeta, Submission, UserAccount } from './types';
import {
  type KryptonDatabaseState,
  deleteSubmissionRecord,
  deleteUserRecord,
  getSavedSessionUserId,
  hasPendingCloudWrites,
  isCloudSyncConfigured,
  loadDatabaseState,
  setSavedSessionUserId,
  subscribeDbChanges,
  upsertComplaintRecord,
  upsertSubmissionRecord,
  upsertUserRecord,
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
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => getSavedSessionUserId());
  const [route, setRoute] = useState<ViewRoute>(() => (getSavedSessionUserId() ? 'portal' : 'landing'));
  const [pendingInitParams, setPendingInitParams] = useState<{ codes: string[]; qty: number } | null>(null);

  const [previewFile, setPreviewFile] = useState<{ file: StoredFileMeta; title?: string } | null>(null);
  const [officialDoc, setOfficialDoc] = useState<OfficialDocMode | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const refreshFromStorage = useCallback(async (background = false) => {
    if (background && hasPendingCloudWrites()) return;
    const loaded = await loadDatabaseState();
    setDb(loaded);
  }, []);

  useEffect(() => {
    refreshFromStorage(false);
    const unsub = subscribeDbChanges(() => {
      refreshFromStorage(true);
    });

    const onVis = () => {
      if (document.visibilityState === 'visible') {
        refreshFromStorage(true);
      }
    };
    document.addEventListener('visibilitychange', onVis);

    let timer: ReturnType<typeof setInterval> | null = null;
    if (isCloudSyncConfigured()) {
      timer = setInterval(() => refreshFromStorage(true), 15000);
    }

    return () => {
      unsub();
      document.removeEventListener('visibilitychange', onVis);
      if (timer) clearInterval(timer);
    };
  }, [refreshFromStorage]);

  if (!db) {
    return (
      <div className="min-h-screen bg-teal-900 flex flex-col items-center justify-center text-white gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-emerald-300" />
        <div className="text-sm font-bold tracking-wide">Memuat Sistem Pelayanan Laboratorium KRYPTON...</div>
      </div>
    );
  }

  const currentUser: UserAccount | null =
    db.users.find((u) => u.id === currentUserId) || null;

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
    const next = await upsertUserRecord(newUser, db);
    setDb(next);
    handleLoginSuccess(newUser);
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    setSavedSessionUserId(null);
    setRoute('landing');
    notify('Anda telah keluar dari sesi.', 'info');
  };

  const handleCreateSubmission = async (sub: Submission) => {
    const next = await upsertSubmissionRecord(sub, db);
    setDb(next);
  };

  const handleUpdateSubmission = async (updated: Submission) => {
    const next = await upsertSubmissionRecord(updated, db);
    setDb(next);
  };

  const handleDeleteSubmission = async (id: string) => {
    const next = await deleteSubmissionRecord(id, db);
    setDb(next);
  };

  const handleCreateComplaint = async (complaint: ComplaintF79, updatedSub: Submission) => {
    const next = await upsertComplaintRecord(complaint, db, updatedSub);
    setDb(next);
  };

  const handleUpdateComplaint = async (updated: ComplaintF79) => {
    const next = await upsertComplaintRecord(updated, db);
    setDb(next);
  };

  const handleUpdateUserProfile = async (updatedUser: UserAccount) => {
    const next = await upsertUserRecord(updatedUser, db);
    setDb(next);
  };

  const handleDeleteCustomerUser = async (userId: string) => {
    const next = await deleteUserRecord(userId, db);
    setDb(next);
    notify('Akun pelanggan berhasil dihapus.', 'info');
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
          onNavigateAuth={(mode) => setRoute(mode)}
          onOpenDashboard={() => setRoute('portal')}
          onStartSubmissionWithParams={handleStartSubmissionFromLanding}
        />
      )}

      {(route === 'login' || route === 'register') && (
        <AuthPages
          initialMode={route}
          users={db.users}
          onRefreshUsers={async () => {
            const loaded = await loadDatabaseState();
            setDb(loaded);
            return loaded.users;
          }}
          onLoginSuccess={handleLoginSuccess}
          onRegisterUser={handleRegisterUser}
          onBackHome={() => setRoute('landing')}
        />
      )}

      {route === 'portal' && currentUser?.role === 'pelanggan' && (
        <CustomerPortal
          user={currentUser}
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
          cloudMeta={db.cloudMeta}
          onRefreshCloud={async () => {
            await refreshFromStorage(false);
            notify('Data berhasil disinkronkan dari penyimpanan.', 'info');
          }}
          onUpdateAdminAccount={handleUpdateUserProfile}
          onDeleteCustomerUser={handleDeleteCustomerUser}
          onUpdateSubmission={handleUpdateSubmission}
          onDeleteSubmission={handleDeleteSubmission}
          onUpdateComplaint={handleUpdateComplaint}
          onPreviewFile={(file, title) => setPreviewFile({ file, title })}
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
          onRefreshUsers={async () => {
            const loaded = await loadDatabaseState();
            setDb(loaded);
            return loaded.users;
          }}
          onLoginSuccess={handleLoginSuccess}
          onRegisterUser={handleRegisterUser}
          onBackHome={() => setRoute('landing')}
        />
      )}

      <FilePreviewModal
        file={previewFile?.file || null}
        title={previewFile?.title}
        onClose={() => setPreviewFile(null)}
      />

      <OfficialDocumentsModal
        doc={officialDoc}
        onClose={() => setOfficialDoc(null)}
        onCopyText={(text, label) => {
          navigator.clipboard?.writeText(text);
          notify(`${label} berhasil disalin!`, 'info');
        }}
      />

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
