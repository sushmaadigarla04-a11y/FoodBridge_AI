import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  ShieldCheck,
  Truck,
  Camera,
  ChevronDown,
  ChevronUp,
  UtensilsCrossed,
  Building2,
  Users,
} from 'lucide-react';
import { StatCard } from '@/components/ui';

const Hero3D = lazy(() => import('@/components/home/Hero3D'));

export const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [stats, setStats] = useState<{
    totalDonations: number;
    totalServings: number;
    totalWeightKg: number;
  }>({ totalDonations: 0, totalServings: 0, totalWeightKg: 0 });

  useEffect(() => {
    // Fetch real live impact counts from backend API
    fetch('/api/admin/stats')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setStats(data);
      })
      .catch(() => {
        // Fall back to zero (hidden when all zeros per spec)
      });
  }, []);

  const toggleFaq = (idx: number) => {
    setOpenFaq(openFaq === idx ? null : idx);
  };

  const hasStats = stats.totalDonations > 0;

  return (
    <div className="flex flex-col space-y-16 py-8">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-charcoal leading-tight">
              {t('home.heroHeadline')}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-charcoal-600 leading-relaxed">
              {t('home.heroSubtext')}
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link
                to="/register"
                className="inline-flex items-center justify-center rounded bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-600 transition-colors"
              >
                {t('home.ctaDonor')}
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center rounded border border-charcoal-200 bg-surface-raised px-6 py-3 text-sm font-semibold text-charcoal hover:bg-surface-sunken transition-colors"
              >
                {t('home.ctaNGO')}
              </Link>
            </div>
          </div>

          {/* 3D Isometric Scene beside headline */}
          <div className="w-full">
            <Suspense
              fallback={
                <div className="w-full h-64 bg-surface-sunken rounded-lg animate-pulse-soft" />
              }
            >
              <Hero3D />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Real Live Count Strip (Hidden when empty per spec) */}
      {hasStats && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label={t('home.totalDonations')}
              value={stats.totalDonations}
              icon={<UtensilsCrossed className="w-5 h-5" />}
            />
            <StatCard
              label={t('home.totalServings')}
              value={stats.totalServings}
              icon={<Users className="w-5 h-5" />}
            />
            <StatCard
              label={t('home.totalWeight')}
              value={stats.totalWeightKg}
              unit="kg"
              icon={<Truck className="w-5 h-5" />}
            />
          </div>
        </section>
      )}

      {/* 4-Step How It Works (SVG Icons) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-charcoal">
            {t('home.howItWorksTitle')}
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-surface-raised p-6 rounded-lg border border-charcoal-200 shadow-card transition-transform duration-200 hover:-rotate-1">
            <div className="w-10 h-10 rounded bg-primary-50 text-primary flex items-center justify-center mb-4">
              <ClipboardList className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-charcoal mb-2">
              {t('home.step1Title')}
            </h3>
            <p className="text-xs text-charcoal-600 leading-relaxed">
              {t('home.step1Desc')}
            </p>
          </div>

          <div className="bg-surface-raised p-6 rounded-lg border border-charcoal-200 shadow-card transition-transform duration-200 hover:rotate-1">
            <div className="w-10 h-10 rounded bg-primary-50 text-primary flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-charcoal mb-2">
              {t('home.step2Title')}
            </h3>
            <p className="text-xs text-charcoal-600 leading-relaxed">
              {t('home.step2Desc')}
            </p>
          </div>

          <div className="bg-surface-raised p-6 rounded-lg border border-charcoal-200 shadow-card transition-transform duration-200 hover:-rotate-1">
            <div className="w-10 h-10 rounded bg-primary-50 text-primary flex items-center justify-center mb-4">
              <Truck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-charcoal mb-2">
              {t('home.step3Title')}
            </h3>
            <p className="text-xs text-charcoal-600 leading-relaxed">
              {t('home.step3Desc')}
            </p>
          </div>

          <div className="bg-surface-raised p-6 rounded-lg border border-charcoal-200 shadow-card transition-transform duration-200 hover:rotate-1">
            <div className="w-10 h-10 rounded bg-primary-50 text-primary flex items-center justify-center mb-4">
              <Camera className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-charcoal mb-2">
              {t('home.step4Title')}
            </h3>
            <p className="text-xs text-charcoal-600 leading-relaxed">
              {t('home.step4Desc')}
            </p>
          </div>
        </div>
      </section>

      {/* Role Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-charcoal">
            {t('home.roleCardsTitle')}
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-surface-raised p-6 rounded-lg border border-charcoal-200 shadow-card">
            <UtensilsCrossed className="w-8 h-8 text-primary mb-3" />
            <h3 className="text-lg font-semibold text-charcoal mb-2">
              {t('home.roleDonor')}
            </h3>
            <p className="text-xs text-charcoal-600 leading-relaxed">
              {t('home.roleDonorDesc')}
            </p>
            <div className="mt-4">
              <Link to="/for-donors" className="text-xs font-medium text-primary hover:underline">
                {t('common.viewAll')} &rarr;
              </Link>
            </div>
          </div>

          <div className="bg-surface-raised p-6 rounded-lg border border-charcoal-200 shadow-card">
            <Building2 className="w-8 h-8 text-accent mb-3" />
            <h3 className="text-lg font-semibold text-charcoal mb-2">
              {t('home.roleNGO')}
            </h3>
            <p className="text-xs text-charcoal-600 leading-relaxed">
              {t('home.roleNGODesc')}
            </p>
            <div className="mt-4">
              <Link to="/for-ngos" className="text-xs font-medium text-primary hover:underline">
                {t('common.viewAll')} &rarr;
              </Link>
            </div>
          </div>

          <div className="bg-surface-raised p-6 rounded-lg border border-charcoal-200 shadow-card">
            <Truck className="w-8 h-8 text-primary mb-3" />
            <h3 className="text-lg font-semibold text-charcoal mb-2">
              {t('home.roleDriver')}
            </h3>
            <p className="text-xs text-charcoal-600 leading-relaxed">
              {t('home.roleDriverDesc')}
            </p>
            <div className="mt-4">
              <Link to="/for-drivers" className="text-xs font-medium text-primary hover:underline">
                {t('common.viewAll')} &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-charcoal">
            {t('home.faqTitle')}
          </h2>
        </div>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="bg-surface-raised rounded border border-charcoal-200 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => toggleFaq(idx)}
                className="w-full flex items-center justify-between p-4 text-left font-medium text-sm text-charcoal hover:bg-surface-sunken transition-colors"
              >
                <span>{t(`home.faq${idx}Q`)}</span>
                {openFaq === idx ? (
                  <ChevronUp className="w-4 h-4 text-charcoal-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-charcoal-400" />
                )}
              </button>
              {openFaq === idx && (
                <div className="p-4 pt-0 text-xs text-charcoal-600 border-t border-charcoal-100 bg-surface">
                  {t(`home.faq${idx}A`)}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
export default HomePage;
