import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Input, Button } from '@/components/ui';
import { Mail, Lock } from 'lucide-react';
import LanguageSwitcher from '@/components/layout/LanguageSwitcher';

export const LoginPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [role, setRole] = useState<'donor' | 'ngo' | 'driver'>('donor');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Demo authentication support
      if (email.includes('pending') || email.includes('pendingdriver')) {
        localStorage.setItem(
          'foodbridge_user',
          JSON.stringify({
            role: 'driver',
            name: 'Karthik Raja',
            email: email.trim().toLowerCase(),
            driverStatus: 'PENDING_NGO_APPROVAL',
            requestedNgoId: 'ngo-demo-1',
            createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
          })
        );
        navigate('/driver');
      } else if (role === 'driver' || email.includes('driver')) {
        localStorage.setItem(
          'foodbridge_user',
          JSON.stringify({
            role: 'driver',
            name: 'Raju Selvam',
            email: email.trim().toLowerCase(),
            driverStatus: 'APPROVED',
            isOnline: true,
            assignedVehicle: 'Auto TN-59-CD-5678 (100 kg)',
          })
        );
        navigate('/driver');
      } else if (role === 'ngo' || email.includes('ngo')) {
        localStorage.setItem(
          'foodbridge_user',
          JSON.stringify({
            role: 'ngo',
            name: 'Madurai Food Aid Foundation',
            email: email.trim().toLowerCase(),
            verified: true,
          })
        );
        navigate('/ngo');
      } else if (email.includes('admin')) {
        localStorage.setItem(
          'foodbridge_user',
          JSON.stringify({
            role: 'admin',
            name: 'Admin',
            email: email.trim().toLowerCase(),
          })
        );
        navigate('/admin');
      } else {
        localStorage.setItem(
          'foodbridge_user',
          JSON.stringify({
            role: 'donor',
            name: 'Madurai Kitchen',
            email: email.trim().toLowerCase(),
          })
        );
        navigate('/donor');
      }
    } catch {
      setError(t('auth.invalidCredentials'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-end px-4 sm:px-0 mb-4">
          <LanguageSwitcher />
        </div>
        <h2 className="text-center text-2xl sm:text-3xl font-bold tracking-tight text-charcoal">
          {t('auth.loginTitle')}
        </h2>
        <p className="mt-2 text-center text-sm text-charcoal-500">
          {t('auth.noAccount')}{' '}
          <Link to="/register" className="font-medium text-primary hover:text-primary-700">
            {t('nav.register')}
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
                {t('auth.loginAs')}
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
                  style={{ borderRadius: '5px' }}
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
                  style={{ borderRadius: '5px' }}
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
                  style={{ borderRadius: '5px' }}
                >
                  {t('auth.roleDriver')}
                </button>
              </div>
            </div>

            <Input
              label={t('auth.email')}
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              leftIcon={<Mail className="w-4 h-4" />}
            />

            <Input
              label={t('auth.password')}
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="w-4 h-4" />}
            />

            <Button type="submit" fullWidth loading={loading}>
              {t('auth.loginButton')}
            </Button>
          </form>

          {/* Quick Demo Logins */}
          <div className="mt-6 border-t border-charcoal-100 pt-4">
            <p className="text-xs font-semibold text-charcoal-400 uppercase tracking-wider mb-2">
              {t('auth.demoLogins')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setRole('donor');
                  setEmail('donor@foodbridge.org');
                  setPassword('demo1234');
                }}
                className="p-2 border border-charcoal-200 rounded text-left hover:bg-surface-sunken"
                style={{ borderRadius: '5px' }}
              >
                <strong>{t('auth.roleDonor')}:</strong> donor@foodbridge.org
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole('ngo');
                  setEmail('ngo@foodbridge.org');
                  setPassword('demo1234');
                }}
                className="p-2 border border-charcoal-200 rounded text-left hover:bg-surface-sunken"
                style={{ borderRadius: '5px' }}
              >
                <strong>{t('auth.roleNGO')}:</strong> ngo@foodbridge.org
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole('driver');
                  setEmail('driver@foodbridge.org');
                  setPassword('demo1234');
                }}
                className="p-2 border border-charcoal-200 rounded text-left hover:bg-surface-sunken"
                style={{ borderRadius: '5px' }}
              >
                <strong>{t('auth.roleDriver')}:</strong> driver@foodbridge.org
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole('driver');
                  setEmail('pendingdriver@foodbridge.org');
                  setPassword('demo1234');
                }}
                className="p-2 border border-charcoal-200 rounded text-left hover:bg-surface-sunken"
                style={{ borderRadius: '5px' }}
              >
                <strong>{t('auth.demoPendingDriver')}:</strong> pendingdriver@foodbridge.org
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail('admin@foodbridge.org');
                  setPassword('demo1234');
                }}
                className="p-2 border border-charcoal-200 rounded text-left hover:bg-surface-sunken sm:col-span-2"
                style={{ borderRadius: '5px' }}
              >
                <strong>Admin:</strong> admin@foodbridge.org
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
