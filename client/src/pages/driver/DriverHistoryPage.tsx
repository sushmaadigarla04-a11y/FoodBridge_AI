import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Badge, EmptyState } from '@/components/ui';
import { CheckCircle2, MapPin, Users, Calendar } from 'lucide-react';
import { getDriverJobs } from '@/services/api';

export const DriverHistoryPage: React.FC = () => {
  const { t } = useTranslation();
  const [completed, setCompleted] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      try {
        const jobs = await getDriverJobs();
        setCompleted(jobs.filter((j: any) => j.status === 'COMPLETED'));
      } catch {
        const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
        setCompleted(local.filter((j: any) => j.status === 'COMPLETED'));
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  return (
    <div className="space-y-6 max-w-lg mx-auto">
      <div>
        <h1 className="text-xl font-bold text-charcoal">{t('sidebar.history')}</h1>
        <p className="text-xs text-charcoal-400 mt-0.5">{t('driver.recordOfDeliveries')}</p>
      </div>

      <Card>
        {loading ? (
          <div className="text-center py-8 text-xs text-charcoal-400">{t('common.loading')}</div>
        ) : completed.length === 0 ? (
          <EmptyState
            title={t('common.noResults')}
            description="You have not completed any deliveries yet."
          />
        ) : (
          <div className="space-y-3">
            {completed.map((job) => (
              <div
                key={job._id}
                className="p-3 rounded border border-charcoal-200 bg-surface-raised space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-success" />
                    <span className="font-bold text-charcoal text-sm">{job.foodName}</span>
                  </div>
                  <Badge variant="success" className="text-[10px]">
                    {t('status.COMPLETED')}
                  </Badge>
                </div>
                <p className="text-xs text-charcoal-500">
                  {job.weightKg} kg &bull; {job.proof?.peopleServed || job.servings} people served
                </p>
                <p className="text-[11px] text-charcoal-400 flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(job.proof?.uploadedAt || job.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default DriverHistoryPage;
