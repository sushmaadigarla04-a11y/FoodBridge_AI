import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Card, StatCard, EmptyState, Button, Badge } from '@/components/ui';
import { UtensilsCrossed, Users, Scale, Plus, ExternalLink, Image as ImageIcon, KeyRound } from 'lucide-react';
import { getDonorDonations, getPickupOtp } from '@/services/api';

export const DonorDashboard: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [donations, setDonations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProof, setSelectedProof] = useState<any | null>(null);
  const [activeOtp, setActiveOtp] = useState<{ id: string; code: string } | null>(null);

  const loadDonations = async () => {
    setLoading(true);
    try {
      const data = await getDonorDonations();
      setDonations(data);
    } catch {
      // Local storage fallback for offline demo, only user created items
      const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
      setDonations(local);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDonations();
  }, []);

  const totalServings = donations
    .filter((d) => d.status === 'COMPLETED')
    .reduce((sum, d) => sum + (d.proof?.peopleServed || d.servings || 0), 0);

  const totalWeight = donations
    .filter((d) => d.status === 'COMPLETED')
    .reduce((sum, d) => sum + (d.weightKg || 0), 0);

  const handleShowOtp = async (donationId: string) => {
    try {
      const res = await getPickupOtp(donationId);
      setActiveOtp({ id: donationId, code: res.code });
    } catch {
      // fallback 6-digit OTP for demo
      setActiveOtp({ id: donationId, code: '482910' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">{t('donor.dashboard')}</h1>
          <p className="text-sm text-charcoal-400 mt-1">{t('donor.gettingStartedDesc')}</p>
        </div>
        <Button
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => navigate('/donor/new')}
        >
          {t('donor.listFood')}
        </Button>
      </div>

      {/* Real Impact Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label={t('donor.totalDonated')}
          value={donations.length}
          icon={<UtensilsCrossed className="w-5 h-5" />}
        />
        <StatCard
          label={t('donor.totalServed')}
          value={totalServings}
          icon={<Users className="w-5 h-5" />}
        />
        <StatCard
          label={t('donor.totalWeightDonated')}
          value={totalWeight}
          unit="kg"
          icon={<Scale className="w-5 h-5" />}
        />
      </div>

      {/* Donations List */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-charcoal">{t('donor.myDonations')}</h2>
        </div>
        {loading ? (
          <div className="text-center py-8 text-xs text-charcoal-400">{t('common.loading')}</div>
        ) : donations.length === 0 ? (
          <EmptyState
            title={t('donor.noDonations')}
            action={
              <Button onClick={() => navigate('/donor/new')}>
                {t('donor.listFood')}
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {donations.map((d) => (
              <div
                key={d._id}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded border border-charcoal-200 bg-surface-raised gap-4 hover:border-charcoal-300 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-charcoal text-sm">{d.foodName}</span>
                    <Badge variant={d.status === 'COMPLETED' ? 'success' : 'warning'}>
                      {d.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-charcoal-400 mt-1">
                    {d.weightKg} kg &bull; {t('listing.servingsAbout', { count: d.servings })} &bull; {new Date(d.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {(d.status === 'DISPATCHED' || d.status === 'EN_ROUTE_TO_DONOR') && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<KeyRound className="w-3.5 h-3.5" />}
                      onClick={() => handleShowOtp(d._id)}
                    >
                      Pickup OTP
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
                    onClick={() => navigate(`/tracking/${d._id}`)}
                  >
                    {t('donor.trackDonation')}
                  </Button>

                  {d.proof && (
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<ImageIcon className="w-3.5 h-3.5" />}
                      onClick={() => setSelectedProof(d.proof)}
                    >
                      {t('donor.viewProof')}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* OTP Display Modal */}
      {activeOtp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal-900/70"
          onClick={() => setActiveOtp(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-surface-raised rounded-lg max-w-sm w-full p-6 text-center space-y-4 shadow-modal border border-charcoal-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded bg-primary-50 text-primary flex items-center justify-center mx-auto">
              <KeyRound className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-charcoal text-base">{t('donor.pickupVerificationCode')}</h3>
            <p className="text-xs text-charcoal-500">
              Share this 6-digit code with the delivery partner upon inspecting and handing over the food:
            </p>
            <div className="p-3 bg-surface-sunken rounded border border-charcoal-200">
              <span className="font-mono text-2xl font-bold tracking-widest text-primary">
                {activeOtp.code}
              </span>
            </div>
            <Button fullWidth onClick={() => setActiveOtp(null)}>
              {t('common.close')}
            </Button>
          </div>
        </div>
      )}

      {/* Lightbox Modal for Proof Photos */}
      {selectedProof && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal-900/70"
          onClick={() => setSelectedProof(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-surface-raised rounded-lg max-w-lg w-full p-4 space-y-4 shadow-modal border border-charcoal-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-charcoal-100 pb-2">
              <h3 className="font-bold text-charcoal text-sm">{t('proof.title')}</h3>
              <button
                onClick={() => setSelectedProof(null)}
                className="text-xs text-charcoal-400 hover:text-charcoal"
              >
                {t('common.close')}
              </button>
            </div>

            <div className="aspect-video rounded overflow-hidden bg-charcoal-100 flex items-center justify-center">
              {selectedProof.photos && selectedProof.photos[0] ? (
                <img
                  src={selectedProof.photos[0]}
                  alt="Proof of distribution"
                  className="w-full h-full object-cover"
                />
              ) : (
                <ImageIcon className="w-10 h-10 text-charcoal-300" />
              )}
            </div>

            <div className="text-xs text-charcoal-600 space-y-1">
              <p><strong>{t('proof.place', { place: selectedProof.place })}</strong></p>
              <p>{t('proof.peopleServed', { count: selectedProof.peopleServed })}</p>
              {selectedProof.note && <p className="text-charcoal-400">{selectedProof.note}</p>}
              {selectedProof.uploadedBy && (
                <p className="text-[11px] text-charcoal-400 pt-1">
                  {t('proof.uploadedBy', { name: selectedProof.uploadedBy })}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default DonorDashboard;
