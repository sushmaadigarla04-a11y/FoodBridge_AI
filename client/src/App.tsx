import React, { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from '@/components/layout/Layout';
import DashboardLayout from '@/components/layout/DashboardLayout';
import ScrollToTop from '@/components/layout/ScrollToTop';
import { Toaster } from '@/components/ui';

// Lazy loaded pages for route splitting
const HomePage = lazy(() => import('@/pages/HomePage'));
const HowItWorksPage = lazy(() => import('@/pages/HowItWorksPage'));
const ForDonorsPage = lazy(() => import('@/pages/ForDonorsPage'));
const ForNGOsPage = lazy(() => import('@/pages/ForNGOsPage'));
const ForDriversPage = lazy(() => import('@/pages/ForDriversPage'));
const ContactPage = lazy(() => import('@/pages/ContactPage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/RegisterPage'));
const PrivacyPage = lazy(() => import('@/pages/PrivacyPage'));
const TermsPage = lazy(() => import('@/pages/TermsPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const ForbiddenPage = lazy(() => import('@/pages/ForbiddenPage'));
const TrackingPage = lazy(() => import('@/pages/TrackingPage'));

// Donor pages
const DonorDashboard = lazy(() => import('@/pages/donor/DonorDashboard'));
const NewListingPage = lazy(() => import('@/pages/donor/NewListingPage'));
const MyDonationsPage = lazy(() => import('@/pages/donor/MyDonationsPage'));
const DonorTrackingPage = lazy(() => import('@/pages/donor/DonorTrackingPage'));
const ProofReceivedPage = lazy(() => import('@/pages/donor/ProofReceivedPage'));
const DonorProfilePage = lazy(() => import('@/pages/donor/DonorProfilePage'));

// NGO pages
const NGODashboard = lazy(() => import('@/pages/ngo/NGODashboard'));
const NearbyListingsPage = lazy(() => import('@/pages/ngo/NearbyListingsPage'));
const ActiveDeliveriesPage = lazy(() => import('@/pages/ngo/ActiveDeliveriesPage'));
const FleetPage = lazy(() => import('@/pages/ngo/FleetPage'));
const DriversPage = lazy(() => import('@/pages/ngo/DriversPage'));
const NGOHistoryPage = lazy(() => import('@/pages/ngo/NGOHistoryPage'));
const NGOProfilePage = lazy(() => import('@/pages/ngo/NGOProfilePage'));

// Driver pages
const DriverDashboard = lazy(() => import('@/pages/driver/DriverDashboard'));
const MyJobsPage = lazy(() => import('@/pages/driver/MyJobsPage'));
const ActiveJobPage = lazy(() => import('@/pages/driver/ActiveJobPage'));
const DriverHistoryPage = lazy(() => import('@/pages/driver/DriverHistoryPage'));
const DriverProfilePage = lazy(() => import('@/pages/driver/DriverProfilePage'));

// Admin pages
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'));
const VerifyNGOsPage = lazy(() => import('@/pages/admin/VerifyNGOsPage'));
const AdminDriverRequestsPage = lazy(() => import('@/pages/admin/AdminDriverRequestsPage'));
const UsersPage = lazy(() => import('@/pages/admin/UsersPage'));
const AdminDonationsPage = lazy(() => import('@/pages/admin/AdminDonationsPage'));
const SafetyLogPage = lazy(() => import('@/pages/admin/SafetyLogPage'));
const ReportsPage = lazy(() => import('@/pages/admin/ReportsPage'));

const PageLoader = () => (
  <div className="min-h-[50vh] flex items-center justify-center">
    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

export const App: React.FC = () => {
  return (
    <>
      <ScrollToTop />
      <Toaster position="top-right" />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public Routes with standard Layout */}
          <Route path="/" element={<Layout><HomePage /></Layout>} />
          <Route path="/how-it-works" element={<Layout><HowItWorksPage /></Layout>} />
          <Route path="/for-donors" element={<Layout><ForDonorsPage /></Layout>} />
          <Route path="/for-ngos" element={<Layout><ForNGOsPage /></Layout>} />
          <Route path="/for-drivers" element={<Layout><ForDriversPage /></Layout>} />
          <Route path="/contact" element={<Layout><ContactPage /></Layout>} />
          <Route path="/login" element={<Layout><LoginPage /></Layout>} />
          <Route path="/register" element={<Layout><RegisterPage /></Layout>} />
          <Route path="/privacy" element={<Layout><PrivacyPage /></Layout>} />
          <Route path="/terms" element={<Layout><TermsPage /></Layout>} />
          <Route path="/tracking/:id" element={<Layout><TrackingPage /></Layout>} />
          <Route path="/403" element={<Layout><ForbiddenPage /></Layout>} />

          {/* Donor Routes */}
          <Route path="/donor" element={<DashboardLayout role="donor"><DonorDashboard /></DashboardLayout>} />
          <Route path="/donor/new" element={<DashboardLayout role="donor"><NewListingPage /></DashboardLayout>} />
          <Route path="/donor/my-donations" element={<DashboardLayout role="donor"><MyDonationsPage /></DashboardLayout>} />
          <Route path="/donor/tracking" element={<DashboardLayout role="donor"><DonorTrackingPage /></DashboardLayout>} />
          <Route path="/donor/proof-received" element={<DashboardLayout role="donor"><ProofReceivedPage /></DashboardLayout>} />
          <Route path="/donor/profile" element={<DashboardLayout role="donor"><DonorProfilePage /></DashboardLayout>} />

          {/* NGO Routes */}
          <Route path="/ngo" element={<DashboardLayout role="ngo"><NGODashboard /></DashboardLayout>} />
          <Route path="/ngo/nearby" element={<DashboardLayout role="ngo"><NearbyListingsPage /></DashboardLayout>} />
          <Route path="/ngo/active-deliveries" element={<DashboardLayout role="ngo"><ActiveDeliveriesPage /></DashboardLayout>} />
          <Route path="/ngo/fleet" element={<DashboardLayout role="ngo"><FleetPage /></DashboardLayout>} />
          <Route path="/ngo/drivers" element={<DashboardLayout role="ngo"><DriversPage /></DashboardLayout>} />
          <Route path="/ngo/history" element={<DashboardLayout role="ngo"><NGOHistoryPage /></DashboardLayout>} />
          <Route path="/ngo/profile" element={<DashboardLayout role="ngo"><NGOProfilePage /></DashboardLayout>} />

          {/* Driver Routes */}
          <Route path="/driver" element={<DashboardLayout role="driver"><DriverDashboard /></DashboardLayout>} />
          <Route path="/driver/my-jobs" element={<DashboardLayout role="driver"><MyJobsPage /></DashboardLayout>} />
          <Route path="/driver/active-job" element={<DashboardLayout role="driver"><ActiveJobPage /></DashboardLayout>} />
          <Route path="/driver/history" element={<DashboardLayout role="driver"><DriverHistoryPage /></DashboardLayout>} />
          <Route path="/driver/profile" element={<DashboardLayout role="driver"><DriverProfilePage /></DashboardLayout>} />

          {/* Admin Routes */}
          <Route path="/admin" element={<DashboardLayout role="admin"><AdminDashboard /></DashboardLayout>} />
          <Route path="/admin/verify-ngos" element={<DashboardLayout role="admin"><VerifyNGOsPage /></DashboardLayout>} />
          <Route path="/admin/driver-requests" element={<DashboardLayout role="admin"><AdminDriverRequestsPage /></DashboardLayout>} />
          <Route path="/admin/drivers" element={<DashboardLayout role="admin"><AdminDriverRequestsPage /></DashboardLayout>} />
          <Route path="/admin/users" element={<DashboardLayout role="admin"><UsersPage /></DashboardLayout>} />
          <Route path="/admin/donations" element={<DashboardLayout role="admin"><AdminDonationsPage /></DashboardLayout>} />
          <Route path="/admin/safety-log" element={<DashboardLayout role="admin"><SafetyLogPage /></DashboardLayout>} />
          <Route path="/admin/reports" element={<DashboardLayout role="admin"><ReportsPage /></DashboardLayout>} />

          {/* Catch-all 404 */}
          <Route path="*" element={<Layout><NotFoundPage /></Layout>} />
        </Routes>
      </Suspense>
    </>
  );
};

export default App;
