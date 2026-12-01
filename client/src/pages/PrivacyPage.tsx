import React from 'react';
import { useTranslation } from 'react-i18next';
import { Shield } from 'lucide-react';

export const PrivacyPage: React.FC = () => {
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
          <Shield className="w-8 h-8 text-primary" />
          <h1 className="text-2xl sm:text-3xl font-bold text-charcoal">
            {t('legal.privacyPolicy')}
          </h1>
        </div>

        <p className="text-xs text-charcoal-400 mb-8">
          {t('legal.lastUpdated', { date: 'November 2026' })}
        </p>

        <div className="space-y-6 text-sm text-charcoal-700 leading-relaxed">
          <section>
            <h2 className="text-base font-semibold text-charcoal mb-2">1. Overview</h2>
            <p>
              FoodBridge operated by [Company Name] is committed to protecting your personal data in accordance with India Digital Personal Data Protection Act 2023 (DPDPA). This Privacy Policy explains what information we collect, why we collect it, how it is shared, and your rights regarding your data.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-charcoal mb-2">2. Information We Collect</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Account Information:</strong> Name, email address, phone number, organization name, organization type.</li>
              <li><strong>Addresses:</strong> Pickup addresses for donors, registered distribution address and operational radius for NGOs.</li>
              <li><strong>Live Location:</strong> Driver GPS coordinates collected strictly during active delivery assignments with high accuracy, stopping immediately upon delivery completion. We never track location when offline or outside active jobs.</li>
              <li><strong>Food Listing Photos:</strong> Photos of surplus food uploaded by donors for human verification.</li>
              <li><strong>Distribution Proof Photos:</strong> Photos uploaded by NGOs or drivers confirming meal handover, strictly requiring non-identifiable children and prior consent of photographed individuals.</li>
              <li><strong>Technical Logs:</strong> OTP verification attempt logs, status transition timestamps, audit records.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-charcoal mb-2">3. Purpose and Legal Basis</h2>
            <p>
              We process personal data solely for facilitating the timely collection, transportation, and verified distribution of surplus food. The legal basis under DPDPA 2023 is explicit user consent provided during account registration and food listing.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-charcoal mb-2">4. Data Sharing and Disclosure</h2>
            <p>
              We never sell your personal data. Data is shared exclusively on a need-to-know basis between the donor, the claiming NGO, and the assigned driver strictly for completing an active donation transaction.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-charcoal mb-2">5. Data Retention</h2>
            <p>
              Account information is retained as long as your account remains active. Operational event logs and proof photos are retained for safety compliance and impact verification for up to 3 years.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-charcoal mb-2">6. Your Rights</h2>
            <p>
              Under Indian law, you have the right to access your data, request correction of inaccurate data, withdraw consent, and request erasure of your personal data subject to regulatory obligations.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-charcoal mb-2">7. Children and Photography of Minors</h2>
            <p>
              FoodBridge strictly prohibits the distribution of identifiable photos of minors. All proof photo uploads require an explicit affirmation that no identifiable children are shown without legal guardian consent.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-charcoal mb-2">8. Grievance Officer</h2>
            <p>
              For privacy queries or complaints, contact our Grievance Officer at [Grievance Email], [Company Address], India.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
export default PrivacyPage;
