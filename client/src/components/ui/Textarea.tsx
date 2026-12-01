import React, { forwardRef } from 'react';
import { clsx } from 'clsx';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  showCount?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, helperText, showCount, maxLength, value, className, id, ...props }, ref) => {
    const textareaId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
    const currentLength = typeof value === 'string' ? value.length : 0;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={textareaId}
            className="block text-sm font-medium text-charcoal mb-1"
          >
            {label}
            {props.required && <span className="text-error ml-1">*</span>}
          </label>
        )}
        <textarea
          id={textareaId}
          ref={ref}
          value={value}
          maxLength={maxLength}
          className={clsx(
            'w-full rounded border bg-surface-raised px-3 py-2 text-sm text-charcoal placeholder-charcoal-400 transition-colors duration-200 resize-y',
            'focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary',
            error
              ? 'border-error focus:ring-error focus:border-error'
              : 'border-charcoal-200 hover:border-charcoal-300',
            props.disabled && 'bg-charcoal-50 cursor-not-allowed opacity-75',
            className
          )}
          {...props}
        />
        <div className="flex justify-between items-center mt-1">
          {error ? (
            <p className="text-xs text-error">{error}</p>
          ) : helperText ? (
            <p className="text-xs text-charcoal-400">{helperText}</p>
          ) : (
            <span />
          )}
          {showCount && maxLength && (
            <span className="text-xs text-charcoal-400">
              {currentLength} / {maxLength}
            </span>
          )}
        </div>
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
