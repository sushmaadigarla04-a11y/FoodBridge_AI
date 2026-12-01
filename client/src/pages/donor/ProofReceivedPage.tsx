import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, EmptyState, Button } from '@/components/ui';
import { Image as ImageIcon, Heart, Flag, MapPin, Users } from 'lucide-react';
import { getDonorDonations } from '@/services/api';

export const ProofReceivedPage: React.FC = () => {
  const { t } = useTranslation();
  const [completed, setCompleted] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [thanksSentIds, setThanksSentIds] = useState<string[]>([]);

  useEffect(() => {
    const fetchProofs = async () => {
      setLoading(true);
      try {
        const data = await getDonorDonations();
        setCompleted(data.filter((d: any) => d.status === 'COMPLETED' && d.proof));
      } catch {
        const local = JSON.parse(localStorage.getItem('foodbridge_demo_listings') || '[]');
        setCompleted(local.filter((d: any) => d.status === 'COMPLETED' && d.proof));
      } finally {
        setLoading(false);
      }
    };
    fetchProofs();
  }, []);

  const handleSendThanks = (id: string) => {
    setThanksSentIds((prev) => [...prev, id]);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-charcoal">{t('proof.title')}</h1>
        <p className="text-sm text-charcoal-400 mt-1">
          Photos and distribution records sent back by NGOs after serving meals
        </p>
      </div>

      {loading ? (
        <Card className="text-center py-8 text-xs text-charcoal-400">{t('common.loading')}</Card>
      ) : completed.length === 0 ? (
        <Card>
          <EmptyState
            title={t('common.noResults')}
            description="When an NGO completes distribution, their photo proof will appear here."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {completed.map((d) => {
            const hasSentThanks = thanksSentIds.includes(d._id);
            return (
              <Card key={d._id} className="space-y-4 flex flex-col justify-between">
                <div>
                  <div className="aspect-video rounded overflow-hidden bg-charcoal-100 mb-3 flex items-center justify-center">
                    {d.proof?.photos && d.proof.photos[0] ? (
                      <img
                        src={d.proof.photos[0]}
                        alt="Distribution proof"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-10 h-10 text-charcoal-300" />
                    )}
                  </div>
                  <h3 className="font-bold text-charcoal text-base">{d.foodName}</h3>
                  <p className="text-xs text-charcoal-500 mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {t('proof.place', { place: d.proof?.place || 'Community distribution point' })}
                  </p>
                  <p className="text-xs text-charcoal-500 mt-1 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {t('proof.peopleServed', { count: d.proof?.peopleServed || d.servings })}
                  </p>
                  {d.proof?.note && (
                    <p className="text-xs text-charcoal-600 mt-2 bg-surface-sunken p-2 rounded">
                      {d.proof.note}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-charcoal-100">
                  <Button
                    variant={hasSentThanks ? 'secondary' : 'primary'}
                    size="sm"
                    leftIcon={<Heart className="w-3.5 h-3.5" />}
                    onClick={() => handleSendThanks(d._id)}
                  >
                    {hasSentThanks ? t('proof.thanksSent') : t('proof.sendThanks')}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Flag className="w-3.5 h-3.5" />}
                    onClick={() => alert('Report filed for admin review.')}
                  >
                    {t('proof.reportProblem')}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ProofReceivedPage;
