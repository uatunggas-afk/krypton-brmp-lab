import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Info, Loader2, AlertCircle } from 'lucide-react';
import type { ComplaintF79, StoredFileMeta, Submission, UserAccount } from './types';
import {
  type KryptonDatabaseState,
  getSavedSessionUserId,
  loadDatabaseState,
  resetDemoDatabase,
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
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => getSavedSessionUserId());
  const [route, setRoute] = useState<ViewRoute>(() => (getSavedSessionUserId() ? 'portal' : 'landing'));
  const [pendingInitParams, setPendingInitParams] = useState<{ codes: string[]; qty: number } | null>(null);

  // Global Document & File Viewers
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

  const refreshFromStorage = useCallback(() => {
    loadDatabaseState().then((loaded) => setDb(loaded));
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
        <div className="text-sm font-bold tracking-wide">Memuat Sistem Laboratorium KRYPTON BRMP...</div>
      </div>
    );
  }

  const currentUser: UserAccount | null =
    db.users.find((u) => u.id === currentUserId) || null;

  const commitDb = async (next: KryptonDatabaseState) => {
    setDb(next);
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

  const handleStartSubmissionFromLanding = (codes: string[], qty: number) => {
    setPendingInitParams({ codes, qty });
    if (currentUser && currentUser.role === 'pelanggan') {
      setRoute('portal');
    } else {
      setRoute('login');
      notify('Silakan masuk sebagai Pelanggan untuk melanjutkan pengajuan dengan parameter pilihan Anda.', 'info');
    }
  };

  const switchRoleForDemo = (targetRole: 'admin' | 'pelanggan') => {
    const target = db.users.find((u) => u.role === targetRole);
    if (target) {
      setCurrentUserId(target.id);
      setSavedSessionUserId(target.id);
      setRoute('portal');
      notify(
        targetRole === 'admin'
          ? 'Beralih ke Portal Admin & Bendahara Lab BRMP'
          : `Beralih ke Portal Pelanggan (${target.namaLengkap})`,
        'info'
      );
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
          onSwitchToAdminDemo={() => switchRoleForDemo('admin')}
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
          onUpdateSubmission={handleUpdateSubmission}
          onDeleteSubmission={handleDeleteSubmission}
          onUpdateComplaint={handleUpdateComplaint}
          onResetDemoData={async () => {
            const reset = await resetDemoDatabase();
            setDb(reset);
            notify('Basis data berhasil dikembalikan ke data awal BRMP.', 'info');
          }}
          onPreviewFile={(file, title) => setPreviewFile({ file, title })}
          onOpenOfficialDoc={(doc) => setOfficialDoc(doc)}
          onSwitchToCustomerDemo={() => switchRoleForDemo('pelanggan')}
          onBackLanding={() => setRoute('landing')}
          onLogout={handleLogout}
          onNotify={notify}
        />
      )}

      {route === 'portal' && !currentUser && (
        <AuthPages
          initialMode="login"
          users={db.users}
          onLoginSuccess={handleLoginSuccess}
          onRegisterUser={handleRegisterUser}
          onBackHome={() => setRoute('landing')}
        />
      )}

      {/* Global File Previewer (PDF & Images) */}
      <FilePreviewModal
        file={previewFile?.file || null}
        title={previewFile?.title}
        onClose={() => setPreviewFile(null)}
      />

      {/* Global Official Printable Documents (Invoice, F 7.1, Surat, F 7.9) */}
      <OfficialDocumentsModal
        doc={officialDoc}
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
