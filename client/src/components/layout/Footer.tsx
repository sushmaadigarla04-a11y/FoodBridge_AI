import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export const Footer: React.FC = () => {
  const { t } = useTranslation();

  return (
    <footer className="w-full bg-charcoal-800 text-charcoal-200">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-white">FoodBridge</h2>
            <p className="mt-1 text-xs text-charcoal-400">
              {t("home.heroSubtext")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-charcoal-300">
            <Link to="/privacy" className="hover:text-white transition-colors">
              {t("footer.privacyPolicy")}
            </Link>
            <Link to="/terms" className="hover:text-white transition-colors">
              {t("footer.termsOfService")}
            </Link>
            <Link to="/contact" className="hover:text-white transition-colors">
              {t("footer.contact")}
            </Link>
          </div>
        </div>

        <div className="mt-6 border-t border-charcoal-700 pt-4 text-center">
          <p className="text-xs text-charcoal-400">
            {t("footer.copyright")}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
