import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Card, StatCard, Button, Badge } from '@/components/ui';
import {
  MapPin,
  Truck,
  Users,
  ShieldAlert,
  Package,
  RefreshCw,
} from 'lucide-react';
import { getNGOFeed, getNGOVehicles, getNGODrivers } from '@/services/api';
import { getCurrentUser } from '@/utils/auth';

export const NGODashboard: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const currentUser = getCurrentUser();
  const isVerified = currentUser?.isVerified !== false;

  const [feedCount, setFeedCount] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const [vehicleCount, setVehicleCount] = useState(3);
  const [driverCount, setDriverCount] = useState(2);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const feed = await getNGOFeed();
      setFeedCount(feed.filter((l: any) => l.status === 'LISTED').length);
      setActiveCount(feed.filter((l: any) => l.status === 'CLAIMED' || l.status === 'DISPATCHED' || l.status === 'EN_ROUTE_TO_DONOR' || l.status === 'PICKED_UP').length);

      const v = await getNGOVehicles();
      if (Array.isArray(v)) setVehicleCount(v.length);

      const d = await getNGODrivers();
      if (Array.isArray(d)) setDriverCount(d.length);
    } catch {
      // Local fallback
      const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
      setFeedCount(local.filter((l: any) => l.status === 'LISTED').length);
      setActiveCount(local.filter((l: any) => l.status === 'CLAIMED' || l.status === 'DISPATCHED').length);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">{t('ngo.dashboard')}</h1>
          <p className="text-sm text-charcoal-400 mt-1">
            {currentUser?.organizationName || 'Madurai Food Aid Foundation'} &bull; Fleet and logistics management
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

      {!isVerified && (
        <div className="p-4 rounded bg-amber-50 border border-amber-200 flex items-start gap-3 text-warning-800 text-sm">
          <ShieldAlert className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
          <p className="font-semibold">{t('ngo.verificationRequired')}</p>
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={t('ngo.nearbyListings')}
          value={feedCount}
          icon={<MapPin className="w-5 h-5 text-accent" />}
        />
        <StatCard
          label={t('ngo.activeDeliveries')}
          value={activeCount}
          icon={<Package className="w-5 h-5 text-primary" />}
        />
        <StatCard
          label={t('ngo.fleet')}
          value={vehicleCount}
          icon={<Truck className="w-5 h-5 text-charcoal-600" />}
        />
        <StatCard
          label={t('ngo.drivers')}
          value={driverCount}
          icon={<Users className="w-5 h-5 text-primary-600" />}
        />
      </div>

      {/* Quick Action Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="space-y-3">
          <h2 className="text-base font-bold text-charcoal">{t('ngo.nearbyListings')}</h2>
          <p className="text-xs text-charcoal-500">
            Browse active food listings within your service radius and claim them for collection.
          </p>
          <Button onClick={() => navigate('/ngo/nearby')}>
            View Nearby Listings ({feedCount})
          </Button>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-bold text-charcoal">{t('ngo.activeDeliveries')}</h2>
          <p className="text-xs text-charcoal-500">
            Assign online drivers, dispatch vehicles, generate arrival verification codes, and upload distribution proof.
          </p>
          <Button variant="outline" onClick={() => navigate('/ngo/active-deliveries')}>
            Manage Deliveries ({activeCount})
          </Button>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-bold text-charcoal">{t('ngo.fleet')}</h2>
          <p className="text-xs text-charcoal-500">
            Register and inspect organization vehicles (Bikes, Autos, and Vans) categorized by capacity.
          </p>
          <Button variant="outline" onClick={() => navigate('/ngo/fleet')}>
            Manage Fleet ({vehicleCount})
          </Button>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-bold text-charcoal">{t('ngo.drivers')}</h2>
          <p className="text-xs text-charcoal-500">
            Manage drivers registered by your organization, check online status, and assign vehicles.
          </p>
          <Button variant="outline" onClick={() => navigate('/ngo/drivers')}>
            Manage Drivers ({driverCount})
          </Button>
        </Card>
      </div>
    </div>
  );
};
export default NGODashboard;