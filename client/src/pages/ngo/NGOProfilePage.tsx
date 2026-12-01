import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, Input, Badge } from '@/components/ui';
import { ShieldCheck, MapPin, Navigation, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { getCurrentUser } from '@/utils/auth';
import { useCurrentLocation } from '@/hooks/useCurrentLocation';

export const NGOProfilePage: React.FC = () => {
  const { t } = useTranslation();
  const user = getCurrentUser() || {
    name: 'Madurai Food Aid Foundation',
    organizationName: 'Madurai Food Aid Foundation',
    email: 'ngo@foodbridge.org',
    phone: '9876543212',
    address: '45 Lake View Road, K.K. Nagar, Madurai, Tamil Nadu 625020',
    distributionAddress: 'Community Center, Anna Nagar, Madurai, Tamil Nadu 625020',
    serviceRadiusKm: 25,
    isVerified: true,
    role: 'ngo',
  };

  const [orgName, setOrgName] = useState(user.organizationName || user.name);
  const [phone, setPhone] = useState(user.phone || '');
  const [address, setAddress] = useState(user.address || '');
  const [distributionAddress, setDistributionAddress] = useState(user.distributionAddress || '');
  const [serviceRadiusKm, setServiceRadiusKm] = useState(user.serviceRadiusKm || 25);
  const [saved, setSaved] = useState(false);

  const {
    status: locStatus,
    errorMessage: locError,
    locate,
    retry: retryLocate,
  } = useCurrentLocation();

  const handleUseMyLocation = async () => {
    const result = await locate();
    if (result && !result.isOutsideIndia && result.address) {
      setDistributionAddress(result.address);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = {
      ...user,
      organizationName: orgName,
      name: orgName,
      phone,
      address,
      distributionAddress,
      serviceRadiusKm,
    };
    localStorage.setItem('foodbridge_user', JSON.stringify(updated));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">{t('nav.profile')}</h1>
          <p className="text-sm text-charcoal-400 mt-1">{t('ngo.manageProfileSubtitle')}</p>
        </div>
        <Badge variant={user.isVerified ? 'success' : 'warning'}>
          {user.isVerified ? 'Admin Verified' : 'Pending Verification'}
        </Badge>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label={t('auth.organizationName')}
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            required
          />

          <Input
            label={t('auth.email')}
            value={user.email}
            disabled
          />

          <Input
            label={t('auth.phone')}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />

          <Input
            label={t('auth.address')}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
          />

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-charcoal">
                {t('auth.distributionAddress')}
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
              value={distributionAddress}
              onChange={(e) => setDistributionAddress(e.target.value)}
              required
              leftIcon={<MapPin className="w-4 h-4" />}
            />
            {locError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-error text-xs rounded flex items-center justify-between gap-2 mt-1">
                <div className="flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{locError}</span>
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
            )}
          </div>

          <Input
            label={t('auth.serviceRadius')}
            type="number"
            min="1"
            max="100"
            value={serviceRadiusKm}
            onChange={(e) => setServiceRadiusKm(parseInt(e.target.value, 10) || 15)}
            required
          />

          {saved && (
            <div className="p-2.5 rounded bg-green-50 border border-green-200 text-green-800 text-xs">
              Organization profile updated successfully.
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button type="submit">
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default NGOProfilePage;
