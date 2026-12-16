import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { ToastContainer } from './components/common/UIPrimitives';
import { AuthGuard } from './features/AuthGuard';

import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';

import { CustomerDashboard } from './pages/customer/CustomerDashboard';
import { NewQuotationPage } from './pages/customer/NewQuotationPage';
import { CADViewerPage } from './pages/customer/CADViewerPage';
import { ComparisonPage } from './pages/customer/ComparisonPage';
import { QuotationHistoryPage } from './pages/customer/QuotationHistoryPage';
import { QuotationDetailsPage } from './pages/customer/QuotationDetailsPage';
import { ProfilePage } from './pages/customer/ProfilePage';

import { ManufacturerDashboard } from './pages/manufacturer/ManufacturerDashboard';
import { ManufacturerRequestsPage } from './pages/manufacturer/ManufacturerRequestsPage';
import { ManufacturerCatalogPage } from './pages/manufacturer/ManufacturerCatalogPage';
import { ManufacturerPricingPage } from './pages/manufacturer/ManufacturerPricingPage';
import { ManufacturerCustomersPage } from './pages/manufacturer/ManufacturerCustomersPage';

import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminAnalyticsPage } from './pages/admin/AdminAnalyticsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

export function App() {
  const fetchMe = useAuthStore((s) => s.fetchMe);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  return (
    <BrowserRouter>
      <ToastContainer />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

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
    </BrowserRouter>
  );
}

export default App;

