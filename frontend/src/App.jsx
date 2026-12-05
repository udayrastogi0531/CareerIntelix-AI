import { Suspense, lazy, useEffect, useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import CommandPalette from "./components/CommandPalette";
import PageTransition from "./components/PageTransition";
import ProtectedRoute from "./components/ProtectedRoute";
import Skeleton from "./components/Skeleton";
import { Toaster } from "./components/ui/sonner";
import MobileBottomNav from "./components/MobileBottomNav";
import FloatingCoach from "./components/FloatingCoach";
import VerificationBanner from "./components/VerificationBanner";
import { useAuth } from "./context/AuthContext";
import AuthPage from "./pages/AuthPage";
import LandingPage from "./pages/LandingPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import OnboardingPage from "./pages/OnboardingPage";
import VerifyEmailPage from "./pages/VerifyEmailPage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import TermsOfServicePage from "./pages/TermsOfServicePage";
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const InterviewPage = lazy(() => import("./pages/InterviewPage"));
const InterviewAnalyticsPage = lazy(() => import("./pages/InterviewAnalyticsPage"));
const CommunicationCoachPage = lazy(() => import("./pages/CommunicationCoachPage"));
const JobMatchPage = lazy(() => import("./pages/JobMatchPage"));
const JobTrackerPage = lazy(() => import("./pages/JobTrackerPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const CareerCoachPage = lazy(() => import("./pages/CareerCoachPage"));
const AssistantPage = lazy(() => import("./pages/AssistantPage"));
const CoverLetterPage = lazy(() => import("./pages/CoverLetterPage"));
const ResumeAnalyzerPage = lazy(() => import("./pages/ResumeAnalyzerPage"));
const ResumeBuilderPage = lazy(() => import("./pages/ResumeBuilderPage"));
const ResumeHubPage = lazy(() => import("./pages/ResumeHubPage"));
const ResumeTemplatesPage = lazy(() => import("./pages/ResumeTemplatesPage"));
const LatexStudioPage = lazy(() => import("./pages/LatexStudioPage"));
const ResumeUploadPage = lazy(() => import("./pages/ResumeUploadPage"));
const GitHubIntelligencePage = lazy(() => import("./pages/GitHubIntelligencePage"));
const LinkedInIntelligencePage = lazy(() => import("./pages/LinkedInIntelligencePage"));
const ProfessionalIntelligencePage = lazy(() => import("./pages/ProfessionalIntelligencePage"));
const CareerReadinessPage = lazy(() => import("./pages/CareerReadinessPage"));
const RoadmapPage = lazy(() => import("./pages/RoadmapPage"));
const CodingArenaPage = lazy(() => import("./pages/CodingArenaPage"));
const CalendarPage = lazy(() => import("./pages/CalendarPage"));
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboardPage"));
const JobWorkspacePage = lazy(() => import("./pages/JobWorkspacePage"));
const PortfolioStudioPage = lazy(() => import("./pages/PortfolioStudioPage"));
const PublicPortfolioPage = lazy(() => import("./pages/PublicPortfolioPage"));

const HistoryPage = lazy(() => import("./pages/HistoryPage"));

const PageFallback = (
  <div className="fade-in-up space-y-4 px-2 py-6">
    <Skeleton className="h-10 w-52" />
    <Skeleton className="h-28 w-full" />
    <div className="grid gap-4 md:grid-cols-2">
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  </div>
);

const STUDIO_FULLWIDTH_PREFIXES = ["/builder", "/studio", "/latex"];
const COACH_HIDDEN_PREFIXES = ["/builder", "/studio", "/latex", "/coach", "/interview"];

const AppLayout = ({ children, onOpenSearch }) => {
  const location = useLocation();
  const isStudioFullWidth = STUDIO_FULLWIDTH_PREFIXES.some((prefix) => location.pathname.startsWith(prefix));
  const hideFloatingCoach = COACH_HIDDEN_PREFIXES.some((prefix) => location.pathname.startsWith(prefix));
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem("careerintelix_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("careerintelix_sidebar_collapsed", String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  return (
    <div className="relative flex min-h-screen">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebar}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenSearch={onOpenSearch}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-x-clip">
        <Navbar
          sidebarOpen={mobileMenuOpen}
          onOpenSidebar={() => setMobileMenuOpen((prev) => !prev)}
          onOpenSearch={onOpenSearch}
          fullWidth={isStudioFullWidth}
        />
        <motion.main
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className={
            isStudioFullWidth
              ? "w-full flex-1 overflow-x-hidden px-2 pb-6 pt-2 sm:px-4"
              : "mx-auto w-full max-w-7xl flex-1 overflow-x-hidden px-4 pb-24 pt-4 md:px-8 md:pb-12"
          }
        >
          {!isStudioFullWidth && <VerificationBanner />}
          <PageTransition>{children}</PageTransition>
        </motion.main>
      </div>
      {!hideFloatingCoach && <FloatingCoach />}
      {!isStudioFullWidth && <MobileBottomNav />}
    </div>
  );
};

const App = () => {
  const { isAuthenticated } = useAuth();
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isAuthenticated]);

  return (
    <MotionConfig reducedMotion="user">
      {isAuthenticated && <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />}
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsOfServicePage />} />
        <Route
          path="/u/:slug"
          element={
            <Suspense fallback={PageFallback}><PublicPortfolioPage /></Suspense>
          }
        />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <OnboardingPage />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><DashboardPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/resume"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><ResumeHubPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/builder"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><ResumeBuilderPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/upload"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><ResumeUploadPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/resume-upload"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><ResumeUploadPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/templates"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><ResumeTemplatesPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/studio"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><LatexStudioPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/latex"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><LatexStudioPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/ats"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><ResumeAnalyzerPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/job-match"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><JobMatchPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/job-tracker"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><JobTrackerPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/interview"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><InterviewPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/coach"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><CareerCoachPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/cover-letter"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><CoverLetterPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={<div className="px-6 py-10 text-slate-300">Loading history...</div>}>
                  <HistoryPage />
                </Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><ProfilePage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/github"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><GitHubIntelligencePage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/linkedin"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><LinkedInIntelligencePage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/intelligence"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><ProfessionalIntelligencePage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/twin"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><ProfessionalIntelligencePage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/readiness"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><CareerReadinessPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/roadmap"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><RoadmapPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/coding"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><CodingArenaPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/calendar"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><CalendarPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/workspace/:jobId"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><JobWorkspacePage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><AdminDashboardPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/interview/:sessionId/results"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><InterviewAnalyticsPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/communication"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><CommunicationCoachPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/portfolio-studio"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><PortfolioStudioPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/assistant"
          element={
            <ProtectedRoute>
              <AppLayout onOpenSearch={() => setPaletteOpen(true)}>
                <Suspense fallback={PageFallback}><AssistantPage /></Suspense>
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route path="/resume-builder" element={<Navigate to="/builder" replace />} />
        <Route path="/resume-analyzer" element={<Navigate to="/ats" replace />} />
        <Route path="/analyzer" element={<Navigate to="/ats" replace />} />
        <Route path="/job" element={<Navigate to="/job-match" replace />} />

        <Route path="*" element={<Navigate to={isAuthenticated ? "/dashboard" : "/"} replace />} />
      </Routes>
      <Toaster richColors position="top-right" />
    </MotionConfig>
  );
};

export default App;
