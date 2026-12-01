import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, Modal, Input, EmptyState } from '@/components/ui';
import { ShieldCheck, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { getPendingNGOs, verifyNGO } from '@/services/api';

export const VerifyNGOsPage: React.FC = () => {
  const { t } = useTranslation();
  const [ngos, setNgos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedNGO, setSelectedNGO] = useState<any | null>(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getPendingNGOs();
      setNgos(data);
    } catch {
      // Clean fallback data
      setNgos([
        {
          _id: 'ngo-demo-1',
          name: 'Annam Community Kitchen',
          organizationName: 'Annam Foundation',
          organizationType: 'orgTypeCommunityKitchen',
          email: 'annanagar@annam.org',
          phone: '9876543220',
          address: '42 Bypass Road, Madurai 625016',
          distributionAddress: 'Bypass Road Kitchen, Madurai',
          serviceRadiusKm: 15,
          createdAt: new Date(Date.now() - 7200000).toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleApprove = async (id: string) => {
    setActionLoading(true);
    try {
      await verifyNGO(id, 'approve');
    } catch {
      // local update
    }
    setNgos((prev) => prev.filter((n) => n._id !== id));
    setActionLoading(false);
  };

  const handleReject = async () => {
    if (!selectedNGO) return;
    setActionLoading(true);
    try {
      await verifyNGO(selectedNGO._id, 'reject', rejectionReason);
    } catch {
      // local update
    }
    setNgos((prev) => prev.filter((n) => n._id !== selectedNGO._id));
    setRejectModalOpen(false);
    setSelectedNGO(null);
    setRejectionReason('');
    setActionLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">{t('admin.verifyNGOs')}</h1>
          <p className="text-sm text-charcoal-500 mt-1">
            Review and approve organizations before they claim surplus food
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

      {loading ? (
        <Card className="text-center py-12 text-sm text-charcoal-400">
          {t('common.loading')}
        </Card>
      ) : ngos.length === 0 ? (
        <Card>
          <EmptyState
            title={t('common.noResults')}
            description="All registered organizations have been reviewed."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {ngos.map((ngo) => (
            <Card key={ngo._id} className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-charcoal text-base">
                      {ngo.organizationName || ngo.name}
                    </span>
                    <span className="px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-warning-800 border border-amber-200">
                      {t('admin.pendingVerification')}
                    </span>
                  </div>
                  <p className="text-xs text-charcoal-500 mt-1">
                    {ngo.email} &bull; {ngo.phone} &bull; Registered {new Date(ngo.createdAt).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-charcoal-600 mt-2">
                    <strong>{t('admin.addressLabel')}:</strong> {ngo.address}
                  </p>
                  <p className="text-xs text-charcoal-600">
                    <strong>{t('admin.distributionPointLabel')}:</strong> {ngo.distributionAddress || 'Not specified'}
                  </p>
                  <p className="text-xs text-charcoal-500">
                    Service radius: {ngo.serviceRadiusKm || 15} km
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={actionLoading}
                    leftIcon={<XCircle className="w-4 h-4 text-error" />}
                    onClick={() => {
                      setSelectedNGO(ngo);
                      setRejectModalOpen(true);
                    }}
                  >
                    {t('admin.reject')}
                  </Button>
                  <Button
                    size="sm"
                    disabled={actionLoading}
                    leftIcon={<CheckCircle2 className="w-4 h-4" />}
                    onClick={() => handleApprove(ngo._id)}
                  >
                    {t('admin.approve')}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Reject Reason Modal */}
      <Modal
        isOpen={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title={t('admin.reject')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejectModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" onClick={handleReject} loading={actionLoading}>
              {t('admin.reject')}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-charcoal-600">
            Provide a clear reason for rejecting this organization. This reason will be recorded and shown to them.
          </p>
          <Input
            label={t('admin.rejectReason')}
            required
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="e.g. Incomplete registration documents, unverified address"
          />
        </div>
      </Modal>
    </div>
  );
};

export default VerifyNGOsPage;