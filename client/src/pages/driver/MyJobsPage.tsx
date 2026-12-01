import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Card, Button, Badge, Modal, Input, EmptyState } from '@/components/ui';
import { ClipboardList, CheckCircle, XCircle, MapPin, Scale, RefreshCw } from 'lucide-react';
import { getDriverJobs, acceptDriverJob, declineDriverJob } from '@/services/api';

export const MyJobsPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [declineModalOpen, setDeclineModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<any | null>(null);
  const [declineReason, setDeclineReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadJobs = async () => {
    setLoading(true);
    try {
      const data = await getDriverJobs();
      setJobs(data);
    } catch {
      // Local fallback for assigned jobs
      const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
      const assigned = local.filter((l: any) => l.status === 'DISPATCHED');
      setJobs(assigned);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
    const interval = setInterval(loadJobs, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleAccept = async (job: any) => {
    setActionLoading(true);
    try {
      await acceptDriverJob(job._id);
    } catch {
      // update local
      const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
      const updated = local.map((l: any) =>
        l._id === job._id ? { ...l, status: 'EN_ROUTE_TO_DONOR' } : l
      );
      localStorage.setItem('foodbridge_demo_listings', JSON.stringify(updated));
    }
    setActionLoading(false);
    navigate('/driver/active-job');
  };

  const handleDecline = async () => {
    if (!selectedJob) return;
    setActionLoading(true);
    try {
      await declineDriverJob(selectedJob._id, declineReason);
    } catch {
      // update local
      const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
      const updated = local.map((l: any) =>
        l._id === selectedJob._id ? { ...l, status: 'CLAIMED' } : l
      );
      localStorage.setItem('foodbridge_demo_listings', JSON.stringify(updated));
    }
    setJobs((prev) => prev.filter((j) => j._id !== selectedJob._id));
    setDeclineModalOpen(false);
    setSelectedJob(null);
    setDeclineReason('');
    setActionLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">{t('sidebar.myJobs')}</h1>
          <p className="text-sm text-charcoal-400 mt-1">
            Jobs assigned to you by your organization coordinator. Jobs appear here only after dispatch.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
          onClick={loadJobs}
        >
          {t('common.retry')}
        </Button>
      </div>

      <Card>
        {loading ? (
          <div className="text-center py-8 text-xs text-charcoal-400">{t('common.loading')}</div>
        ) : jobs.length === 0 ? (
          <EmptyState
            title={t('driver.noActiveJob')}
            description="When your organization claims surplus food and dispatches you, the assignment will appear here."
          />
        ) : (
          <div className="space-y-4">
            {jobs.map((job) => (
              <div
                key={job._id}
                className="p-4 rounded border border-charcoal-200 bg-surface-raised space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-charcoal text-base">{job.foodName}</span>
                    <Badge variant="warning">{job.status}</Badge>
                  </div>
                  <span className="text-xs text-primary font-semibold">
                    {job.weightKg} kg &bull; {t('listing.servingsAbout', { count: job.servings })}
                  </span>
                </div>

                <p className="text-xs text-charcoal-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-charcoal-400" />
                  Pickup: {job.pickupAddress}
                </p>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-charcoal-100">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={actionLoading}
                    leftIcon={<XCircle className="w-3.5 h-3.5 text-error" />}
                    onClick={() => {
                      setSelectedJob(job);
                      setDeclineModalOpen(true);
                    }}
                  >
                    {t('ngo.decline')}
                  </Button>
                  <Button
                    size="sm"
                    disabled={actionLoading}
                    leftIcon={<CheckCircle className="w-3.5 h-3.5" />}
                    onClick={() => handleAccept(job)}
                  >
                    Accept Job
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Decline Modal */}
      <Modal
        isOpen={declineModalOpen}
        onClose={() => setDeclineModalOpen(false)}
        title={t('ngo.decline')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeclineModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" onClick={handleDecline} loading={actionLoading}>
              {t('ngo.decline')}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-charcoal-600">
            Please provide a reason for declining this assignment so your coordinator can reassign it.
          </p>
          <Input
            label={t('ngo.declineReason')}
            required
            value={declineReason}
            onChange={(e) => setDeclineReason(e.target.value)}
            placeholder="e.g. Fuel low, flat tire, traffic delay"
          />
        </div>
      </Modal>
    </div>
  );
};

export default MyJobsPage;
