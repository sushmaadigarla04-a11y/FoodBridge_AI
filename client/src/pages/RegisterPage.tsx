import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Input, Select, Button } from '@/components/ui';
import LanguageSwitcher from '@/components/layout/LanguageSwitcher';
import { getVerifiedNGOs, registerUser } from '@/services/api';

export const RegisterPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [role, setRole] = useState<'donor' | 'ngo' | 'driver'>('donor');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [orgType, setOrgType] = useState('orgTypeNGO');
  const [address, setAddress] = useState('');
  const [consent, setConsent] = useState(false);

  // Delivery Partner specific fields
  const [ngos, setNgos] = useState<any[]>([]);
  const [selectedNgoId, setSelectedNgoId] = useState('');
  const [ngoSearch, setNgoSearch] = useState('');
  const [useInviteCode, setUseInviteCode] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [drivingLicence, setDrivingLicence] = useState('');
  const [vehicleType, setVehicleType] = useState<'bike' | 'auto' | 'van' | ''>('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    getVerifiedNGOs()
      .then((data) => {
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setNgos(data);
          setSelectedNgoId(data[0]._id);
        } else if (isMounted) {
          // Fallback mock verified NGO if backend is empty
          const fallback = [
            {
              _id: 'ngo-demo-1',
              name: 'Madurai Food Aid Foundation',
              organizationName: 'Madurai Food Aid Foundation',
              address: '45 Lake View Road, K.K. Nagar, Madurai',
            },
          ];
          setNgos(fallback);
          setSelectedNgoId(fallback[0]._id);
        }
      })
      .catch(() => {
        if (isMounted) {
          const fallback = [
            {
              _id: 'ngo-demo-1',
              name: 'Madurai Food Aid Foundation',
              organizationName: 'Madurai Food Aid Foundation',
              address: '45 Lake View Road, K.K. Nagar, Madurai',
            },
          ];
          setNgos(fallback);
          setSelectedNgoId(fallback[0]._id);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!consent) {
      setError(t('auth.consentRequired'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('auth.passwordMismatch'));
      return;
    }

    // Client-side Zod validation
    const baseSchema = z.object({
      name: z.string().min(2, t('auth.invalidName')),
      email: z.string().email(t('auth.invalidEmail')),
      phone: z.string().regex(/^[6-9]\d{9}$/, t('auth.invalidPhone')),
      address: z.string().min(3, t('auth.invalidAddress')),
      password: z.string().min(6, t('auth.weakPassword')),
      confirmPassword: z.string().min(6, t('auth.weakPassword')),
    });

    try {
      baseSchema.parse({
        name,
        email,
        phone,
        address,
        password,
        confirmPassword,
      });

      if (role === 'driver') {
        if (useInviteCode) {
          if (!inviteCode || inviteCode.trim().length < 4) {
            setError(t('auth.inviteCodeInvalid'));
            return;
          }
        } else {
          if (!selectedNgoId) {
            setError(t('auth.ngoOrCodeRequired'));
            return;
          }
        }
      }
    } catch (zodErr) {
      if (zodErr instanceof z.ZodError && zodErr.errors.length > 0) {
        setError(zodErr.errors[0].message);
        return;
      }
    }

    setLoading(true);

    try {
      if (role === 'driver') {
        const payload = {
          firebaseUid: `driver-${Date.now()}`,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          role: 'driver',
          address: address.trim(),
          requestedNgoId: useInviteCode ? undefined : selectedNgoId,
          inviteCode: useInviteCode ? inviteCode.trim().toUpperCase() : undefined,
          drivingLicence: drivingLicence.trim() || undefined,
          vehicleType: vehicleType || undefined,
          consentTimestamp: new Date().toISOString(),
          consentPolicyVersion: '1.0',
        };

        try {
          await registerUser(payload);
        } catch (apiErr: any) {
          // If server responded with a specific known message, display it
          if (apiErr.message && !apiErr.message.includes('HTTP error 404')) {
            if (apiErr.message.includes('DUPLICATE_EMAIL') || apiErr.message.includes('Email already')) {
              setError(t('auth.emailInUse'));
              setLoading(false);
              return;
            }
            if (apiErr.message.includes('DUPLICATE_PHONE') || apiErr.message.includes('Phone number already')) {
              setError(t('auth.phoneInUse'));
              setLoading(false);
              return;
            }
            if (apiErr.message.includes('INVALID_INVITE_CODE') || apiErr.message.includes('EXPIRED_INVITE_CODE')) {
              setError(t('auth.inviteCodeInvalid'));
              setLoading(false);
              return;
            }
          }
        }

        const user = {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          role: 'driver' as const,
          driverStatus: 'PENDING_NGO_APPROVAL' as const,
          address: address.trim(),
          requestedNgoId: useInviteCode ? undefined : selectedNgoId,
          drivingLicence: drivingLicence.trim() || undefined,
          vehicleType: vehicleType || undefined,
          consentTimestamp: new Date(),
          consentPolicyVersion: '1.0',
        };
        localStorage.setItem('foodbridge_user', JSON.stringify(user));
        navigate('/driver');
        return;
      }

      // Donor & NGO registration
      const user = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        role,
        organizationType: role === 'ngo' ? orgType : undefined,
        address: address.trim(),
        consentTimestamp: new Date().toISOString(),
        consentPolicyVersion: '1.0',
      };
      localStorage.setItem('foodbridge_user', JSON.stringify(user));
      navigate(role === 'ngo' ? '/ngo' : '/donor');
    } catch {
      setError(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  const filteredNGOs = ngos.filter((n) => {
    const query = ngoSearch.toLowerCase().trim();
    if (!query) return true;
    const title = (n.organizationName || n.name || '').toLowerCase();
    const loc = (n.address || n.distributionAddress || '').toLowerCase();
    return title.includes(query) || loc.includes(query);
  });

  return (
    <div className="min-h-[80vh] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-end px-4 sm:px-0 mb-4">
          <LanguageSwitcher />
        </div>
        <h2 className="text-center text-2xl sm:text-3xl font-bold tracking-tight text-charcoal">
          {t('auth.registerTitle')}
        </h2>
        <p className="mt-2 text-center text-sm text-charcoal-500">
          {t('auth.hasAccount')}{' '}
          <Link to="/login" className="font-medium text-primary hover:text-primary-700">
            {t('nav.login')}
          </Link>
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-surface-raised py-8 px-4 shadow-card rounded-lg sm:px-10 border border-charcoal-200">
          <form className="space-y-4" onSubmit={handleSubmit}>
            {error && (
              <div className="p-3 text-xs bg-red-50 border border-red-200 text-error rounded">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                {t('auth.selectRole')}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('donor')}
                  className={`p-2.5 text-sm font-medium rounded border transition-colors ${
                    role === 'donor'
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface text-charcoal border-charcoal-200 hover:bg-charcoal-50'
                  }`}
                >
                  {t('auth.roleDonor')}
                </button>
                <button
                  type="button"
                  onClick={() => setRole('ngo')}
                  className={`p-2.5 text-sm font-medium rounded border transition-colors ${
                    role === 'ngo'
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface text-charcoal border-charcoal-200 hover:bg-charcoal-50'
                  }`}
                >
                  {t('auth.roleNGO')}
                </button>
                <button
                  type="button"
                  onClick={() => setRole('driver')}
                  className={`p-2.5 text-sm font-medium rounded border transition-colors ${
                    role === 'driver'
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface text-charcoal border-charcoal-200 hover:bg-charcoal-50'
                  }`}
                >
                  {t('auth.roleDriver')}
                </button>
              </div>
            </div>

            <Input
              label={role === 'ngo' ? t('auth.organizationName') : t('auth.fullName')}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            {role === 'ngo' && (
              <Select
                label={t('auth.organizationType')}
                value={orgType}
                onChange={(e) => setOrgType(e.target.value)}
                options={[
                  { value: 'orgTypeNGO', label: t('auth.orgTypeNGO') },
                  { value: 'orgTypeShelter', label: t('auth.orgTypeShelter') },
                  { value: 'orgTypeOrphanage', label: t('auth.orgTypeOrphanage') },
                  { value: 'orgTypeOldAgeHome', label: t('auth.orgTypeOldAgeHome') },
                  { value: 'orgTypeCommunityKitchen', label: t('auth.orgTypeCommunityKitchen') },
                  { value: 'orgTypeOther', label: t('auth.orgTypeOther') },
                ]}
              />
            )}

            <Input
              label={t('auth.email')}
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <Input
              label={t('auth.phone')}
              type="tel"
              required
              value={phone}
              onChange={(e) => {
                // Ensure Latin digits only, max 10 digits
                const latinDigitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                setPhone(latinDigitsOnly);
              }}
              placeholder="9876543210"
            />

            <Input
              label={t('auth.address')}
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />

            {role === 'driver' && (
              <div className="space-y-4 pt-1 border-t border-charcoal-200">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-charcoal">
                      {t('auth.whichNGO')}
                    </label>
                    <button
                      type="button"
                      onClick={() => setUseInviteCode(!useInviteCode)}
                      className="text-xs text-primary hover:underline font-medium"
                    >
                      {useInviteCode ? t('auth.selectVerifiedNGO') : t('auth.haveInviteCode')}
                    </button>
                  </div>

                  {useInviteCode ? (
                    <div>
                      <Input
                        label={t('auth.inviteCodeLabel')}
                        value={inviteCode}
                        onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                        placeholder="ABCD1234"
                        maxLength={8}
                      />
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {ngos.length > 3 && (
                        <input
                          type="text"
                          value={ngoSearch}
                          onChange={(e) => setNgoSearch(e.target.value)}
                          placeholder={t('auth.searchNGOPlaceholder')}
                          className="w-full text-xs p-2 rounded border border-charcoal-200 bg-surface text-charcoal focus:outline-none focus:border-primary"
                        />
                      )}
                      <select
                        value={selectedNgoId}
                        onChange={(e) => setSelectedNgoId(e.target.value)}
                        className="w-full p-2.5 text-sm rounded border border-charcoal-200 bg-surface text-charcoal focus:outline-none focus:border-primary"
                      >
                        {filteredNGOs.length === 0 ? (
                          <option value="">{t('auth.noNGOFound')}</option>
                        ) : (
                          filteredNGOs.map((n) => (
                            <option key={n._id} value={n._id}>
                              {n.organizationName || n.name} {n.address ? `(${n.address})` : ''}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  )}
                  <p className="text-xs text-charcoal-500 mt-1">
                    {t('auth.ngoApprovalNotice')}
                  </p>
                </div>

                <Input
                  label={t('auth.drivingLicenceOptional')}
                  value={drivingLicence}
                  onChange={(e) => setDrivingLicence(e.target.value.toUpperCase())}
                  placeholder="e.g. TN5920230004567"
                />

                <Select
                  label={t('auth.vehicleTypeOptional')}
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value as any)}
                  options={[
                    { value: '', label: t('auth.selectVehicleType') },
                    { value: 'bike', label: t('auth.vehicleTypeBike') },
                    { value: 'auto', label: t('auth.vehicleTypeAuto') },
                    { value: 'van', label: t('auth.vehicleTypeVan') },
                  ]}
                />
              </div>
            )}

            <Input
              label={t('auth.password')}
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <Input
              label={t('auth.confirmPassword')}
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            <div className="flex items-start gap-2 pt-2">
              <input
                id="consent-checkbox"
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-charcoal-300 text-primary focus:ring-primary"
              />
              <label htmlFor="consent-checkbox" className="text-xs text-charcoal-600">
                {t('auth.consent')}{' '}
                <Link to="/privacy" target="_blank" className="text-primary underline">
                  {t('auth.privacyPolicy')}
                </Link>{' '}
                {t('auth.consentAnd')}{' '}
                <Link to="/terms" target="_blank" className="text-primary underline">
                  {t('auth.termsOfService')}
                </Link>
                .
              </label>
            </div>

            <Button type="submit" fullWidth loading={loading}>
              {t('auth.registerButton')}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
