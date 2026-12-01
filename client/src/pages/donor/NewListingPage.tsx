import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Input, Select, Button, FileDropzone, Card } from '@/components/ui';
import {
  MapPin,
  AlertCircle,
  ShieldAlert,
  CheckCircle,
  Navigation,
  Loader2,
  Info,
  RefreshCw,
  HelpCircle,
} from 'lucide-react';
import {
  assessFoodSafety,
  FoodSafetyAssessment,
  toDateTimeLocalString,
  parseDateTimeLocal,
  DISCLAIMER_TEXT,
} from '@/utils/safetyService';
import { getVehicleRecommendation } from '@/utils/vehicleRule';
import { createDonation } from '@/services/api';
import { useCurrentLocation } from '@/hooks/useCurrentLocation';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';

// Flat SVG marker pin for clean rendering without broken asset paths
const pinSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="32" height="32" fill="#1b4332"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>`;
const flatMarkerIcon = L.divIcon({
  html: pinSvg,
  className: 'foodbridge-flat-marker',
  iconSize: [32, 32],
  iconAnchor: [16, 32],
});

// Map Controller to handle smooth flyTo and size invalidation
function MapController({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, 16);
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 250);
    return () => clearTimeout(timer);
  }, [center, map]);
  return null;
}

export const NewListingPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [foodName, setFoodName] = useState('');
  const [foodType, setFoodType] = useState('cooked_rice');
  const [weightKg, setWeightKg] = useState<number>(10);
  const [servings, setServings] = useState<number>(20);

  // Time formatting preserving local timezone rather than UTC truncation
  const [cookedAt, setCookedAt] = useState<string>(() =>
    toDateTimeLocalString(new Date(Date.now() - 30 * 60 * 1000))
  );
  const [bestBefore, setBestBefore] = useState<string>(() =>
    toDateTimeLocalString(new Date(Date.now() + 6 * 60 * 60 * 1000))
  );

  const [storageTemp, setStorageTemp] = useState<'hot_held' | 'room_temp' | 'refrigerated'>('hot_held');
  const [packaging, setPackaging] = useState<'sealed' | 'covered' | 'open'>('covered');
  const [pickupAddress, setPickupAddress] = useState('');
  const [pickupLat, setPickupLat] = useState(9.9252);
  const [pickupLng, setPickupLng] = useState(78.1198);
  const [phone, setPhone] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [safetyDeclaration, setSafetyDeclaration] = useState(false);

  // Safety Assessment State
  const [isCheckingSafety, setIsCheckingSafety] = useState(false);
  const [assessment, setAssessment] = useState<FoodSafetyAssessment | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Geolocation shared hook
  const {
    status: locStatus,
    errorMessage: locError,
    accuracy: locAccuracy,
    isApproximate: locApprox,
    locate,
    retry: retryLocate,
  } = useCurrentLocation();

  // Re-run safety assessment on every relevant field change, debounced 400ms
  useEffect(() => {
    setIsCheckingSafety(true);
    setAssessment(null);

    const timer = setTimeout(() => {
      const cookedDate = parseDateTimeLocal(cookedAt);
      const bestBeforeDate = parseDateTimeLocal(bestBefore);

      if (!cookedDate || !bestBeforeDate || !storageTemp || !foodType || !packaging) {
        setAssessment({
          status: 'INCOMPLETE',
          safeHoursRemaining: 0,
          confidence: 1.0,
          reasonCode: 'incomplete_input',
          disclaimer: DISCLAIMER_TEXT,
          isBlockedUnsafe: false,
        });
        setIsCheckingSafety(false);
        return;
      }

      const payload = {
        foodType,
        storageTemp,
        packaging,
        cookedAt: cookedDate.toISOString(),
        bestBefore: bestBeforeDate.toISOString(),
      };

      console.log('[Safety Assessment] Input payload:', payload);
      const res = assessFoodSafety(payload);
      console.log('[Safety Assessment] Result:', res);

      setAssessment(res);
      setIsCheckingSafety(false);
    }, 400);

    return () => clearTimeout(timer);
  }, [foodType, storageTemp, packaging, cookedAt, bestBefore]);

  const vehicleRec = getVehicleRecommendation(weightKg);

  const handleUseMyLocation = async () => {
    const result = await locate();
    if (result && !result.isOutsideIndia) {
      setPickupLat(result.lat);
      setPickupLng(result.lng);
      if (result.address) {
        setPickupAddress(result.address);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!safetyDeclaration) {
      setError(t('listing.safetyDeclarationRequired'));
      return;
    }
    if (assessment?.isBlockedUnsafe) {
      setError(t('safety.blockedUnsafe'));
      return;
    }
    if (assessment?.status === 'INCOMPLETE') {
      setError(t('safety.fillRequired'));
      return;
    }
    if (vehicleRec.splitRequired) {
      setError(t('listing.vehicleSplit'));
      return;
    }

    setLoading(true);
    setError(null);

    const cookedDate = parseDateTimeLocal(cookedAt) || new Date();
    const bestBeforeDate = parseDateTimeLocal(bestBefore) || new Date();
    const photoUrls = photos.map((f) => URL.createObjectURL(f));

    const listingPayload = {
      foodName,
      foodType,
      weightKg,
      servings,
      cookedAt: cookedDate.toISOString(),
      bestBefore: bestBeforeDate.toISOString(),
      storageTemp,
      packaging,
      pickupAddress: pickupAddress || 'Madurai, Tamil Nadu',
      pickupLat,
      pickupLng,
      pickupLocation: {
        type: 'Point',
        // Saved strictly as [longitude, latitude] in GeoJSON
        coordinates: [pickupLng, pickupLat],
      },
      phone: phone || '9876543210',
      photos: photoUrls,
      safetyDeclaration: true,
      assessment,
      vehicleRecommendation: vehicleRec.type,
      status: 'LISTED',
      createdAt: new Date().toISOString(),
    };

    try {
      try {
        await createDonation(listingPayload);
      } catch {
        // Fallback to localStorage demo storage
      }

      const existing = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
      const newEntry = {
        _id: `listing-${Date.now()}`,
        ...listingPayload,
      };
      localStorage.setItem('foodbridge_demo_listings', JSON.stringify([newEntry, ...existing]));

      navigate('/donor');
    } catch {
      setError(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-charcoal">{t('listing.title')}</h1>
        <p className="text-sm text-charcoal-400 mt-1">{t('home.heroSubtext')}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="space-y-4">
          <Input
            label={t('listing.foodName')}
            required
            value={foodName}
            onChange={(e) => setFoodName(e.target.value)}
            placeholder={t('listing.foodNamePlaceholder')}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label={t('listing.foodType')}
              value={foodType}
              onChange={(e) => setFoodType(e.target.value)}
              options={[
                { value: 'cooked_rice', label: t('listing.types.cooked_rice') },
                { value: 'curry', label: t('listing.types.curry') },
                { value: 'bread_bakery', label: t('listing.types.bread_bakery') },
                { value: 'dairy', label: t('listing.types.dairy') },
                { value: 'sweets', label: t('listing.types.sweets') },
                { value: 'snacks', label: t('listing.types.snacks') },
                { value: 'fruit', label: t('listing.types.fruit') },
                { value: 'packaged', label: t('listing.types.packaged') },
              ]}
            />

            <Select
              label={t('listing.storageTemp')}
              value={storageTemp}
              onChange={(e) => setStorageTemp(e.target.value as any)}
              options={[
                { value: 'hot_held', label: t('listing.tempHotHeld') },
                { value: 'room_temp', label: t('listing.tempRoom') },
                { value: 'refrigerated', label: t('listing.tempRefrigerated') },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('listing.weight')}
              type="number"
              step="0.5"
              min="0.5"
              max="1000"
              required
              value={weightKg}
              onChange={(e) => setWeightKg(parseFloat(e.target.value) || 0)}
            />

            <Input
              label={t('listing.servings')}
              type="number"
              min="1"
              required
              value={servings}
              onChange={(e) => setServings(parseInt(e.target.value, 10) || 1)}
            />
          </div>

          {/* Vehicle Recommendation Preview */}
          <div className="p-3 bg-surface-sunken border border-charcoal-200 rounded text-xs">
            <span className="font-semibold text-charcoal">{t('listing.vehicleRecommendation')}: </span>
            {vehicleRec.splitRequired ? (
              <span className="text-error font-medium">{t('listing.vehicleSplit')}</span>
            ) : (
              <span className="text-primary font-medium">
                {t(vehicleRec.labelKey || '')}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('listing.cookedTime')}
              type="datetime-local"
              required
              value={cookedAt}
              onChange={(e) => setCookedAt(e.target.value)}
            />

            <Input
              label={t('listing.bestBefore')}
              type="datetime-local"
              required
              value={bestBefore}
              onChange={(e) => setBestBefore(e.target.value)}
            />
          </div>

          <Select
            label={t('listing.packaging')}
            value={packaging}
            onChange={(e) => setPackaging(e.target.value as any)}
            options={[
              { value: 'sealed', label: t('listing.packSealed') },
              { value: 'covered', label: t('listing.packCovered') },
              { value: 'open', label: t('listing.packOpen') },
            ]}
          />
        </Card>

        {/* Live Safety Assessment Box */}
        {isCheckingSafety && (
          <div className="p-3 bg-surface-sunken border border-charcoal-200 rounded text-xs text-charcoal-600 flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-primary flex-shrink-0" />
            <span>{t('safety.checking')}</span>
          </div>
        )}

        {!isCheckingSafety && assessment && assessment.status === 'INCOMPLETE' && (
          <div className="p-3 bg-blue-50 border border-blue-200 rounded text-xs text-blue-800 flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-600 flex-shrink-0" />
            <span>{t('safety.fillRequired')}</span>
          </div>
        )}

        {!isCheckingSafety && assessment && assessment.status !== 'INCOMPLETE' && (
          <div
            className={`p-4 rounded border text-xs space-y-2 ${
              assessment.isBlockedUnsafe
                ? 'bg-red-50 border-red-200 text-error'
                : assessment.status === 'NEAR_EXPIRY'
                ? 'bg-amber-50 border-amber-200 text-warning-800'
                : 'bg-green-50 border-green-200 text-green-800'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-sm">
              {assessment.isBlockedUnsafe ? (
                <ShieldAlert className="w-4 h-4 text-red-700" />
              ) : (
                <CheckCircle className="w-4 h-4 text-green-700" />
              )}
              <span>
                {t('safety.title')}: {assessment.isBlockedUnsafe ? t('safety.spoiled') : t(`safety.${assessment.status.toLowerCase()}` as any, assessment.status)}
              </span>
            </div>

            {assessment.isBlockedUnsafe ? (
              <div className="space-y-1">
                <p className="font-bold text-red-900">{t('safety.blockedUnsafe')}</p>
                <p className="font-medium text-red-900">
                  {t('safety.reason')}: {t(`safety.reasons.${assessment.reasonCode}` as any, assessment.reasonCode)}
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p>
                  {t('safety.safeUntil')}: {assessment.safeHoursRemaining} {t('safety.hoursRemaining', { hours: assessment.safeHoursRemaining })}
                </p>
                <p className="text-charcoal-600">
                  {t('safety.reason')}: {t(`safety.reasons.${assessment.reasonCode}` as any, assessment.reasonCode)}
                </p>
              </div>
            )}

            <p className="text-[11px] text-charcoal-500 italic mt-1">
              {t('safety.disclaimer')}
            </p>
          </div>
        )}

        {/* Address & Draggable Location */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-charcoal">
              {t('listing.pickupAddress')}
            </label>
            <button
              type="button"
              disabled={locStatus === 'loading'}
              onClick={handleUseMyLocation}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {locStatus === 'loading' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Navigation className="w-3.5 h-3.5" />
              )}
              {locStatus === 'loading' ? t('location.locating') : t('location.useMyLocation')}
            </button>
          </div>

          <Input
            value={pickupAddress}
            onChange={(e) => setPickupAddress(e.target.value)}
            required
            placeholder="e.g. 15 South Veli Street, Madurai"
            leftIcon={<MapPin className="w-4 h-4" />}
          />

          {/* Coordinates display: strictly latitude, longitude */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-600">
            <span>
              Coordinates: {pickupLat.toFixed(4)}, {pickupLng.toFixed(4)} ({t('listing.dragPin')})
            </span>
            {locAccuracy != null && (
              <span className="text-primary font-medium">
                {t('location.accurateTo', { meters: Math.round(locAccuracy) })}
              </span>
            )}
          </div>

          {locApprox && (
            <p className="text-xs text-amber-700 bg-amber-50 p-2 rounded border border-amber-200">
              {t('location.approximate')}
            </p>
          )}

          {/* Geolocation error alerts with Retry button */}
          {locError && (
            <div className="p-3 bg-red-50 border border-red-200 text-error text-xs rounded space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">{locError}</p>
                    {locStatus === 'denied' && (
                      <p className="text-charcoal-600 mt-1">
                        {t('location.errors.deniedHelp')}
                      </p>
                    )}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={retryLocate}
                  leftIcon={<RefreshCw className="w-3 h-3" />}
                >
                  {t('location.retry')}
                </Button>
              </div>
            </div>
          )}

          {/* Interactive Leaflet Map with draggable pin */}
          <div className="h-64 w-full rounded border border-charcoal-200 overflow-hidden relative">
            <MapContainer
              center={[pickupLat, pickupLng]}
              zoom={15}
              scrollWheelZoom={false}
              className="h-full w-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Marker
                position={[pickupLat, pickupLng]}
                draggable={true}
                icon={flatMarkerIcon}
                eventHandlers={{
                  dragend: (e) => {
                    const marker = e.target;
                    const pos = marker.getLatLng();
                    setPickupLat(pos.lat);
                    setPickupLng(pos.lng);
                  },
                }}
              />
              <MapController center={[pickupLat, pickupLng]} />
            </MapContainer>
          </div>

          <Input
            label={t('listing.phone')}
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. 9876543210"
          />
        </Card>

        {/* Photos Upload */}
        <Card className="space-y-2">
          <label className="block text-sm font-medium text-charcoal">
            {t('listing.photos')}
          </label>
          <FileDropzone
            maxFiles={3}
            files={photos}
            onChange={setPhotos}
          />
        </Card>

        {/* Safety Declaration Checkbox */}
        <div className="p-4 bg-surface-raised border border-charcoal-200 rounded flex items-start gap-3">
          <input
            id="safety-declaration"
            type="checkbox"
            checked={safetyDeclaration}
            onChange={(e) => setSafetyDeclaration(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-charcoal-300 text-primary focus:ring-primary"
          />
          <label htmlFor="safety-declaration" className="text-xs text-charcoal-700 leading-relaxed">
            {t('listing.safetyDeclaration')}
          </label>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-error text-xs rounded flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={() => navigate('/donor')}>
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            loading={loading}
            disabled={assessment?.isBlockedUnsafe || assessment?.status === 'INCOMPLETE' || vehicleRec.splitRequired}
          >
            {t('listing.submitListing')}
          </Button>
        </div>
      </form>
    </div>
  );
};
export default NewListingPage;
