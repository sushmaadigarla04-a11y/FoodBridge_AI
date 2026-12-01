import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Badge, EmptyState } from '@/components/ui';
import { CheckCircle2, MapPin, Users, Calendar } from 'lucide-react';
import { getNGOFeed } from '@/services/api';

export const NGOHistoryPage: React.FC = () => {
  const { t } = useTranslation();
  const [completed, setCompleted] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      try {
        const feed = await getNGOFeed();
        setCompleted(feed.filter((l: any) => l.status === 'COMPLETED'));
      } catch {
        const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
        setCompleted(local.filter((l: any) => l.status === 'COMPLETED'));
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-charcoal">{t('sidebar.history')}</h1>
        <p className="text-sm text-charcoal-400 mt-1">{t('ngo.archivedLogSubtitle')}</p>
      </div>

      <Card>
        {loading ? (
          <div className="text-center py-8 text-xs text-charcoal-400">{t('common.loading')}</div>
        ) : completed.length === 0 ? (
          <EmptyState
            title={t('common.noResults')}
            description="Your organization has not completed any food distributions yet."
          />
        ) : (
          <div className="space-y-3">
            {completed.map((item) => (
              <div
                key={item._id}
                className="p-4 rounded border border-charcoal-200 bg-surface-raised space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-success" />
                    <span className="font-bold text-charcoal text-sm">{item.foodName}</span>
                  </div>
                  <Badge variant="success">{t('status.COMPLETED')}</Badge>
                </div>
                <div className="text-xs text-charcoal-500 grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {item.proof?.place || 'Community Kitchen'}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {item.proof?.peopleServed || item.servings} people served
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(item.proof?.uploadedAt || item.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default NGOHistoryPage;
