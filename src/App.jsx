import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { StoreProvider } from './data/store';
import { LanguageProvider } from './hooks/useLanguage';
import { LandingPage } from './pages/LandingPage';

// Single lazy chunk for the entire Admin Portal: keeps landing fast and makes in-admin navigation 0ms instant
const AdminRoutes = lazy(() => import('./pages/admin/AdminRoutes'));

function AdminInitialLoader() {
  return (
    <div className="min-h-screen bg-[#070B14] text-slate-200 flex items-center justify-center text-sm font-semibold">
      <div className="flex items-center gap-3 px-5 py-3 rounded-2xl glass-panel">
        <span className="w-2.5 h-2.5 rounded-full bg-[#FF5E3A] animate-pulse" />
        <span>Opening apnocity Admin Portal...</span>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <LanguageProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route
              path="/admin/*"
              element={
                <Suspense fallback={<AdminInitialLoader />}>
                  <AdminRoutes />
                </Suspense>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </LanguageProvider>
    </StoreProvider>
  );
}
