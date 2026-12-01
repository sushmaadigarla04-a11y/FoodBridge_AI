import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, Input } from '@/components/ui';
import { getCurrentUser } from '@/utils/auth';

export const DriverProfilePage: React.FC = () => {
  const { t } = useTranslation();
  const user = getCurrentUser() || {
    name: 'Raju Selvam',
    email: 'driver@foodbridge.org',
    phone: '9876543213',
    role: 'driver',
  };

  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || '');
  const [saved, setSaved] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = { ...user, name, phone };
    localStorage.setItem('foodbridge_user', JSON.stringify(updated));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-charcoal">{t('nav.profile')}</h1>
        <p className="text-xs text-charcoal-400 mt-0.5">{t('driver.manageProfile')}</p>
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
            value={user.email}
            disabled
          />

          <Input
            label={t('auth.phone')}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />

          <div className="p-3 bg-surface-sunken rounded border border-charcoal-200 text-xs space-y-1">
            <span className="font-semibold text-charcoal">{t('driver.assignedVehicle')}:</span>
            <p className="text-primary font-bold">{user.assignedVehicle || 'Auto (TN-59-CD-5678)'}</p>
            <p className="text-charcoal-500">Capacity: 100 kg &bull; Organization: Madurai Food Aid</p>
          </div>

          {saved && (
            <div className="p-2.5 rounded bg-green-50 border border-green-200 text-green-800 text-xs">
              Driver profile updated successfully.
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

export default DriverProfilePage;
