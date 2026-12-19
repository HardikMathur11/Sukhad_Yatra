import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  mono?: boolean;
}

export const Input: React.FC<InputProps> = ({
  label,
  hint,
  error,
  leftIcon,
  rightSlot,
  mono = false,
  className = '',
  id,
  ...props
}) => {
  const inputId = id || (label ? `fm-input-${label.toLowerCase().replace(/\W+/g, '-')}` : undefined);

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold text-[var(--fm-text)]"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="absolute left-3.5 text-[var(--fm-text-secondary)] pointer-events-none">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          className={`w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[var(--fm-surface)] text-[var(--fm-text)] placeholder:text-[var(--fm-text-secondary)]/70 border rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-[#176B52]/15 ${
            leftIcon ? 'pl-10' : ''
          } ${rightSlot ? 'pr-24' : ''} ${mono ? 'font-mono-tabular' : ''} ${
            error
              ? 'border-[#14231D] bg-[#F7F8F4] focus:border-[#14231D]'
              : 'border-[var(--fm-border)] focus:border-[#176B52]'
          } ${className}`}
          {...props}
        />
        {rightSlot && <div className="absolute right-1.5">{rightSlot}</div>}
      </div>
      {hint && !error && (
        <p className="text-[11px] text-[var(--fm-text-secondary)]">{hint}</p>
      )}
      {error && <p className="text-[11px] font-semibold text-[#14231D]">{error}</p>}
    </div>
  );
};
