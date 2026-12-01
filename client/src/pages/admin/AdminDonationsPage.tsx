import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, Select, Badge, EmptyState, Modal, Timeline } from '@/components/ui';
import { Gift, FileText, RefreshCw, X } from 'lucide-react';
import { getAdminDonations } from '@/services/api';

export const AdminDonationsPage: React.FC = () => {
  const { t } = useTranslation();
  const [donations, setDonations] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selectedDonation, setSelectedDonation] = useState<any | null>(null);

  const loadDonations = async () => {
    setLoading(true);
    try {
      const data = await getAdminDonations(statusFilter);
      setDonations(data);
    } catch {
      // Local fallback
      setDonations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDonations();
  }, [statusFilter]);

  const filtered = donations.filter((d) => {
    if (statusFilter !== 'all' && d.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">{t('admin.allDonations')}</h1>
          <p className="text-sm text-charcoal-500 mt-1">{t('admin.auditDonations')}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
          onClick={loadDonations}
        >
          {t('common.retry')}
        </Button>
      </div>

      <div className="flex justify-end">
        <div className="w-full sm:w-64">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All statuses' },
              { value: 'LISTED', label: 'Listed' },
              { value: 'CLAIMED', label: 'Claimed' },
              { value: 'DISPATCHED', label: 'Dispatched' },
              { value: 'PICKED_UP', label: 'Picked up' },
              { value: 'COMPLETED', label: 'Completed' },
              { value: 'EXPIRED', label: 'Expired' },
              { value: 'REJECTED_UNSAFE', label: 'Rejected (Unsafe)' },
            ]}
          />
        </div>
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-charcoal">
            <thead className="bg-surface-sunken border-b border-charcoal-200 uppercase font-semibold text-charcoal-500">
              <tr>
                <th className="p-3">{t('admin.foodListing')}</th>
                <th className="p-3">{t('admin.weightServings')}</th>
                <th className="p-3">{t('admin.safetyStatus')}</th>
                <th className="p-3">{t('admin.allDonations')}</th>
                <th className="p-3 text-right">{t('admin.eventLog')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-charcoal-400">
                    <EmptyState title={t('common.noResults')} />
                  </td>
                </tr>
              ) : (
                filtered.map((d) => (
                  <tr key={d._id} className="hover:bg-surface-sunken">
                    <td className="p-3">
                      <p className="font-bold text-charcoal">{d.foodName}</p>
                      <p className="text-charcoal-400 text-[11px]">{d.pickupAddress}</p>
                    </td>
                    <td className="p-3">
                      {d.weightKg} kg &bull; {d.servings} servings
                    </td>
                    <td className="p-3">
                      <Badge variant={d.assessment?.status === 'FRESH' ? 'success' : d.assessment?.status === 'NEAR_EXPIRY' ? 'warning' : 'error'}>
                        {d.assessment?.status || 'UNKNOWN'}
                      </Badge>
                    </td>
                    <td className="p-3">
                      <Badge variant={d.status === 'COMPLETED' ? 'success' : 'default'}>
                        {d.status}
                      </Badge>
                    </td>
                    <td className="p-3 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<FileText className="w-3.5 h-3.5" />}
                        onClick={() => setSelectedDonation(d)}
                      >
                        Event Log
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Detail Drawer Modal for Event Log */}
      {selectedDonation && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedDonation(null)}
          title={`Lifecycle Log: ${selectedDonation.foodName}`}
        >
          <div className="space-y-4">
            <div className="p-3 bg-surface-sunken rounded border border-charcoal-200 text-xs">
              <p><strong>{t('admin.addressLabel')}:</strong> {selectedDonation.pickupAddress}</p>
              <p><strong>{t('admin.safetyStatus')}:</strong> {selectedDonation.assessment?.status} ({selectedDonation.assessment?.reasonCode})</p>
              <p><strong>{t('admin.auditDonations')}:</strong> {new Date(selectedDonation.createdAt).toLocaleString()}</p>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-charcoal tracking-wider mb-2">
                Timeline Events
              </h4>
              <Timeline events={selectedDonation.events || []} />
            </div>

            <div className="flex justify-end pt-2">
              <Button onClick={() => setSelectedDonation(null)}>
                {t('common.close')}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default AdminDonationsPage;
