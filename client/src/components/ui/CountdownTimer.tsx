import React, { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { Clock } from 'lucide-react';

export interface CountdownTimerProps {
  targetDate: string | Date;
  onExpire?: () => void;
  className?: string;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  targetDate,
  onExpire,
  className,
}) => {
  const [timeLeft, setTimeLeft] = useState<{
    hours: number;
    minutes: number;
    seconds: number;
    totalMs: number;
  }>({ hours: 0, minutes: 0, seconds: 0, totalMs: 0 });

  useEffect(() => {
    const calculate = () => {
      const now = new Date().getTime();
      const target = new Date(targetDate).getTime();
      const diff = target - now;

      if (diff <= 0) {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0, totalMs: 0 });
        if (onExpire) onExpire();
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft({ hours, minutes, seconds, totalMs: diff });
    };

    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [targetDate, onExpire]);

  const isUrgent = timeLeft.totalMs > 0 && timeLeft.totalMs < 60 * 60 * 1000; // < 60 min
  const isExpired = timeLeft.totalMs <= 0;

  const pad = (n: number) => n.toString().padStart(2, '0');

  return (
    <div
      className={clsx(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono font-medium border',
        isExpired
          ? 'bg-red-50 text-error border-red-200'
          : isUrgent
          ? 'bg-amber-50 text-warning border-amber-200'
          : 'bg-surface-sunken text-charcoal border-charcoal-200',
        className
      )}
    >
      <Clock className="w-3.5 h-3.5" />
      <span>
        {pad(timeLeft.hours)}:{pad(timeLeft.minutes)}:{pad(timeLeft.seconds)}
      </span>
    </div>
  );
};
