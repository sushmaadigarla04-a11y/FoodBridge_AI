import React from 'react';
import { clsx } from 'clsx';

export interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'rect' | 'circle';
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className,
  variant = 'text',
}) => {
  const variants = {
    text: 'h-4 w-full rounded',
    rect: 'h-24 w-full rounded',
    circle: 'h-10 w-10 rounded',
  };

  return (
    <div
      className={clsx(
        'bg-charcoal-200 animate-pulse-soft',
        variants[variant],
        className
      )}
    />
  );
};
