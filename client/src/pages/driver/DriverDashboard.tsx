import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Card, StatCard, Button, Badge } from '@/components/ui';
import { Power, ClipboardList, Navigation, History, Truck } from 'lucide-react';
import { getDriverJobs } from '@/services/api';
import { getCurrentUser } from '@/utils/auth';
import DriverPendingApproval from './DriverPendingApproval';

export const DriverDashboard: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const currentUser = getCurrentUser();

  const [isApproved, setIsApproved] = useState(
    currentUser?.role === 'driver' && currentUser?.driverStatus && currentUser?.driverStatus !== 'APPROVED'
      ? false
      : true
  );
  const [isOnline, setIsOnline] = useState(true);
  const [assignedCount, setAssignedCount] = useState(0);
  const [activeJob, setActiveJob] = useState<any | null>(null);

  useEffect(() => {
    if (!isApproved) return;

    const fetchJobs = async () => {
      try {
        const jobs = await getDriverJobs();
        const active = jobs.find((j: any) =>
          ['DISPATCHED', 'EN_ROUTE_TO_DONOR', 'PICKED_UP', 'EN_ROUTE_TO_DISTRIBUTION', 'ARRIVED'].includes(j.status)
        );
        setActiveJob(active || null);
        setAssignedCount(jobs.filter((j: any) => j.status === 'DISPATCHED').length);
      } catch {
        const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
        const active = local.find((j: any) =>
          ['DISPATCHED', 'EN_ROUTE_TO_DONOR', 'PICKED_UP', 'EN_ROUTE_TO_DISTRIBUTION', 'ARRIVED'].includes(j.status)
        );
        setActiveJob(active || null);
        setAssignedCount(local.filter((j: any) => j.status === 'DISPATCHED').length);
      }
    };
    fetchJobs();
  }, [isApproved]);

  if (!isApproved) {
    return <DriverPendingApproval onApproved={() => setIsApproved(true)} />;
  }

  return (
    <div className="space-y-6 max-w-lg mx-auto">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-charcoal">{t('driver.dashboard')}</h1>
          <p className="text-xs text-charcoal-400">
            {currentUser?.name || 'Raju Selvam'} &bull; Auto TN-59-CD-5678 (100 kg)
          </p>
        </div>
        <Button
          variant={isOnline ? 'primary' : 'secondary'}
          size="sm"
          leftIcon={<Power className="w-4 h-4" />}
          onClick={() => setIsOnline(!isOnline)}
        >
          {isOnline ? t('driver.online') : t('driver.offline')}
        </Button>
      </div>

      {!isOnline ? (
        <Card className="text-center py-12">
          <p className="text-sm text-charcoal-500">{t('driver.goOnline')}</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Quick Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <StatCard
              label={t('sidebar.myJobs')}
              value={assignedCount}
              icon={<ClipboardList className="w-5 h-5 text-accent" />}
            />
            <StatCard
              label="Assigned Vehicle"
              value={1}
              unit="Auto (100 kg)"
              icon={<Truck className="w-5 h-5 text-primary" />}
            />
          </div>

          {/* Active Job Alert / Shortcut */}
          {activeJob ? (
            <Card className="border-l-4 border-primary space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-primary">In Progress Job</span>
                <Badge variant="warning">{activeJob.status}</Badge>
              </div>
              <h3 className="font-bold text-charcoal text-base">{activeJob.foodName}</h3>
              <p className="text-xs text-charcoal-500">Pickup: {activeJob.pickupAddress}</p>
              <Button fullWidth onClick={() => navigate('/driver/active-job')}>
                Continue Delivery Workflow
              </Button>
            </Card>
          ) : (
            <Card className="space-y-3">
              <h3 className="font-bold text-charcoal text-base">{t('driver.noActiveJob')}</h3>
              <p className="text-xs text-charcoal-500">
                You are online and ready to receive dispatch notifications from your NGO.
              </p>
              <Button variant="outline" onClick={() => navigate('/driver/my-jobs')}>
                Check My Jobs ({assignedCount})
              </Button>
            </Card>
          )}

          {/* Other Navigation Shortcuts */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <Button
              variant="outline"
              leftIcon={<ClipboardList className="w-4 h-4" />}
              onClick={() => navigate('/driver/my-jobs')}
            >
              {t('sidebar.myJobs')}
            </Button>
            <Button
              variant="outline"
              leftIcon={<History className="w-4 h-4" />}
              onClick={() => navigate('/driver/history')}
            >
              {t('sidebar.history')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DriverDashboard;
