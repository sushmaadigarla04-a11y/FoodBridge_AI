import React from 'react';
import { useTranslation } from 'react-i18next';
import { FileText } from 'lucide-react';

export const TermsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isTranslated = i18n.language !== 'en';

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
      <div className="bg-surface-raised border border-charcoal-200 rounded-lg p-6 sm:p-10 shadow-card">
        {/* Notice for non-English translations */}
        {isTranslated && (
          <div className="mb-6 p-4 rounded bg-amber-50 border border-amber-200 text-warning-800 text-sm">
            {t('legal.translationNotice')}
          </div>
        )}

        <div className="flex items-center gap-3 mb-6">
          <FileText className="w-8 h-8 text-primary" />
          <h1 className="text-2xl sm:text-3xl font-bold text-charcoal">
            {t('legal.termsOfService')}
          </h1>
        </div>

        <p className="text-xs text-charcoal-400 mb-8">
          {t('legal.lastUpdated', { date: 'November 2026' })}
        </p>

        <div className="space-y-6 text-sm text-charcoal-700 leading-relaxed">
          <section>
            <h2 className="text-base font-semibold text-charcoal mb-2">1. Acceptance of Terms</h2>
            <p>
              By registering on or using FoodBridge, you agree to comply with and be bound by these Terms of Service. If you disagree with any part, you may not access or use the platform.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-charcoal mb-2">2. Eligibility and Verification</h2>
            <p>
              Donors must represent legitimate commercial or domestic food providers. NGOs must be registered non-profit organizations, shelters, or kitchens, and must be verified by FoodBridge administrators before claiming any food listings.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-charcoal mb-2">3. Food Safety Declaration and Advisory Nature</h2>
            <p>
              Donors must provide a mandatory food safety declaration for each listing. The automated food safety assessment provided by FoodBridge is an advisory estimate based on time, temperature, and food type parameters. It does not replace physical inspection. NGOs and drivers bear an affirmative duty to inspect food upon pickup and arrival. Food assessed as unsafe cannot be listed or donated.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-charcoal mb-2">4. Legal and FSSAI Compliance</h2>
            <p>
              Users agree to adhere to applicable food safety guidelines, including Food Safety and Standards Authority of India (FSSAI) standards for surplus food distribution.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-charcoal mb-2">5. OTP and Chain of Custody</h2>
            <p>
              Pickup and delivery transfers must be validated through platform-generated one-time passwords (OTP). Handovers completed without OTP confirmation are not recognized as verified transfers.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-charcoal mb-2">6. Proof of Distribution</h2>
            <p>
              NGOs must submit valid proof photos, location, and recipient counts to complete each delivery. Photos must respect dignity and privacy, ensuring no identifiable minors are displayed without appropriate consent.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-charcoal mb-2">7. Limitation of Liability</h2>
            <p>
              FoodBridge acts purely as a logistics coordination tool connecting donors and verified NGOs. To the maximum extent permitted by Indian law, FoodBridge and [Company Name] disclaim liability for any food spoilage, illness, delay, or damage arising during or after transfer.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-charcoal mb-2">8. Governing Law and Disputes</h2>
            <p>
              These Terms are governed by the laws of India. Any disputes arising shall be subject to the exclusive jurisdiction of the competent courts in India.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
export default TermsPage;
