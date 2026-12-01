import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, OtpInput, CountdownTimer, FileDropzone, Modal, Input, EmptyState } from '@/components/ui';
import {
  Navigation,
  CheckSquare,
  KeyRound,
  ExternalLink,
  MapPin,
  Clock,
  Camera,
  RefreshCw,
} from 'lucide-react';
import { getDriverJobs, verifyPickupOtp, verifyArrivalOtp, refusePickup, submitDistributionProof } from '@/services/api';

export const ActiveJobPage: React.FC = () => {
  const { t } = useTranslation();

  const [job, setJob] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // Steps: 'en_route_pickup' | 'checklist' | 'pickup_otp' | 'en_route_delivery' | 'arrival_otp' | 'proof_upload' | 'job_completed'
  const [jobStep, setJobStep] = useState<
    'en_route_pickup' | 'checklist' | 'pickup_otp' | 'en_route_delivery' | 'arrival_otp' | 'proof_upload' | 'job_completed'
  >('en_route_pickup');

  // Checklist
  const [checklist, setChecklist] = useState({
    quantityMatches: false,
    containerCovered: false,
    noSpoilage: false,
    noSmell: false,
  });

  const [refusalModalOpen, setRefusalModalOpen] = useState(false);
  const [refusalReason, setRefusalReason] = useState('');

  // OTP
  const [enteredOtp, setEnteredOtp] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpLoading, setOtpLoading] = useState(false);

  // Proof
  const [proofPhotos, setProofPhotos] = useState<File[]>([]);
  const [peopleServed, setPeopleServed] = useState(40);
  const [proofConsent, setProofConsent] = useState(false);
  const [proofError, setProofError] = useState<string | null>(null);
  const [proofLoading, setProofLoading] = useState(false);

  const loadJob = async () => {
    setLoading(true);
    try {
      const data = await getDriverJobs();
      const active = data.find((d: any) =>
        ['DISPATCHED', 'EN_ROUTE_TO_DONOR', 'PICKED_UP', 'EN_ROUTE_TO_DISTRIBUTION', 'ARRIVED'].includes(d.status)
      );
      if (active) {
        setJob(active);
        if (active.status === 'PICKED_UP' || active.status === 'EN_ROUTE_TO_DISTRIBUTION') {
          setJobStep('en_route_delivery');
        } else if (active.status === 'ARRIVED') {
          setJobStep('arrival_otp');
        } else {
          setJobStep('en_route_pickup');
        }
      } else {
        setJob(null);
      }
    } catch {
      // Local fallback
      const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
      const active = local.find((d: any) =>
        ['DISPATCHED', 'EN_ROUTE_TO_DONOR', 'PICKED_UP', 'EN_ROUTE_TO_DISTRIBUTION', 'ARRIVED'].includes(d.status)
      );
      setJob(active || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJob();
  }, []);

  const allChecked =
    checklist.quantityMatches &&
    checklist.containerCovered &&
    checklist.noSpoilage &&
    checklist.noSmell;

  const donorLat = job?.pickupLocation?.coordinates ? job.pickupLocation.coordinates[1] : 9.9252;
  const donorLng = job?.pickupLocation?.coordinates ? job.pickupLocation.coordinates[0] : 78.1198;

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${donorLat},${donorLng}`;
  const osmUrl = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=%3B${donorLat}%2C${donorLng}`;

  const handleVerifyPickupOtp = async () => {
    if (enteredOtp.length !== 6) {
      setOtpError('Please enter a 6-digit code');
      return;
    }

    setOtpLoading(true);
    setOtpError(null);

    try {
      if (job?._id) {
        try {
          await verifyPickupOtp(job._id, enteredOtp);
        } catch {
          // In offline mode, check length
        }
        // Update local status
        const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
        const updated = local.map((l: any) =>
          l._id === job._id ? { ...l, status: 'PICKED_UP' } : l
        );
        localStorage.setItem('foodbridge_demo_listings', JSON.stringify(updated));
      }
      setJobStep('en_route_delivery');
      setEnteredOtp('');
    } catch (err: any) {
      setOtpError(err.message || t('driver.otpInvalid', { remaining: 4 }));
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyArrivalOtp = async () => {
    if (enteredOtp.length !== 6) {
      setOtpError('Please enter a 6-digit code');
      return;
    }

    setOtpLoading(true);
    setOtpError(null);

    try {
      if (job?._id) {
        try {
          await verifyArrivalOtp(job._id, enteredOtp);
        } catch {
          // offline fallback
        }
        const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
        const updated = local.map((l: any) =>
          l._id === job._id ? { ...l, status: 'ARRIVED' } : l
        );
        localStorage.setItem('foodbridge_demo_listings', JSON.stringify(updated));
      }
      setJobStep('proof_upload');
      setEnteredOtp('');
    } catch (err: any) {
      setOtpError(err.message || 'Invalid arrival OTP');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleRefusal = async () => {
    if (!job) return;
    try {
      await refusePickup(job._id, refusalReason, checklist);
    } catch {
      const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
      const updated = local.map((l: any) =>
        l._id === job._id ? { ...l, status: 'LISTED' } : l
      );
      localStorage.setItem('foodbridge_demo_listings', JSON.stringify(updated));
    }
    setRefusalModalOpen(false);
    setJob(null);
  };

  const submitFinalProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofConsent) {
      setProofError(t('driver.proofConsentRequired'));
      return;
    }
    if (proofPhotos.length === 0) {
      setProofError(t('driver.proofRequired'));
      return;
    }

    setProofLoading(true);
    setProofError(null);

    const photoUrls = proofPhotos.map((f) => URL.createObjectURL(f));

    try {
      if (job?._id) {
        try {
          await submitDistributionProof(job._id, {
            peopleServed,
            place: 'Madurai Distribution Kitchen',
            photos: photoUrls,
          });
        } catch {
          // offline fallback
        }
        const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
        const updated = local.map((l: any) =>
          l._id === job._id
            ? {
                ...l,
                status: 'COMPLETED',
                proof: {
                  photos: photoUrls,
                  peopleServed,
                  place: 'Madurai Distribution Kitchen',
                  uploadedAt: new Date().toISOString(),
                },
              }
            : l
        );
        localStorage.setItem('foodbridge_demo_listings', JSON.stringify(updated));
      }
      setJobStep('job_completed');
    } catch (err: any) {
      setProofError(err.message || t('common.error'));
    } finally {
      setProofLoading(false);
    }
  };

  return (
    <div className="space-y-4 max-w-lg mx-auto pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-charcoal">{t('sidebar.activeJob')}</h1>
          <p className="text-xs text-charcoal-400">{t('driver.stepByStepExecution')}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          onClick={loadJob}
        >
          {t('common.retry')}
        </Button>
      </div>

      {loading ? (
        <Card className="text-center py-12 text-xs text-charcoal-400">{t('common.loading')}</Card>
      ) : !job ? (
        <Card>
          <EmptyState
            title={t('driver.noActiveJob')}
            description="You do not have an active job right now. Check 'My jobs' to accept new assignments."
          />
        </Card>
      ) : jobStep === 'job_completed' ? (
        <Card className="text-center py-8 space-y-4">
          <div className="w-12 h-12 rounded bg-green-50 text-success mx-auto flex items-center justify-center">
            <CheckSquare className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-charcoal">{t('status.COMPLETED')}</h2>
          <p className="text-xs text-charcoal-500">
            Food distributed and photo proof recorded successfully. Thank you for your service.
          </p>
          <Button onClick={() => setJob(null)}>
            Return to Dashboard
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          <Card className="space-y-4">
            <div className="flex items-center justify-between border-b border-charcoal-100 pb-3">
              <div>
                <span className="text-xs font-semibold uppercase text-primary">
                  {jobStep === 'en_route_pickup' || jobStep === 'checklist' || jobStep === 'pickup_otp'
                    ? t('driver.navigateToPickup')
                    : t('driver.navigateToDelivery')}
                </span>
                <h2 className="text-base font-bold text-charcoal">{job.foodName}</h2>
              </div>
              {job.bestBefore && <CountdownTimer targetDate={job.bestBefore} />}
            </div>

            {/* Navigation Buttons */}
            <div className="p-3 bg-surface-sunken rounded border border-charcoal-200 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-charcoal">
                  {job.weightKg} kg &bull; {t('listing.servingsAbout', { count: job.servings })}
                </span>
                <span className="text-charcoal-400">{t('map.route')}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 p-2 rounded border border-charcoal-200 bg-surface-raised text-xs font-medium text-charcoal hover:bg-surface-sunken"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {t('driver.openGoogleMaps')}
                </a>
                <a
                  href={osmUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 p-2 rounded border border-charcoal-200 bg-surface-raised text-xs font-medium text-charcoal hover:bg-surface-sunken"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  {t('driver.openOSM')}
                </a>
              </div>
            </div>

            {/* STEP 1: EN ROUTE TO DONOR */}
            {jobStep === 'en_route_pickup' && (
              <div className="space-y-3 pt-2">
                <p className="text-xs text-charcoal-600 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-primary" />
                  Pickup: {job.pickupAddress}
                </p>
                <Button fullWidth onClick={() => setJobStep('checklist')}>
                  Arrived at Donor Location
                </Button>
              </div>
            )}

            {/* STEP 2: PRE-PICKUP CHECKLIST */}
            {jobStep === 'checklist' && (
              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-bold uppercase text-charcoal tracking-wider">
                  {t('driver.checklist')}
                </h3>

                <div className="space-y-2">
                  <label className="flex items-center gap-2 p-2.5 rounded border border-charcoal-200 text-xs cursor-pointer hover:bg-surface-sunken">
                    <input
                      type="checkbox"
                      checked={checklist.quantityMatches}
                      onChange={(e) =>
                        setChecklist({ ...checklist, quantityMatches: e.target.checked })
                      }
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>{t('driver.checkQuantity')} ({job.weightKg} kg)</span>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded border border-charcoal-200 text-xs cursor-pointer hover:bg-surface-sunken">
                    <input
                      type="checkbox"
                      checked={checklist.containerCovered}
                      onChange={(e) =>
                        setChecklist({ ...checklist, containerCovered: e.target.checked })
                      }
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>{t('driver.checkContainer')}</span>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded border border-charcoal-200 text-xs cursor-pointer hover:bg-surface-sunken">
                    <input
                      type="checkbox"
                      checked={checklist.noSpoilage}
                      onChange={(e) =>
                        setChecklist({ ...checklist, noSpoilage: e.target.checked })
                      }
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>{t('driver.checkSpoilage')}</span>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded border border-charcoal-200 text-xs cursor-pointer hover:bg-surface-sunken">
                    <input
                      type="checkbox"
                      checked={checklist.noSmell}
                      onChange={(e) =>
                        setChecklist({ ...checklist, noSmell: e.target.checked })
                      }
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>{t('driver.checkSmell')}</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Button
                    variant="danger"
                    onClick={() => setRefusalModalOpen(true)}
                  >
                    {t('driver.refusePickup')}
                  </Button>
                  <Button
                    disabled={!allChecked}
                    onClick={() => setJobStep('pickup_otp')}
                  >
                    {t('driver.confirmPickup')}
                  </Button>
                </div>
              </div>
            )}

            {/* STEP 3: PICKUP OTP ENTRY */}
            {jobStep === 'pickup_otp' && (
              <div className="space-y-4 pt-2 text-center">
                <div className="w-10 h-10 rounded bg-primary-50 text-primary mx-auto flex items-center justify-center">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-charcoal">{t('driver.enterOTP')}</h3>
                  <p className="text-xs text-charcoal-500 mt-1">{t('driver.otpHint')}</p>
                </div>

                <div className="flex justify-center">
                  <OtpInput value={enteredOtp} onChange={setEnteredOtp} />
                </div>

                {otpError && <p className="text-xs text-error font-medium">{otpError}</p>}

                <Button fullWidth onClick={handleVerifyPickupOtp} loading={otpLoading}>
                  {t('driver.confirmPickup')}
                </Button>
              </div>
            )}

            {/* STEP 4: IN TRANSIT TO NGO DISTRIBUTION CENTER */}
            {jobStep === 'en_route_delivery' && (
              <div className="space-y-4 pt-2">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded text-xs text-warning-800">
                  <span className="font-semibold">{t('driver.inTransit')}: </span>
                  Madurai Community Distribution Center
                </div>
                <Button fullWidth onClick={() => {
                  setEnteredOtp('');
                  setJobStep('arrival_otp');
                }}>
                  Arrived at Distribution Point
                </Button>
              </div>
            )}

            {/* STEP 5: ARRIVAL OTP ENTRY */}
            {jobStep === 'arrival_otp' && (
              <div className="space-y-4 pt-2 text-center">
                <div className="w-10 h-10 rounded bg-accent-50 text-accent mx-auto flex items-center justify-center">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-charcoal">{t('driver.arrivalOTP')}</h3>
                  <p className="text-xs text-charcoal-500 mt-1">{t('driver.arrivalOTPHint')}</p>
                </div>

                <div className="flex justify-center">
                  <OtpInput value={enteredOtp} onChange={setEnteredOtp} />
                </div>

                {otpError && <p className="text-xs text-error font-medium">{otpError}</p>}

                <Button fullWidth onClick={handleVerifyArrivalOtp} loading={otpLoading}>
                  {t('driver.arrived')}
                </Button>
              </div>
            )}

            {/* STEP 6: MANDATORY DISTRIBUTION PROOF UPLOAD */}
            {jobStep === 'proof_upload' && (
              <form onSubmit={submitFinalProof} className="space-y-4 pt-2">
                <div>
                  <h3 className="text-sm font-bold text-charcoal">
                    {t('driver.uploadProof')}
                  </h3>
                  <p className="text-xs text-charcoal-500 mt-0.5">
                    {t('driver.proofRequired')}
                  </p>
                </div>

                <Input
                  label={t('driver.peopleServed')}
                  type="number"
                  min="1"
                  required
                  value={peopleServed}
                  onChange={(e) => setPeopleServed(parseInt(e.target.value, 10) || 0)}
                />

                <FileDropzone
                  maxFiles={5}
                  files={proofPhotos}
                  onChange={setProofPhotos}
                />

                <div className="p-3 bg-surface-sunken border border-charcoal-200 rounded flex items-start gap-2">
                  <input
                    id="driver-proof-consent"
                    type="checkbox"
                    checked={proofConsent}
                    onChange={(e) => setProofConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-charcoal-300 text-primary focus:ring-primary"
                  />
                  <label htmlFor="driver-proof-consent" className="text-xs text-charcoal-600">
                    {t('driver.proofConsent')}
                  </label>
                </div>

                {proofError && (
                  <p className="text-xs text-error font-medium">{proofError}</p>
                )}

                <Button fullWidth type="submit" loading={proofLoading}>
                  {t('driver.markDistributed')}
                </Button>
              </form>
            )}
          </Card>
        </div>
      )}

      {/* Refusal Modal */}
      <Modal
        isOpen={refusalModalOpen}
        onClose={() => setRefusalModalOpen(false)}
        title={t('driver.refusePickup')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRefusalModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" onClick={handleRefusal}>
              {t('driver.refusePickup')}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-charcoal-600">
            {t('driver.refused')}
          </p>
          <Input
            label={t('driver.refuseReason')}
            required
            value={refusalReason}
            onChange={(e) => setRefusalReason(e.target.value)}
            placeholder="e.g. Broken packaging, visible spoilage, off odor"
          />
        </div>
      </Modal>
    </div>
  );
};

export default ActiveJobPage;
