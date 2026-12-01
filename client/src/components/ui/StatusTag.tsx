import React from 'react';
import { useTranslation } from 'react-i18next';
import { clsx } from 'clsx';

export interface StatusTagProps {
  status: string;
  className?: string;
}

export const StatusTag: React.FC<StatusTagProps> = ({ status, className }) => {
  const { t } = useTranslation();

  const getStatusColor = (s: string) => {
    switch (s) {
      case 'PENDING':
      case 'ASSESSED':
        return 'bg-charcoal-100 text-charcoal-700 border-charcoal-200';
      case 'LISTED':
        return 'bg-green-50 text-success border-green-200';
      case 'CLAIMED':
      case 'DISPATCHED':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'EN_ROUTE_TO_DONOR':
      case 'PICKED_UP':
      case 'EN_ROUTE_TO_DISTRIBUTION':
        return 'bg-amber-50 text-warning border-amber-200';
      case 'ARRIVED':
      case 'DISTRIBUTED':
      case 'DELIVERED_PENDING_PROOF':
        return 'bg-accent-50 text-accent-700 border-accent-200';
      case 'COMPLETED':
        return 'bg-primary-50 text-primary-700 border-primary-200';
      case 'CANCELLED':
      case 'EXPIRED':
      case 'REJECTED_UNSAFE':
        return 'bg-red-50 text-error border-red-200';
      default:
        return 'bg-charcoal-100 text-charcoal-700 border-charcoal-200';
    }
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border',
        getStatusColor(status),
        className
      )}
    >
      {t(`status.${status}`, status)}
    </span>
  );
};
