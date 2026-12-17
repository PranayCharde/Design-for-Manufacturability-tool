import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuthStore } from './store/authStore';
import { ToastContainer } from './components/common/UIPrimitives';
import { AuthGuard } from './features/AuthGuard';

const LandingPage = lazy(() => import('./pages/public/LandingPage').then((m) => ({ default: m.LandingPage })));
const LoginPage = lazy(() => import('./pages/public/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/public/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const TermsPage = lazy(() => import('./pages/public/LegalPages').then((m) => ({ default: m.TermsPage })));
const PrivacyPage = lazy(() => import('./pages/public/LegalPages').then((m) => ({ default: m.PrivacyPage })));

const CustomerDashboard = lazy(() =>
  import('./pages/customer/CustomerDashboard').then((m) => ({ default: m.CustomerDashboard }))
);
const NewQuotationPage = lazy(() =>
  import('./pages/customer/NewQuotationPage').then((m) => ({ default: m.NewQuotationPage }))
);
const CADViewerPage = lazy(() =>
  import('./pages/customer/CADViewerPage').then((m) => ({ default: m.CADViewerPage }))
);
const DFMReportsPage = lazy(() =>
  import('./pages/customer/DFMReportsPage').then((m) => ({ default: m.DFMReportsPage }))
);
const MaterialSelectionPage = lazy(() =>
  import('./pages/customer/MaterialSelectionPage').then((m) => ({ default: m.MaterialSelectionPage }))
);
const ProcessSelectionPage = lazy(() =>
  import('./pages/customer/ProcessSelectionPage').then((m) => ({ default: m.ProcessSelectionPage }))
);
const ComparisonPage = lazy(() =>
  import('./pages/customer/ComparisonPage').then((m) => ({ default: m.ComparisonPage }))
);
const QuotationHistoryPage = lazy(() =>
  import('./pages/customer/QuotationHistoryPage').then((m) => ({ default: m.QuotationHistoryPage }))
);
const QuotationDetailsPage = lazy(() =>
  import('./pages/customer/QuotationDetailsPage').then((m) => ({ default: m.QuotationDetailsPage }))
);
const ProfilePage = lazy(() => import('./pages/customer/ProfilePage').then((m) => ({ default: m.ProfilePage })));

const ManufacturerDashboard = lazy(() =>
  import('./pages/manufacturer/ManufacturerDashboard').then((m) => ({ default: m.ManufacturerDashboard }))
);
const ManufacturerRequestsPage = lazy(() =>
  import('./pages/manufacturer/ManufacturerRequestsPage').then((m) => ({ default: m.ManufacturerRequestsPage }))
);
const ManufacturerCatalogPage = lazy(() =>
  import('./pages/manufacturer/ManufacturerCatalogPage').then((m) => ({ default: m.ManufacturerCatalogPage }))
);
const ManufacturerPricingPage = lazy(() =>
  import('./pages/manufacturer/ManufacturerPricingPage').then((m) => ({ default: m.ManufacturerPricingPage }))
);
const ManufacturerCustomersPage = lazy(() =>
  import('./pages/manufacturer/ManufacturerCustomersPage').then((m) => ({ default: m.ManufacturerCustomersPage }))
);

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })));
const AdminAnalyticsPage = lazy(() =>
  import('./pages/admin/AdminAnalyticsPage').then((m) => ({ default: m.AdminAnalyticsPage }))
);
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);

function RouteLoader() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] text-slate-600">
      <Loader2 className="w-7 h-7 text-blue-600 animate-spin mb-2" />
      <p className="text-xs font-medium">Loading workspace...</p>
    </div>
  );
}

export function App() {
  const fetchMe = useAuthStore((s) => s.fetchMe);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  return (
    <BrowserRouter>
      <ToastContainer />
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />

          {/* Customer & Shared Authenticated Routes */}
          <Route
            path="/app/dashboard"
            element={
              <AuthGuard roles={['customer', 'admin']}>
                <CustomerDashboard />
              </AuthGuard>
            }
          />
          <Route
            path="/app/new-quote"
            element={
              <AuthGuard roles={['customer', 'admin']}>
                <NewQuotationPage />
              </AuthGuard>
            }
          />
          <Route
            path="/app/viewer"
            element={
              <AuthGuard roles={['customer', 'manufacturer', 'admin']}>
                <CADViewerPage />
              </AuthGuard>
            }
          />
          <Route
            path="/app/dfm"
            element={
              <AuthGuard roles={['customer', 'admin']}>
                <DFMReportsPage />
              </AuthGuard>
            }
          />
          <Route
            path="/app/materials"
            element={
              <AuthGuard roles={['customer', 'admin']}>
                <MaterialSelectionPage />
              </AuthGuard>
            }
          />
          <Route
            path="/app/processes"
            element={
              <AuthGuard roles={['customer', 'admin']}>
                <ProcessSelectionPage />
              </AuthGuard>
            }
          />
          <Route
            path="/app/compare"
            element={
              <AuthGuard roles={['customer', 'admin']}>
                <ComparisonPage />
              </AuthGuard>
            }
          />
          <Route
            path="/app/quotes"
            element={
              <AuthGuard roles={['customer', 'manufacturer', 'admin']}>
                <QuotationHistoryPage />
              </AuthGuard>
            }
          />
          <Route
            path="/app/quotes/:id"
            element={
              <AuthGuard roles={['customer', 'manufacturer', 'admin']}>
                <QuotationDetailsPage />
              </AuthGuard>
            }
          />
          <Route
            path="/app/profile"
            element={
              <AuthGuard roles={['customer', 'manufacturer', 'admin']}>
                <ProfilePage />
              </AuthGuard>
            }
          />

          {/* Manufacturer Routes */}
          <Route
            path="/manufacturer/dashboard"
            element={
              <AuthGuard roles={['manufacturer', 'admin']}>
                <ManufacturerDashboard />
              </AuthGuard>
            }
          />
          <Route
            path="/manufacturer/requests"
            element={
              <AuthGuard roles={['manufacturer', 'admin']}>
                <ManufacturerRequestsPage />
              </AuthGuard>
            }
          />
          <Route
            path="/manufacturer/catalog"
            element={
              <AuthGuard roles={['manufacturer', 'admin']}>
                <ManufacturerCatalogPage />
              </AuthGuard>
            }
          />
          <Route
            path="/manufacturer/pricing"
            element={
              <AuthGuard roles={['manufacturer', 'admin']}>
                <ManufacturerPricingPage />
              </AuthGuard>
            }
          />
          <Route
            path="/manufacturer/customers"
            element={
              <AuthGuard roles={['manufacturer', 'admin']}>
                <ManufacturerCustomersPage />
              </AuthGuard>
            }
          />

          {/* Admin Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <AuthGuard roles={['admin']}>
                <AdminDashboard />
              </AuthGuard>
            }
          />
          <Route
            path="/admin/users"
            element={
              <AuthGuard roles={['admin']}>
                <AdminUsersPage />
              </AuthGuard>
            }
          />
          <Route
            path="/admin/analytics"
            element={
              <AuthGuard roles={['admin']}>
                <AdminAnalyticsPage />
              </AuthGuard>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <AuthGuard roles={['admin']}>
                <AdminSettingsPage />
              </AuthGuard>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
