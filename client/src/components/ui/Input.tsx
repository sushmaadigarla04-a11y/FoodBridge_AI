import React, { forwardRef } from 'react';
import { clsx } from 'clsx';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, leftIcon, rightIcon, className, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-charcoal mb-1"
          >
            {label}
            {props.required && <span className="text-error ml-1">*</span>}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-charcoal-400">
              {leftIcon}
            </div>
          )}
          <input
            type={props.type || 'text'}
            id={inputId}
            ref={ref}
            className={clsx(
              'w-full rounded border bg-surface-raised px-3 py-2 text-sm text-charcoal placeholder-charcoal-400 transition-colors duration-200',
              'focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary',
              error
                ? 'border-error focus:ring-error focus:border-error'
                : 'border-charcoal-200 hover:border-charcoal-300',
              leftIcon && 'pl-9',
              rightIcon && 'pr-9',
              props.disabled && 'bg-charcoal-50 cursor-not-allowed opacity-75',
              className
            )}
            {...props}
          />
          {rightIcon && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center text-charcoal-400">
              {rightIcon}
            </div>
          )}
        </div>
        {error && <p className="mt-1 text-xs text-error">{error}</p>}
        {!error && helperText && (
          <p className="mt-1 text-xs text-charcoal-400">{helperText}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
