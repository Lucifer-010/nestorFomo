import React, { useEffect, useLayoutEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { FomoStoreProvider } from './context/FomoStoreContext';
import { FomoShell } from './components/fomo/FomoShell';
import { FomoLogoMark } from './components/fomo/FomoIcons';

// Fomo Pages (replicated from the 446 high-resolution Fomo design screens)
import { FomoLandingPage } from './pages/fomo/FomoLandingPage';
import { FomoHomePage } from './pages/fomo/FomoHomePage';
import { FomoTokenDetailPage } from './pages/fomo/FomoTokenDetailPage';
import { FomoSearchPage } from './pages/fomo/FomoSearchPage';
import { FomoFeedPage } from './pages/fomo/FomoFeedPage';
import { FomoLeaderboardPage } from './pages/fomo/FomoLeaderboardPage';
import { FomoProfilePage } from './pages/fomo/FomoProfilePage';
import { FomoRewardsPage } from './pages/fomo/FomoRewardsPage';
import { FomoSettingsPage } from './pages/fomo/FomoSettingsPage';
import { FomoHistoryPage } from './pages/fomo/FomoHistoryPage';
import { FomoPortfolioPage } from './pages/fomo/FomoPortfolioPage';
import { FomoAuthPage } from './pages/fomo/FomoAuthPage';
import { FomoOnboardingPage } from './pages/fomo/FomoOnboardingPage';

const ReferralRedirect: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  return <Navigate to={code ? `/signup?ref=${encodeURIComponent(code)}` : '/signup'} replace />;
};

const RootRoute: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#06040F] flex items-center justify-center">
        <div className="w-12 h-12 rounded-2xl bg-[#110F1F] border border-white/10 flex items-center justify-center animate-pulse">
          <FomoLogoMark className="w-7 h-5 text-[#4F6BFF]" />
        </div>
      </div>
    );
  }
  return isAuthenticated ? (
    <FomoShell>
      <FomoHomePage />
    </FomoShell>
  ) : (
    <FomoLandingPage />
  );
};

const ScrollToTop: React.FC = () => {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useLayoutEffect(() => {
    const reset = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      document.querySelectorAll('main').forEach((el) => {
        el.scrollTop = 0;
      });
    };
    reset();
    const raf = window.requestAnimationFrame(reset);
    const t1 = window.setTimeout(reset, 60);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t1);
    };
  }, [pathname, search]);

  return null;
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <FomoStoreProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
              {/* Public Landing & Full-bleed Auth / Onboarding Flows */}
              <Route path="/" element={<RootRoute />} />
              <Route path="/landing" element={<FomoLandingPage />} />
              <Route path="/login" element={<FomoAuthPage initialMode="login" />} />
              <Route path="/signup" element={<FomoAuthPage initialMode="signup" />} />
              <Route path="/r/:code" element={<ReferralRedirect />} />
              <Route path="/r" element={<Navigate to="/signup" replace />} />
              <Route path="/onboarding" element={<FomoOnboardingPage />} />

              {/* Core 5-Tab Fomo App Flows */}
              <Route
                path="/dashboard"
                element={
                  <FomoShell>
                    <FomoHomePage />
                  </FomoShell>
                }
              />
              <Route
                path="/search"
                element={
                  <FomoShell>
                    <FomoSearchPage />
                  </FomoShell>
                }
              />
              <Route
                path="/feed"
                element={
                  <FomoShell>
                    <FomoFeedPage />
                  </FomoShell>
                }
              />
              <Route
                path="/leaderboard"
                element={
                  <FomoShell>
                    <FomoLeaderboardPage />
                  </FomoShell>
                }
              />
              <Route
                path="/profile"
                element={
                  <FomoShell>
                    <FomoProfilePage />
                  </FomoShell>
                }
              />
              <Route
                path="/trader/:handle"
                element={
                  <FomoShell>
                    <FomoProfilePage />
                  </FomoShell>
                }
              />
              <Route
                path="/token/:symbol"
                element={
                  <FomoShell hideMobileDock>
                    <FomoTokenDetailPage />
                  </FomoShell>
                }
              />
              <Route
                path="/traderoom"
                element={
                  <FomoShell hideMobileDock>
                    <FomoTokenDetailPage />
                  </FomoShell>
                }
              />
              <Route
                path="/rewards"
                element={
                  <FomoShell>
                    <FomoRewardsPage />
                  </FomoShell>
                }
              />
              <Route
                path="/referrals"
                element={
                  <FomoShell>
                    <FomoRewardsPage />
                  </FomoShell>
                }
              />
              <Route
                path="/portfolio"
                element={
                  <FomoShell>
                    <FomoPortfolioPage />
                  </FomoShell>
                }
              />
              <Route
                path="/history"
                element={
                  <FomoShell>
                    <FomoHistoryPage />
                  </FomoShell>
                }
              />
              <Route
                path="/settings"
                element={
                  <FomoShell>
                    <FomoSettingsPage />
                  </FomoShell>
                }
              />

              {/* Legacy Broker Routes seamlessly mapped to Fomo Flows */}
              <Route path="/markets" element={<Navigate to="/" replace />} />
              <Route path="/copy-trading" element={<Navigate to="/leaderboard" replace />} />
              <Route path="/deposit" element={<Navigate to="/portfolio" replace />} />
              <Route path="/withdraw" element={<Navigate to="/portfolio" replace />} />
              <Route path="/transactions" element={<Navigate to="/history" replace />} />
              <Route path="/plans" element={<Navigate to="/feed" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </FomoStoreProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
