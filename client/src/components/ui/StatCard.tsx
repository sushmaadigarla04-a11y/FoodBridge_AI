import React, { useEffect, useState } from 'react';
import { clsx } from 'clsx';

export interface StatCardProps {
  label: string;
  value: number;
  unit?: string;
  icon?: React.ReactNode;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  unit,
  icon,
  className,
}) => {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    // Respect prefers-reduced-motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayValue(value);
      return;
    }

    let start = 0;
    const duration = 800; // ms
    const startTime = performance.now();

    const update = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const current = Math.floor(progress * value);
      setDisplayValue(current);
      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        setDisplayValue(value);
      }
    };

    requestAnimationFrame(update);
  }, [value]);

  return (
    <div
      className={clsx(
        'bg-surface-raised rounded-lg border border-charcoal-200 p-4 shadow-card',
        className
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-charcoal-400">{label}</span>
        {icon && <div className="text-primary">{icon}</div>}
      </div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="text-2xl font-bold text-charcoal tracking-tight">
          {displayValue.toLocaleString()}
        </span>
        {unit && <span className="text-xs text-charcoal-400">{unit}</span>}
      </div>
    </div>
  );
};
