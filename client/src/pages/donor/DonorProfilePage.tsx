import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, Input } from '@/components/ui';
import { getCurrentUser } from '@/utils/auth';

export const DonorProfilePage: React.FC = () => {
  const { t } = useTranslation();
  const user = getCurrentUser() || {
    name: 'Madurai Heritage Kitchen',
    email: 'donor@foodbridge.org',
    phone: '9876543211',
    address: 'Anna Salai, Madurai, Tamil Nadu 625001',
    role: 'donor',
  };

  const [name, setName] = useState(user.name);
  const [email] = useState(user.email);
  const [phone, setPhone] = useState(user.phone || '');
  const [address, setAddress] = useState(user.address || '');
  const [saved, setSaved] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = { ...user, name, phone, address };
    localStorage.setItem('foodbridge_user', JSON.stringify(updated));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-charcoal">{t('nav.profile')}</h1>
        <p className="text-sm text-charcoal-400 mt-1">{t('donor.manageProfile')}</p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label={t('auth.fullName')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <Input
            label={t('auth.email')}
            value={email}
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

          {saved && (
            <div className="p-2.5 rounded bg-green-50 border border-green-200 text-green-800 text-xs">
              Profile updated successfully.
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

export default DonorProfilePage;
