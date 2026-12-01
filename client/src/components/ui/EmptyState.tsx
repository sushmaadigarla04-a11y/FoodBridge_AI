import React from 'react';
import { clsx } from 'clsx';
import { Inbox } from 'lucide-react';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className,
}) => {
  return (
    <div
      className={clsx(
        'flex flex-col items-center justify-center text-center p-8 bg-surface-raised border border-dashed border-charcoal-200 rounded-lg',
        className
      )}
    >
      <div className="w-12 h-12 flex items-center justify-center text-charcoal-400 mb-3">
        {icon || <Inbox className="w-10 h-10 stroke-1" />}
      </div>
      <h3 className="text-sm font-semibold text-charcoal">{title}</h3>
      {description && (
        <p className="text-xs text-charcoal-400 mt-1 max-w-sm">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
