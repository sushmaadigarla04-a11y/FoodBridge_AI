import React from 'react';
import { clsx } from 'clsx';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface TimelineEvent {
  status: string;
  timestamp?: string | Date;
  actor?: string;
  note?: string;
  state?: 'completed' | 'in_progress' | 'upcoming';
  elapsedTime?: string;
}

export interface TimelineProps {
  events: TimelineEvent[];
  className?: string;
}

export const Timeline: React.FC<TimelineProps> = ({ events, className }) => {
  const { t } = useTranslation();

  return (
    <div className={clsx('relative pl-6 space-y-6', className)}>
      <div className="absolute top-2 bottom-2 left-2.5 w-0.5 bg-charcoal-200" />
      {events.map((event, index) => {
        // Determine state: explicit event.state, otherwise completed if timestamp exists, in_progress if latest active
        const itemState = event.state || (event.timestamp ? (index === events.length - 1 ? 'in_progress' : 'completed') : 'upcoming');

        const dateStr = event.timestamp ? new Date(event.timestamp).toLocaleString() : null;

        return (
          <div key={index} className="relative flex items-start group">
            {/* Visual Node: Completed (check), In Progress (pulsing dot), Upcoming (empty ring) */}
            {itemState === 'completed' && (
              <div className="absolute -left-6 top-1 w-5 h-5 rounded flex items-center justify-center text-white bg-green-700 border border-green-700">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
            )}

            {itemState === 'in_progress' && (
              <div className="absolute -left-6 top-1 w-5 h-5 rounded flex items-center justify-center bg-surface-raised border-2 border-primary">
                <span className="w-2 h-2 rounded bg-primary animate-pulse" />
              </div>
            )}

            {itemState === 'upcoming' && (
              <div className="absolute -left-6 top-1 w-5 h-5 rounded flex items-center justify-center bg-surface-raised border border-charcoal-300" />
            )}

            <div className="ml-2 w-full">
              <div className="flex items-center gap-2">
                <p
                  className={clsx(
                    'text-sm font-semibold',
                    itemState === 'upcoming' ? 'text-charcoal-400' : 'text-charcoal'
                  )}
                >
                  {t(`status.${event.status}`, event.status)}
                </p>

                {itemState === 'in_progress' && (
                  <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-primary-100 text-primary border border-primary-200">
                    {t('tracking.inProgress')}
                  </span>
                )}
              </div>

              {dateStr && (
                <p className="text-xs text-charcoal-400 mt-0.5">{dateStr}</p>
              )}

              {itemState === 'in_progress' && event.elapsedTime && (
                <p className="text-xs text-primary font-medium mt-0.5">
                  {t('tracking.timeElapsed', { time: event.elapsedTime })}
                </p>
              )}

              {event.actor && (
                <p
                  className={clsx(
                    'text-xs mt-0.5 font-medium',
                    itemState === 'upcoming' ? 'text-charcoal-400' : 'text-charcoal-500'
                  )}
                >
                  {event.actor}
                </p>
              )}

              {event.note && (
                <p className="text-xs text-charcoal-600 mt-1 bg-surface-sunken p-2 rounded border border-charcoal-100">
                  {event.note}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
