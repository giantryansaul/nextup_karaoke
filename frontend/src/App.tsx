import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useCallback } from 'react';
import type { ReactNode } from 'react';
import { UserProvider, useUser } from './context/UserContext';
import { QueueProvider, useQueue } from './context/QueueContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { AgreementProvider, useAgreement } from './context/AgreementContext';
import { useWebSocket } from './hooks/useWebSocket';
import { LandingPage } from './components/mobile/LandingPage';
import { JoinPage } from './components/mobile/JoinPage';
import { SearchPage } from './components/mobile/SearchPage';
import { QueuePage } from './components/mobile/QueuePage';
import { UserPage } from './components/mobile/UserPage';
import { FavoritesPage } from './components/mobile/FavoritesPage';
import { DisplayView } from './components/display/DisplayView';
import { NavBar } from './components/shared/NavBar';
import { AgreementPrompt } from './components/shared/AgreementPrompt';
import { PrivacyPolicy } from './components/shared/PrivacyPolicy';
import { Terms } from './components/shared/Terms';

function MobileWebSocketSync() {
  const { setState } = useQueue();
  const { partyCode, setPartyCode, setUser } = useUser();
  const navigate = useNavigate();

  const handlePartyEnd = useCallback(() => {
    setUser(null);
    setPartyCode(null);
    navigate('/', { replace: true });
  }, [setUser, setPartyCode, navigate]);

  useWebSocket(setState, partyCode, handlePartyEnd);
  return null;
}

function RequireAgreement({ children }: { children: ReactNode }) {
  const { agreed } = useAgreement();
  return agreed ? <>{children}</> : <AgreementPrompt />;
}

function MobileLayout({ children }: { children: ReactNode }) {
  const { user } = useUser();
  const { agreed } = useAgreement();
  // Without a user, ProtectedRoute sends them to the landing page instead.
  if (user && !agreed) return <AgreementPrompt />;
  return (
    <div style={{ background: '#000', minHeight: '100vh', color: '#fff' }}>
      {user && <MobileWebSocketSync />}
      {user && <NavBar />}
      <div style={{ paddingBottom: user ? '60px' : '0' }}>
        {children}
      </div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, partyCode } = useUser();
  if (!user || !partyCode) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/display/:partyCode" element={<RequireAgreement><DisplayView /></RequireAgreement>} />
      <Route path="/join/:partyCode" element={<JoinPage />} />
      {/* YouTube requires these to be reachable at any time, so they stay public. */}
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route path="/terms" element={<Terms />} />
      <Route
        path="/search"
        element={
          <MobileLayout>
            <ProtectedRoute>
              <SearchPage />
            </ProtectedRoute>
          </MobileLayout>
        }
      />
      <Route
        path="/favorites"
        element={
          <MobileLayout>
            <ProtectedRoute>
              <FavoritesPage />
            </ProtectedRoute>
          </MobileLayout>
        }
      />
      <Route
        path="/queue"
        element={
          <MobileLayout>
            <ProtectedRoute>
              <QueuePage />
            </ProtectedRoute>
          </MobileLayout>
        }
      />
      <Route
        path="/user"
        element={
          <MobileLayout>
            <ProtectedRoute>
              <UserPage />
            </ProtectedRoute>
          </MobileLayout>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AgreementProvider>
      <UserProvider>
        <FavoritesProvider>
          <QueueProvider>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </QueueProvider>
        </FavoritesProvider>
      </UserProvider>
    </AgreementProvider>
  );
}
