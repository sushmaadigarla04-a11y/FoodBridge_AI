import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export const ForbiddenPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center space-y-4 p-8 bg-surface-raised border border-charcoal-200 rounded-lg">
        <div className="w-16 h-16 rounded bg-red-50 border border-red-200 text-error flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-bold text-charcoal">403</h1>
        <h2 className="text-lg font-semibold text-charcoal">
          {t('errors.forbidden')}
        </h2>
        <p className="text-sm text-charcoal-500">
          {t('errors.unauthorized')}
        </p>
        <div className="pt-4 flex justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-white text-sm font-medium hover:bg-primary-600 transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('errors.goHome')}
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-4 py-2 rounded border border-charcoal-300 text-charcoal text-sm font-medium hover:bg-surface-sunken transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {t('nav.login')}
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForbiddenPage;
