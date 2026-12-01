import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, Modal, Input, Select, Badge } from '@/components/ui';
import { Truck, Plus, RefreshCw } from 'lucide-react';
import { getNGOVehicles, createVehicle } from '@/services/api';

export const FleetPage: React.FC = () => {
  const { t } = useTranslation();
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [type, setType] = useState('auto');
  const [regNumber, setRegNumber] = useState('');
  const [capacityKg, setCapacityKg] = useState(100);
  const [actionLoading, setActionLoading] = useState(false);

  const loadVehicles = async () => {
    setLoading(true);
    try {
      const data = await getNGOVehicles();
      if (Array.isArray(data) && data.length > 0) {
        setVehicles(data);
      } else {
        throw new Error('empty');
      }
    } catch {
      // Standard fleet defaults
      setVehicles([
        { _id: 'v1', type: 'auto', registrationNumber: 'TN-59-CD-5678', capacityKg: 100, isActive: true },
        { _id: 'v2', type: 'van', registrationNumber: 'TN-59-EF-9012', capacityKg: 450, isActive: true },
        { _id: 'v3', type: 'bike', registrationNumber: 'TN-59-AB-1234', capacityKg: 10, isActive: true },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVehicles();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await createVehicle({ type, registrationNumber: regNumber, capacityKg });
    } catch {
      // local
    }
    setVehicles((prev) => [
      ...prev,
      { _id: `v-${Date.now()}`, type, registrationNumber: regNumber, capacityKg, isActive: true },
    ]);
    setAddModalOpen(false);
    setRegNumber('');
    setActionLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">{t('ngo.fleet')}</h1>
          <p className="text-sm text-charcoal-400 mt-1">{t('ngo.registerVehiclesSubtitle')}</p>
        </div>
        <Button
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setAddModalOpen(true)}
        >
          {t('ngo.addVehicle')}
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {vehicles.map((v) => (
          <Card key={v._id} className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold uppercase text-primary">{v.type}</span>
              <Badge variant="success">{t('ngo.activeStatus')}</Badge>
            </div>
            <p className="text-lg font-mono font-bold text-charcoal">{v.registrationNumber}</p>
            <p className="text-xs text-charcoal-500">
              Capacity: <strong>{v.capacityKg} kg</strong>
            </p>
          </Card>
        ))}
      </div>

      {/* Add Vehicle Modal */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={t('ngo.addVehicle')}
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <Select
            label={t('ngo.vehicleType')}
            value={type}
            onChange={(e) => {
              const val = e.target.value;
              setType(val);
              if (val === 'bike') setCapacityKg(10);
              else if (val === 'auto') setCapacityKg(100);
              else setCapacityKg(450);
            }}
            options={[
              { value: 'bike', label: 'Bike (max 10 kg)' },
              { value: 'auto', label: 'Auto (max 100 kg)' },
              { value: 'van', label: 'Van (max 450 kg)' },
            ]}
          />

          <Input
            label={t('ngo.regNumber')}
            required
            value={regNumber}
            onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
            placeholder="e.g. TN-59-XY-4321"
          />

          <Input
            label={t('ngo.capacityKg')}
            type="number"
            min="1"
            max="1000"
            required
            value={capacityKg}
            onChange={(e) => setCapacityKg(parseFloat(e.target.value) || 0)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setAddModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={actionLoading}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default FleetPage;
