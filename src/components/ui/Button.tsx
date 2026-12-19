import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[#176B52] hover:bg-[#104C3B] active:scale-[0.99] text-white border border-transparent',
  secondary:
    'bg-[#176B52]/10 hover:bg-[#176B52]/16 active:scale-[0.99] text-[#104C3B] border border-[#176B52]/25',
  outline:
    'bg-[var(--fm-surface)] hover:bg-[var(--fm-surface-subtle)] active:scale-[0.99] text-[var(--fm-text)] border border-[var(--fm-border)]',
  ghost:
    'bg-transparent hover:bg-[var(--fm-surface-subtle)] text-[var(--fm-text-secondary)] hover:text-[var(--fm-text)] border border-transparent',
  danger:
    'bg-[#C62828]/10 hover:bg-[#C62828]/16 text-[#9E1C1C] border border-[#C62828]/28',
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'h-9 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-11 px-4 text-sm rounded-xl gap-2',
  lg: 'h-12 px-5 text-sm rounded-xl gap-2',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  leftIcon,
  rightIcon,
  children,
  className = '',
  type = 'button',
  ...props
}) => {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold whitespace-nowrap transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B52] disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : leftIcon}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
};
