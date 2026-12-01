import React from "react";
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
  Package,
  ClipboardList,
  Navigation,
  ShieldCheck,
  AlertTriangle,
  BarChart3,
  User,
} from "lucide-react";

type UserRole = "donor" | "ngo" | "driver" | "admin";

interface MobileTabBarProps {
  role: UserRole;
  onTabClick?: () => void;
}

interface TabItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

const iconSize = "h-5 w-5";

const getTabItems = (
  role: UserRole,
  t: (key: string) => string
): TabItem[] => {
  switch (role) {
    case "donor":
      return [
        {
          to: "/donor",
          label: t("tabs.dashboard"),
          icon: <LayoutDashboard className={iconSize} />,
        },
        {
          to: "/donor/new",
          label: t("tabs.listFood"),
          icon: <PlusCircle className={iconSize} />,
        },
        {
          to: "/donor/my-donations",
          label: t("tabs.myDonations"),
          icon: <Gift className={iconSize} />,
        },
        {
          to: "/donor/tracking",
          label: t("tabs.tracking"),
          icon: <Navigation className={iconSize} />,
        },
        {
          to: "/donor/profile",
          label: t("tabs.profile"),
          icon: <User className={iconSize} />,
        },
      ];
    case "ngo":
      return [
        {
          to: "/ngo",
          label: t("tabs.dashboard"),
          icon: <LayoutDashboard className={iconSize} />,
        },
        {
          to: "/ngo/nearby",
          label: t("tabs.nearbyListings"),
          icon: <MapPin className={iconSize} />,
        },
        {
          to: "/ngo/active-deliveries",
          label: t("tabs.activeDeliveries"),
          icon: <Package className={iconSize} />,
        },
        {
          to: "/ngo/fleet",
          label: t("tabs.fleet"),
          icon: <Truck className={iconSize} />,
        },
        {
          to: "/ngo/drivers",
          label: t("tabs.drivers"),
          icon: <Users className={iconSize} />,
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
            label: t("tabs.profile"),
            icon: <User className={iconSize} />,
          },
        ];
      }
      return [
        {
          to: "/driver",
          label: t("tabs.dashboard"),
          icon: <LayoutDashboard className={iconSize} />,
        },
        {
          to: "/driver/my-jobs",
          label: t("tabs.myJobs"),
          icon: <ClipboardList className={iconSize} />,
        },
        {
          to: "/driver/active-job",
          label: t("tabs.activeJob"),
          icon: <Navigation className={iconSize} />,
        },
        {
          to: "/driver/history",
          label: t("tabs.history"),
          icon: <History className={iconSize} />,
        },
        {
          to: "/driver/profile",
          label: t("tabs.profile"),
          icon: <User className={iconSize} />,
        },
      ];
    }
    case "admin":
      return [
        {
          to: "/admin",
          label: t("tabs.dashboard"),
          icon: <LayoutDashboard className={iconSize} />,
        },
        {
          to: "/admin/verify-ngos",
          label: t("tabs.verifyNGOs"),
          icon: <ShieldCheck className={iconSize} />,
        },
        {
          to: "/admin/users",
          label: t("tabs.users"),
          icon: <Users className={iconSize} />,
        },
        {
          to: "/admin/donations",
          label: t("tabs.donations"),
          icon: <Gift className={iconSize} />,
        },
        {
          to: "/admin/reports",
          label: t("tabs.reports"),
          icon: <BarChart3 className={iconSize} />,
        },
      ];
    default:
      return [];
  }
};

export const MobileTabBar: React.FC<MobileTabBarProps> = ({ role, onTabClick }) => {
  const { t } = useTranslation();
  const tabItems = getTabItems(role, t);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-charcoal-200 bg-surface-raised md:hidden shadow-lg">
      <div className="flex items-center justify-around">
        {tabItems.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.to === "/donor" || tab.to === "/ngo" || tab.to === "/driver" || tab.to === "/admin"}
            onClick={onTabClick}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 py-2 text-xs transition-colors ${
                isActive
                  ? "font-semibold text-primary border-t-2 border-primary"
                  : "text-charcoal-500 hover:text-charcoal"
              }`
            }
          >
            {tab.icon}
            <span className="truncate max-w-[64px] text-[10px]">{tab.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
};

export default MobileTabBar;