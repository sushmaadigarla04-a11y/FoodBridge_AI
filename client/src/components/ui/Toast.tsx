import { toast as hotToast, Toaster as HotToaster } from 'react-hot-toast';

export const Toast = {
  success: (message: string) =>
    hotToast.success(message, {
      duration: 4000,
      className: 'bg-surface-raised text-charcoal border border-green-200 shadow-card text-sm',
    }),
  error: (message: string) =>
    hotToast.error(message, {
      duration: 5000,
      className: 'bg-surface-raised text-charcoal border border-red-200 shadow-card text-sm',
    }),
  info: (message: string) =>
    hotToast(message, {
      duration: 4000,
      className: 'bg-surface-raised text-charcoal border border-charcoal-200 shadow-card text-sm',
    }),
};

export const Toaster = HotToaster;
