import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Navbar from "./Navbar";
import Footer from "./Footer";
import ScrollToTop from "./ScrollToTop";

interface LayoutProps {
  children: React.ReactNode;
  isLoggedIn?: boolean;
  user?: {
    name: string;
    avatar?: string;
  };
  onLogout?: () => void;
}

const routeTitleMap: Record<string, string> = {
  "/": "nav.home",
  "/how-it-works": "nav.howItWorks",
  "/for-donors": "nav.forDonors",
  "/for-ngos": "nav.forNGOs",
  "/for-drivers": "nav.forDrivers",
  "/contact": "nav.contact",
  "/login": "nav.login",
  "/register": "nav.register",
  "/privacy": "legal.privacyPolicy",
  "/terms": "legal.termsOfService",
};

export const Layout: React.FC<LayoutProps> = ({
  children,
  isLoggedIn,
  user,
  onLogout,
}) => {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  useEffect(() => {
    const titleKey = routeTitleMap[pathname];
    const pageTitle = titleKey ? t(titleKey) : "";
    document.title = pageTitle ? `${pageTitle} | FoodBridge` : "FoodBridge";
  }, [pathname, t]);

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <ScrollToTop />
      <Navbar isLoggedIn={isLoggedIn} user={user} onLogout={onLogout} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
};

export default Layout;
