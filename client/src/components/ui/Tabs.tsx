import React from 'react';
import { clsx } from 'clsx';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

export interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({
  tabs,
  activeTab,
  onChange,
  className,
}) => {
  return (
    <div className={clsx('border-b border-charcoal-200', className)}>
      <nav className="flex space-x-2" aria-label="Tabs">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={clsx(
                'flex items-center gap-2 py-2.5 px-3 text-sm font-medium border-b-2 transition-colors duration-150',
                isActive
                  ? 'border-primary text-primary'
                  : 'border-transparent text-charcoal-400 hover:text-charcoal hover:border-charcoal-300'
              )}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={clsx(
                    'px-1.5 py-0.5 text-xs rounded',
                    isActive
                      ? 'bg-primary-100 text-primary-800'
                      : 'bg-charcoal-100 text-charcoal-600'
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
