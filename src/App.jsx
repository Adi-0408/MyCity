import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { PublicStoreProvider } from './data/PublicStoreProvider';
import { LanguageProvider } from './hooks/useLanguage';
import { LandingPage } from './pages/LandingPage';
import { AppAuthLayout, RequireAuth } from './components/app/RequireAuth';
import { AppShell } from './components/app/AppShell';
import { HomePage } from './pages/app/HomePage';
import { LoginPage } from './pages/app/LoginPage';
import { ProvidersPage } from './pages/app/ProvidersPage';
import { JoinServicePage } from './pages/app/JoinServicePage';
import { RegisterServicePage } from './pages/app/RegisterServicePage';
import { BusinessAdPage } from './pages/app/BusinessAdPage';
import { JobsPage } from './pages/app/JobsPage';
import { DealsPage } from './pages/app/DealsPage';
import { BookingsPage } from './pages/app/BookingsPage';
import { FavoritesPage } from './pages/app/FavoritesPage';
import { EmergencyPage } from './pages/app/EmergencyPage';
import { HelpPage } from './pages/app/HelpPage';
import { ProfilePage } from './pages/app/ProfilePage';

// Single lazy chunk for the entire Admin Portal: keeps landing & app fast and isolates real-time Admin listeners
const AdminRoutes = lazy(() => import('./pages/admin/AdminRoutes'));

function AdminInitialLoader() {
  return (
    <div className="min-h-screen bg-[#f7f4f7] text-[#2e0a24] flex items-center justify-center text-sm font-semibold">
      <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-white border border-[#e3dae4] shadow-sm">
        <span className="w-2.5 h-2.5 rounded-full bg-[#ee6244] animate-pulse" />
        <span>Opening ApnoCity Admin Portal...</span>
      </div>
    </div>
  );
}

function ProtectedApp({ children }) {
  return (
    <RequireAuth>
      <AppShell>{children}</AppShell>
    </RequireAuth>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Marketing Landing Page (opens normally without login) */}
          <Route
            path="/"
            element={
              <PublicStoreProvider>
                <LandingPage />
              </PublicStoreProvider>
            }
          />

          {/* ApnoCity App Routes (all require Google Sign-In or Email/Password login) */}
          <Route element={<AppAuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/app" element={<ProtectedApp><HomePage /></ProtectedApp>} />
            <Route path="/home" element={<Navigate to="/app" replace />} />
            <Route path="/providers/:serviceId" element={<ProtectedApp><ProvidersPage /></ProtectedApp>} />
            <Route path="/join-service" element={<ProtectedApp><JoinServicePage /></ProtectedApp>} />
            <Route path="/register/:serviceId" element={<ProtectedApp><RegisterServicePage /></ProtectedApp>} />
            <Route path="/business-ad" element={<ProtectedApp><BusinessAdPage /></ProtectedApp>} />
            <Route path="/jobs" element={<ProtectedApp><JobsPage /></ProtectedApp>} />
            <Route path="/deals" element={<ProtectedApp><DealsPage /></ProtectedApp>} />
            <Route path="/bookings" element={<ProtectedApp><BookingsPage /></ProtectedApp>} />
            <Route path="/favorites" element={<ProtectedApp><FavoritesPage /></ProtectedApp>} />
            <Route path="/emergency" element={<ProtectedApp><EmergencyPage /></ProtectedApp>} />
            <Route path="/help" element={<ProtectedApp><HelpPage /></ProtectedApp>} />
            <Route path="/profile" element={<ProtectedApp><ProfilePage /></ProtectedApp>} />
          </Route>

          {/* Existing 11-Module Admin Portal (requires Admin Email/Password or Google Sign-In) */}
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
  );
}
