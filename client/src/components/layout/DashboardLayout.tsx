import React from "react";
import { useLocation, Navigate } from "react-router-dom";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import MobileTabBar from "./MobileTabBar";
import ScrollToTop from "./ScrollToTop";
import ForbiddenPage from "@/pages/ForbiddenPage";
import { getCurrentUser, logout } from "@/utils/auth";

type UserRole = "donor" | "ngo" | "driver" | "admin";

interface DashboardLayoutProps {
  children: React.ReactNode;
  role: UserRole;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  role,
}) => {
  const currentUser = getCurrentUser();
  const location = useLocation();

  // If user is logged in and their role does not match this dashboard section, show 403 Forbidden
  if (currentUser && currentUser.role !== role) {
    return (
      <div className="flex h-screen flex-col">
        <ScrollToTop />
        <Navbar isLoggedIn={true} user={currentUser} onLogout={logout} />
        <main className="flex-1 overflow-y-auto bg-gray-50 p-4 md:p-6">
          <ForbiddenPage />
        </main>
      </div>
    );
  }

  // If user is an unapproved driver, restrict access to /driver (status page) and /driver/profile
  if (
    currentUser &&
    currentUser.role === "driver" &&
    currentUser.driverStatus &&
    currentUser.driverStatus !== "APPROVED"
  ) {
    if (location.pathname !== "/driver" && location.pathname !== "/driver/profile") {
      return <Navigate to="/driver" replace />;
    }
  }

  // Fallback demo user if not logged in yet
  const user = currentUser || {
    name: role === 'admin' ? 'Admin' : role === 'ngo' ? 'NGO Coordinator' : role === 'driver' ? 'Raju Driver' : 'Donor Kitchen',
    role,
  };

  return (
    <div className="flex h-screen flex-col">
      <ScrollToTop />
      <Navbar isLoggedIn={true} user={user} onLogout={logout} />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar role={role} />
        <main className="flex-1 overflow-y-auto bg-surface-sunken p-4 pb-20 md:p-6 md:pb-6">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
      <MobileTabBar role={role} />
    </div>
  );
};

export default DashboardLayout;