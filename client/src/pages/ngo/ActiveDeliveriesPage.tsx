import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, Badge, Modal, Input, FileDropzone, EmptyState } from '@/components/ui';
import { Truck, KeyRound, Image as ImageIcon, MapPin, CheckCircle, RefreshCw } from 'lucide-react';
import { getNGOFeed, dispatchDriver, getArrivalOtp, submitDistributionProof } from '@/services/api';

export const ActiveDeliveriesPage: React.FC = () => {
  const { t } = useTranslation();
  const [activeItems, setActiveItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Dispatch modal
  const [dispatchItem, setDispatchItem] = useState<any | null>(null);
  const [selectedDriverId, setSelectedDriverId] = useState('d1');

  // Arrival OTP Modal
  const [arrivalOtp, setArrivalOtp] = useState<{ id: string; code: string } | null>(null);

  // Proof Modal
  const [proofItem, setProofItem] = useState<any | null>(null);
  const [proofPhotos, setProofPhotos] = useState<File[]>([]);
  const [peopleServed, setPeopleServed] = useState(50);
  const [distributionPlace, setDistributionPlace] = useState('Anna Nagar Community Kitchen, Madurai');
  const [proofConsent, setProofConsent] = useState(false);
  const [proofError, setProofError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Demo drivers for selection
  const drivers = [
    { id: 'd1', name: 'Raju Selvam', phone: '9876543213', vehicle: 'Auto TN-59-CD-5678 (100 kg)' },
    { id: 'd2', name: 'Murugan K.', phone: '9876543214', vehicle: 'Van TN-59-EF-9012 (450 kg)' },
  ];

  const loadData = async () => {
    setLoading(true);
    try {
      const feed = await getNGOFeed();
      const active = feed.filter((l: any) => l.status !== 'LISTED' && l.status !== 'COMPLETED');
      setActiveItems(active);
    } catch {
      const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
      const active = local.filter((l: any) => l.status !== 'LISTED' && l.status !== 'COMPLETED');
      setActiveItems(active);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleConfirmDispatch = async () => {
    if (!dispatchItem) return;
    setActionLoading(true);
    try {
      await dispatchDriver(dispatchItem._id, selectedDriverId, 'v1');
    } catch {
      // update local
      const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
      const updated = local.map((l: any) =>
        l._id === dispatchItem._id ? { ...l, status: 'DISPATCHED' } : l
      );
      localStorage.setItem('foodbridge_demo_listings', JSON.stringify(updated));
    }
    setActiveItems((prev) =>
      prev.map((i) => (i._id === dispatchItem._id ? { ...i, status: 'DISPATCHED' } : i))
    );
    setDispatchItem(null);
    setActionLoading(false);
  };

  const handleShowArrivalOtp = async (donationId: string) => {
    try {
      const res = await getArrivalOtp(donationId);
      setArrivalOtp({ id: donationId, code: res.code });
    } catch {
      setArrivalOtp({ id: donationId, code: '739201' });
    }
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofConsent) {
      setProofError(t('driver.proofConsentRequired'));
      return;
    }
    if (proofPhotos.length === 0) {
      setProofError(t('driver.proofRequired'));
      return;
    }
    if (!proofItem) return;

    setActionLoading(true);
    const photoUrls = proofPhotos.map((f) => URL.createObjectURL(f));

    try {
      await submitDistributionProof(proofItem._id, {
        peopleServed,
        place: distributionPlace,
        photos: photoUrls,
      });
    } catch {
      // update local
      const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
      const updated = local.map((l: any) =>
        l._id === proofItem._id
          ? {
              ...l,
              status: 'COMPLETED',
              proof: {
                photos: photoUrls,
                peopleServed,
                place: distributionPlace,
                uploadedAt: new Date().toISOString(),
              },
            }
          : l
      );
      localStorage.setItem('foodbridge_demo_listings', JSON.stringify(updated));
    }

    setActiveItems((prev) => prev.filter((i) => i._id !== proofItem._id));
    setProofItem(null);
    setActionLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">{t('ngo.activeDeliveries')}</h1>
          <p className="text-sm text-charcoal-400 mt-1">
            Dispatch drivers, verify arrival at distribution kitchen, and submit meal proof
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
          onClick={loadData}
        >
          {t('common.retry')}
        </Button>
      </div>

      <Card>
        {loading ? (
          <div className="text-center py-8 text-xs text-charcoal-400">{t('common.loading')}</div>
        ) : activeItems.length === 0 ? (
          <EmptyState
            title={t('common.noResults')}
            description="No claimed donations are currently in progress. Browse nearby listings to claim food."
          />
        ) : (
          <div className="space-y-3">
            {activeItems.map((item) => (
              <div
                key={item._id}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded border border-charcoal-200 bg-surface-raised gap-4 hover:border-charcoal-300 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-charcoal text-sm">{item.foodName}</span>
                    <Badge variant="warning">{item.status}</Badge>
                  </div>
                  <p className="text-xs text-charcoal-500 mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-charcoal-400" />
                    Pickup: {item.pickupAddress}
                  </p>
                  <p className="text-xs text-charcoal-500">
                    {item.weightKg} kg &bull; {t('listing.servingsAbout', { count: item.servings })}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {item.status === 'CLAIMED' && (
                    <Button
                      size="sm"
                      leftIcon={<Truck className="w-3.5 h-3.5" />}
                      onClick={() => setDispatchItem(item)}
                    >
                      {t('ngo.dispatch')}
                    </Button>
                  )}

                  {(item.status === 'EN_ROUTE_TO_DISTRIBUTION' || item.status === 'PICKED_UP') && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<KeyRound className="w-3.5 h-3.5" />}
                      onClick={() => handleShowArrivalOtp(item._id)}
                    >
                      Arrival OTP
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<ImageIcon className="w-3.5 h-3.5" />}
                    onClick={() => {
                      setProofItem(item);
                      setProofPhotos([]);
                      setProofError(null);
                    }}
                  >
                    {t('ngo.proofUpload')}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Dispatch Driver Modal */}
      {dispatchItem && (
        <Modal
          isOpen={true}
          onClose={() => setDispatchItem(null)}
          title={t('ngo.dispatch')}
          footer={
            <>
              <Button variant="secondary" onClick={() => setDispatchItem(null)}>
                {t('common.cancel')}
              </Button>
              <Button onClick={handleConfirmDispatch} loading={actionLoading}>
                {t('ngo.dispatch')}
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <p className="text-xs text-charcoal-600">
              Select an available driver with matching vehicle capacity for{' '}
              <strong>{dispatchItem.foodName}</strong> ({dispatchItem.weightKg} kg):
            </p>
            <div className="space-y-2">
              {drivers.map((d) => (
                <label
                  key={d.id}
                  className={`flex items-center justify-between p-3 rounded border cursor-pointer ${
                    selectedDriverId === d.id ? 'border-primary bg-surface-sunken' : 'border-charcoal-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="driver"
                      checked={selectedDriverId === d.id}
                      onChange={() => setSelectedDriverId(d.id)}
                      className="text-primary focus:ring-primary"
                    />
                    <div>
                      <p className="text-xs font-bold text-charcoal">{d.name}</p>
                      <p className="text-[11px] text-charcoal-400">{d.vehicle}</p>
                    </div>
                  </div>
                  <Badge variant="success" className="text-[10px]">{t('driver.online')}</Badge>
                </label>
              ))}
            </div>
          </div>
        </Modal>
      )}

      {/* Arrival OTP Modal */}
      {arrivalOtp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal-900/70"
          onClick={() => setArrivalOtp(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-surface-raised rounded-lg max-w-sm w-full p-6 text-center space-y-4 shadow-modal border border-charcoal-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded bg-accent-50 text-accent flex items-center justify-center mx-auto">
              <KeyRound className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-charcoal text-base">{t('driver.arrivalOTP')}</h3>
            <p className="text-xs text-charcoal-500">
              Provide this arrival code to the driver upon delivery at your distribution point:
            </p>
            <div className="p-3 bg-surface-sunken rounded border border-charcoal-200">
              <span className="font-mono text-2xl font-bold tracking-widest text-accent">
                {arrivalOtp.code}
              </span>
            </div>
            <Button fullWidth onClick={() => setArrivalOtp(null)}>
              {t('common.close')}
            </Button>
          </div>
        </div>
      )}

      {/* Distribution Proof Modal */}
      {proofItem && (
        <Modal
          isOpen={true}
          onClose={() => setProofItem(null)}
          title={t('driver.uploadProof')}
        >
          <form onSubmit={handleSubmitProof} className="space-y-4">
            <Input
              label={t('driver.peopleServed')}
              type="number"
              min="1"
              required
              value={peopleServed}
              onChange={(e) => setPeopleServed(parseInt(e.target.value, 10) || 0)}
            />

            <Input
              label={t('driver.proofPlace')}
              required
              value={distributionPlace}
              onChange={(e) => setDistributionPlace(e.target.value)}
            />

            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                {t('driver.proofPhotos')}
              </label>
              <FileDropzone
                maxFiles={5}
                files={proofPhotos}
                onChange={setProofPhotos}
              />
            </div>

            <div className="p-3 bg-surface-sunken border border-charcoal-200 rounded flex items-start gap-2">
              <input
                id="ngo-proof-consent"
                type="checkbox"
                checked={proofConsent}
                onChange={(e) => setProofConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-charcoal-300 text-primary focus:ring-primary"
              />
              <label htmlFor="ngo-proof-consent" className="text-xs text-charcoal-600 leading-relaxed">
                {t('driver.proofConsent')}
              </label>
            </div>

            {proofError && (
              <p className="text-xs text-error font-medium">{proofError}</p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setProofItem(null)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" loading={actionLoading}>
                {t('common.submit')}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default ActiveDeliveriesPage;
