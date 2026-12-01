import React, { useState } from "react";
import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getCurrentUser } from "@/utils/auth";
import {
  LayoutDashboard,
  PlusCircle,
  Gift,
  History,
  MapPin,
  Truck,
  Users,
  ShieldCheck,
  Navigation,
  AlertTriangle,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Package,
  ClipboardList,
  User,
} from "lucide-react";

type UserRole = "donor" | "ngo" | "driver" | "admin";

interface SidebarProps {
  role: UserRole;
  onItemClick?: () => void;
}

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

const iconSize = "h-5 w-5 flex-shrink-0";

const getNavItems = (role: UserRole, t: (key: string) => string): NavItem[] => {
  switch (role) {
    case "donor":
      return [
        {
          to: "/donor",
          label: t("sidebar.dashboard"),
          icon: <LayoutDashboard className={iconSize} />,
        },
        {
          to: "/donor/new",
          label: t("sidebar.listFood"),
          icon: <PlusCircle className={iconSize} />,
        },
        {
          to: "/donor/my-donations",
          label: t("sidebar.myDonations"),
          icon: <Gift className={iconSize} />,
        },
        {
          to: "/donor/tracking",
          label: t("sidebar.tracking"),
          icon: <Navigation className={iconSize} />,
        },
        {
          to: "/donor/proof-received",
          label: t("sidebar.proofReceived"),
          icon: <Package className={iconSize} />,
        },
        {
          to: "/donor/profile",
          label: t("sidebar.profile"),
          icon: <User className={iconSize} />,
        },
      ];
    case "ngo":
      return [
        {
          to: "/ngo",
          label: t("sidebar.dashboard"),
          icon: <LayoutDashboard className={iconSize} />,
        },
        {
          to: "/ngo/nearby",
          label: t("sidebar.nearbyListings"),
          icon: <MapPin className={iconSize} />,
        },
        {
          to: "/ngo/active-deliveries",
          label: t("sidebar.activeDeliveries"),
          icon: <Package className={iconSize} />,
        },
        {
          to: "/ngo/fleet",
          label: t("sidebar.fleet"),
          icon: <Truck className={iconSize} />,
        },
        {
          to: "/ngo/drivers",
          label: t("sidebar.drivers"),
          icon: <Users className={iconSize} />,
        },
        {
          to: "/ngo/history",
          label: t("sidebar.history"),
          icon: <History className={iconSize} />,
        },
        {
          to: "/ngo/profile",
          label: t("sidebar.profile"),
          icon: <User className={iconSize} />,
        },
      ];
    case "driver": {
      const user = getCurrentUser();
      const isApproved =
        user?.role === "driver" && user?.driverStatus && user?.driverStatus !== "APPROVED"
          ? false
          : true;
      if (!isApproved) {
        return [
          {
            to: "/driver",
            label: t("driver.approvalStatus"),
            icon: <ClipboardList className={iconSize} />,
          },
          {
            to: "/driver/profile",
            label: t("sidebar.profile"),
            icon: <User className={iconSize} />,
          },
        ];
      }
      return [
        {
          to: "/driver",
          label: t("sidebar.dashboard"),
          icon: <LayoutDashboard className={iconSize} />,
        },
        {
          to: "/driver/my-jobs",
          label: t("sidebar.myJobs"),
          icon: <ClipboardList className={iconSize} />,
        },
        {
          to: "/driver/active-job",
          label: t("sidebar.activeJob"),
          icon: <Navigation className={iconSize} />,
        },
        {
          to: "/driver/history",
          label: t("sidebar.history"),
          icon: <History className={iconSize} />,
        },
        {
          to: "/driver/profile",
          label: t("sidebar.profile"),
          icon: <User className={iconSize} />,
        },
      ];
    }
    case "admin":
      return [
        {
          to: "/admin",
          label: t("sidebar.dashboard"),
          icon: <LayoutDashboard className={iconSize} />,
        },
        {
          to: "/admin/verify-ngos",
          label: t("sidebar.verifyNGOs"),
          icon: <ShieldCheck className={iconSize} />,
        },
        {
          to: "/admin/driver-requests",
          label: t("sidebar.driverRequests"),
          icon: <Truck className={iconSize} />,
        },
        {
          to: "/admin/users",
          label: t("sidebar.users"),
          icon: <Users className={iconSize} />,
        },
        {
          to: "/admin/donations",
          label: t("sidebar.donations"),
          icon: <Gift className={iconSize} />,
        },
        {
          to: "/admin/safety-log",
          label: t("sidebar.safetyLog"),
          icon: <AlertTriangle className={iconSize} />,
        },
        {
          to: "/admin/reports",
          label: t("sidebar.reports"),
          icon: <BarChart3 className={iconSize} />,
        },
      ];
    default:
      return [];
  }
};

export const Sidebar: React.FC<SidebarProps> = ({ role, onItemClick }) => {
  const { t } = useTranslation();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const navItems = getNavItems(role, t);

  return (
    <aside
      className={`hidden h-full border-r border-charcoal-200 bg-surface-raised transition-all md:flex md:flex-col ${
        isCollapsed ? "w-16" : "w-60"
      }`}
    >
      {/* Collapse Toggle */}
      <div className="flex justify-end border-b border-charcoal-100 p-2">
        <button
          type="button"
          onClick={() => setIsCollapsed((prev) => !prev)}
          className="rounded p-1.5 text-charcoal-500 hover:bg-surface-sunken hover:text-charcoal focus:outline-none focus:ring-2 focus:ring-primary"
          style={{ borderRadius: "5px" }}
          aria-label={isCollapsed ? t("sidebar.expand") : t("sidebar.collapse")}
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Nav Items */}
      <nav className="flex flex-1 flex-col gap-1 p-2">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/donor" || item.to === "/ngo" || item.to === "/driver" || item.to === "/admin"}
            onClick={onItemClick}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors border-l-4 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1 ${
                isActive
                  ? "border-primary text-charcoal font-semibold bg-surface-sunken"
                  : "border-transparent text-charcoal-600 hover:text-charcoal hover:bg-surface-sunken"
              } ${isCollapsed ? "justify-center" : ""}`
            }
            style={{ borderRadius: "4px" }}
            title={isCollapsed ? item.label : undefined}
          >
            {item.icon}
            {!isCollapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;