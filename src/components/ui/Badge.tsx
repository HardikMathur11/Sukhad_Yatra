import React from 'react';

export interface BadgeProps {
  tone?: 'primary' | 'blue' | 'amber' | 'indigo' | 'safe' | 'risky' | 'missed' | 'uncertain' | 'neutral';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

const TONE_MAP: Record<NonNullable<BadgeProps['tone']>, string> = {
  primary: 'bg-[#176B52]/10 border-[#176B52]/25 text-[#104C3B]',
  blue: 'bg-[#1B5698]/10 border-[#1B5698]/25 text-[#1B5698]',
  amber: 'bg-[#D98218]/12 border-[#D98218]/35 text-[#9E5B08]',
  indigo: 'bg-[#6D28D9]/10 border-[#6D28D9]/25 text-[#5B21B6]',
  safe: 'bg-[#16865D]/10 border-[#16865D]/30 text-[#106646]',
  risky: 'bg-[#D98218]/12 border-[#D98218]/38 text-[#9E5B08]',
  missed: 'bg-[#C62828]/10 border-[#C62828]/30 text-[#9E1C1C]',
  uncertain: 'bg-[#1B5698]/10 border-dashed border-[#1B5698]/35 text-[#1B5698]',
  neutral: 'bg-[var(--fm-surface-subtle)] border-[var(--fm-border)] text-[var(--fm-text-secondary)]',
};

export const Badge: React.FC<BadgeProps> = ({
  tone = 'neutral',
  size = 'sm',
  icon,
  children,
  className = '',
}) => {
  const sizeCls =
    size === 'sm' ? 'px-2.5 py-0.5 text-[11px] gap-1.5' : 'px-3 py-1 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-md border whitespace-nowrap shrink-0 ${sizeCls} ${TONE_MAP[tone]} ${className}`}
    >
      {icon}
      <span>{children}</span>
    </span>
  );
};
