import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Card, Button, Badge, EmptyState } from '@/components/ui';
import { Navigation, ExternalLink } from 'lucide-react';
import { getDonorDonations } from '@/services/api';

export const DonorTrackingPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [activeDonations, setActiveDonations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchActive = async () => {
      setLoading(true);
      try {
        const data = await getDonorDonations();
        const active = data.filter((d: any) => d.status !== 'COMPLETED' && d.status !== 'EXPIRED');
        setActiveDonations(active);
      } catch {
        const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
        const active = local.filter((d: any) => d.status !== 'COMPLETED' && d.status !== 'EXPIRED');
        setActiveDonations(active);
      } finally {
        setLoading(false);
      }
    };
    fetchActive();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-charcoal">{t('tracking.title')}</h1>
        <p className="text-sm text-charcoal-400 mt-1">
          Follow live delivery vehicles and collection progress in real time
        </p>
      </div>

      <Card>
        {loading ? (
          <div className="text-center py-8 text-xs text-charcoal-400">{t('common.loading')}</div>
        ) : activeDonations.length === 0 ? (
          <EmptyState
            title={t('common.noResults')}
            description="You currently have no food listings in transit."
          />
        ) : (
          <div className="space-y-3">
            {activeDonations.map((d) => (
              <div
                key={d._id}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded border border-charcoal-200 bg-surface-raised gap-4 hover:border-charcoal-300 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-charcoal text-sm">{d.foodName}</span>
                    <Badge variant="warning">{d.status}</Badge>
                  </div>
                  <p className="text-xs text-charcoal-500 mt-1">
                    Pickup: {d.pickupAddress}
                  </p>
                </div>

                <Button
                  size="sm"
                  leftIcon={<Navigation className="w-3.5 h-3.5" />}
                  onClick={() => navigate(`/tracking/${d._id}`)}
                >
                  {t('donor.trackDonation')}
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default DonorTrackingPage;
