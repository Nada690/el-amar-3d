import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ModalOverlay } from './components/ModalOverlay';

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage })));
const ExplorerPage = lazy(() => import('./pages/ExplorerPage').then((m) => ({ default: m.ExplorerPage })));
const TourPage = lazy(() => import('./pages/TourPage').then((m) => ({ default: m.TourPage })));
const MasterPlanPage = lazy(() => import('./pages/MasterPlanPage').then((m) => ({ default: m.MasterPlanPage })));
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const PortalPage = lazy(() => import('./pages/PortalPage').then((m) => ({ default: m.PortalPage })));

function RouteLoading() {
  return <div className="route-loading" role="status" aria-live="polite">Loading...</div>;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function App() {
  return (
    <>
      <ScrollToTop />
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navbar />
      <main id="main-content">
        <Suspense fallback={<RouteLoading />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/home" element={<HomePage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/explore" element={<ExplorerPage />} />
            <Route path="/tour" element={<TourPage />} />
            <Route path="/masterplan" element={<MasterPlanPage />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/portal" element={<PortalPage />} />
            <Route path="/portal/:section" element={<PortalPage />} />

            {/* Legacy portal route redirects */}
            <Route path="/dashboard" element={<Navigate to="/portal/unit" replace />} />
            <Route path="/finishing" element={<Navigate to="/portal/fin" replace />} />
            <Route path="/preview" element={<Navigate to="/portal/live" replace />} />
            <Route path="/pricing" element={<Navigate to="/portal/pay" replace />} />
            <Route path="/construction" element={<Navigate to="/portal/con" replace />} />
            <Route path="/documents" element={<Navigate to="/portal/doc" replace />} />
            <Route path="/maintenance" element={<Navigate to="/portal/mnt" replace />} />
            <Route path="/messages" element={<Navigate to="/portal/msg" replace />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <ModalOverlay />
    </>
  );
}

export default App;
