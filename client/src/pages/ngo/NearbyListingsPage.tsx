import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, Modal, CountdownTimer, EmptyState } from '@/components/ui';
import {
  MapPin,
  Truck,
  ShieldAlert,
  Navigation,
  Users,
  Scale,
  RefreshCw,
  Image as ImageIcon,
} from 'lucide-react';
import { getNGOFeed, claimDonation } from '@/services/api';
import { getCurrentUser } from '@/utils/auth';

export const NearbyListingsPage: React.FC = () => {
  const { t } = useTranslation();
  const currentUser = getCurrentUser();
  const isVerified = currentUser?.isVerified !== false;

  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedListing, setSelectedListing] = useState<any | null>(null);
  const [claimModalOpen, setClaimModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const loadFeed = async () => {
    setLoading(true);
    try {
      const data = await getNGOFeed();
      setListings(data.filter((l: any) => l.status === 'LISTED'));
    } catch {
      // Local demo fallback: read user created listings that are in LISTED status
      const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
      setListings(local.filter((l: any) => l.status === 'LISTED'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed();
    // Refetch on tab focus and every 30s per Task 3
    const interval = setInterval(loadFeed, 30000);
    const onFocus = () => loadFeed();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const handleClaim = (item: any) => {
    setSelectedListing(item);
    setClaimModalOpen(true);
  };

  const confirmClaim = async () => {
    if (!selectedListing) return;
    setActionLoading(true);
    try {
      await claimDonation(selectedListing._id);
    } catch {
      // update local
      const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
      const updated = local.map((l: any) =>
        l._id === selectedListing._id ? { ...l, status: 'CLAIMED' } : l
      );
      localStorage.setItem('foodbridge_demo_listings', JSON.stringify(updated));
    }
    setListings((prev) => prev.filter((l) => l._id !== selectedListing._id));
    setClaimModalOpen(false);
    setActionLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">{t('ngo.nearbyListings')}</h1>
          <p className="text-sm text-charcoal-400 mt-1">{t('ngo.availableSurplusSubtitle')}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
          onClick={loadFeed}
        >
          {t('common.retry')}
        </Button>
      </div>

      {!isVerified && (
        <div className="p-4 rounded bg-amber-50 border border-amber-200 flex items-start gap-3 text-warning-800 text-sm">
          <ShieldAlert className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
          <p className="font-semibold">{t('ngo.verificationRequired')}</p>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-sm text-charcoal-400">{t('common.loading')}</div>
      ) : listings.length === 0 ? (
        <Card>
          <EmptyState
            title={t('ngo.noListingsNearby')}
            description="New donations listed by donors within your service radius will appear here automatically."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listings.map((item) => {
            const isNearExpiry = item.assessment?.status === 'NEAR_EXPIRY';
            const hasPhotos = item.photos && item.photos.length > 0;

            return (
              <Card key={item._id} className="flex flex-col justify-between space-y-4">
                <div>
                  <div className="relative aspect-video rounded overflow-hidden bg-charcoal-100 mb-3 flex items-center justify-center">
                    {hasPhotos ? (
                      <img
                        src={item.photos[0]}
                        alt={item.foodName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-charcoal-400">
                        <ImageIcon className="w-8 h-8 mb-1" />
                        <span className="text-[10px]">No photo provided</span>
                      </div>
                    )}
                    {isNearExpiry && (
                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded text-xs font-semibold bg-red-600 text-white">
                        {t('ngo.urgentLabel')}
                      </div>
                    )}
                    {item.bestBefore && (
                      <div className="absolute bottom-2 right-2">
                        <CountdownTimer targetDate={item.bestBefore} />
                      </div>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-charcoal">{item.foodName}</h3>
                  <p className="text-xs text-charcoal-500 mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-charcoal-400 flex-shrink-0" />
                    <span className="truncate">{item.pickupAddress}</span>
                  </p>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-charcoal-600">
                    <div className="flex items-center gap-1">
                      <Scale className="w-3.5 h-3.5 text-primary" />
                      <span>{item.weightKg} kg</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-primary" />
                      <span>{t('listing.servingsAbout', { count: item.servings })}</span>
                    </div>
                    {item.distanceKm != null && !isNaN(item.distanceKm) && (
                      <div className="flex items-center gap-1">
                        <Navigation className="w-3.5 h-3.5 text-accent" />
                        <span>{item.distanceKm.toFixed(1)} km away</span>
                      </div>
                    )}
                    {item.vehicleRecommendation && (
                      <div className="flex items-center gap-1">
                        <Truck className="w-3.5 h-3.5 text-primary" />
                        <span className="capitalize">{item.vehicleRecommendation}</span>
                      </div>
                    )}
                  </div>

                  {item.estimatedFuelCost != null && !isNaN(item.estimatedFuelCost) && item.estimatedFuelCost > 0 && (
                    <p className="mt-2 text-[11px] text-charcoal-400">
                      {t('listing.estimatedFuel')}: Rs. {item.estimatedFuelCost} (Estimate)
                    </p>
                  )}
                </div>

                <Button
                  fullWidth
                  disabled={!isVerified}
                  onClick={() => handleClaim(item)}
                >
                  {t('ngo.claim')}
                </Button>
              </Card>
            );
          })}
        </div>
      )}

      {/* Claim Confirmation Modal */}
      <Modal
        isOpen={claimModalOpen}
        onClose={() => setClaimModalOpen(false)}
        title={t('ngo.claim')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setClaimModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={confirmClaim} loading={actionLoading}>
              {t('ngo.claim')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-charcoal-600 leading-relaxed">{t('ngo.claimConfirm')}</p>
      </Modal>
    </div>
  );
};

export default NearbyListingsPage;
