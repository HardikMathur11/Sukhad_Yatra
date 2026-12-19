import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  interactive?: boolean;
  subtle?: boolean;
}

const PAD_MAP = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

export const Card: React.FC<CardProps> = ({
  padding = 'md',
  interactive = false,
  subtle = false,
  className = '',
  children,
  ...props
}) => {
  return (
    <div
      className={`rounded-xl border transition-all duration-150 ${
        subtle
          ? 'bg-[var(--fm-surface-subtle)] border-[var(--fm-border)]'
          : 'bg-[var(--fm-surface)] border-[var(--fm-border)] shadow-[0_1px_3px_rgba(32,41,35,0.04)]'
      } ${
        interactive
          ? 'hover:border-[#176B52]/40 hover:shadow-[0_6px_18px_rgba(32,41,35,0.06)]'
          : ''
      } ${PAD_MAP[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
