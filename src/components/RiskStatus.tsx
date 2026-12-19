import React from 'react';
import { AlertTriangle, CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { ConnectionStatus, Language } from '../types/fogMode';

export interface RiskStatusProps {
  status: ConnectionStatus;
  lang?: Language;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'pill' | 'card';
  subtitle?: string;
  className?: string;
}

const RISK_COPY_HEADLINE: Record<ConnectionStatus, string> = {
  SAFE: 'Your connection looks safe.',
  RISKY: 'Your connection needs attention.',
  MISSED: 'You may miss your connecting train.',
  UNCERTAIN: "We couldn't verify the latest train information.",
};

const RISK_STYLE_MAP: Record<
  ConnectionStatus,
  {
    pillClass: string;
    cardClass: string;
    iconBoxClass: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  SAFE: {
    pillClass: 'bg-[#16865D]/10 border-[#16865D]/30 text-[#106646]',
    cardClass: 'bg-[#16865D]/[0.06] border-[#16865D]/28 border-l-4 border-l-[#16865D]',
    iconBoxClass: 'bg-[#16865D] text-white',
    Icon: CheckCircle2,
  },
  RISKY: {
    pillClass: 'bg-[#D98218]/12 border-[#D98218]/38 text-[#9E5B08]',
    cardClass: 'bg-[#D98218]/[0.07] border-[#D98218]/35 border-l-4 border-l-[#D98218]',
    iconBoxClass: 'bg-[#D98218] text-white',
    Icon: AlertTriangle,
  },
  MISSED: {
    pillClass: 'bg-[#C62828]/10 border-[#C62828]/30 text-[#9E1C1C]',
    cardClass: 'bg-[#C62828]/[0.06] border-[#C62828]/28 border-l-4 border-l-[#C62828]',
    iconBoxClass: 'bg-[#C62828] text-white',
    Icon: XCircle,
  },
  UNCERTAIN: {
    pillClass: 'bg-[#1B5698]/10 border-[#1B5698]/28 text-[#1B5698]',
    cardClass: 'bg-[#1B5698]/[0.05] border-dashed border-[#1B5698]/35 border-l-4 border-l-[#1B5698]',
    iconBoxClass: 'bg-[#1B5698] text-white',
    Icon: HelpCircle,
  },
};

export const RiskStatus: React.FC<RiskStatusProps> = ({
  status,
  lang,
  size = 'md',
  variant = 'pill',
  subtitle,
  className = '',
}) => {
  const { t } = useTranslation(lang);
  const style = RISK_STYLE_MAP[status];
  const Icon = style.Icon;
  const label = t.status[status];
  const summary =
    subtitle ??
    (lang && lang !== 'en' ? t.statusSummary[status] : RISK_COPY_HEADLINE[status]);

  if (variant === 'card') {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`rounded-xl border p-4 sm:p-5 flex items-start gap-3.5 transition-colors duration-200 ${style.cardClass} ${className}`}
      >
        <div
          className={`mt-0.5 shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${style.iconBoxClass}`}
        >
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold tracking-wider uppercase text-[var(--fm-text)]">
              {label}
            </span>
            {(!lang || lang === 'en') && (
              <span className="text-xs font-semibold text-[var(--fm-text-secondary)]">
                — {RISK_COPY_HEADLINE[status]}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm font-medium text-[var(--fm-text)] leading-relaxed">
            {summary}
          </p>
        </div>
      </div>
    );
  }

  const sizeClass =
    size === 'sm'
      ? 'px-2.5 py-1 text-[11px] gap-1.5'
      : size === 'lg'
        ? 'px-3.5 py-2 text-sm gap-2'
        : 'px-3 py-1.5 text-xs gap-1.5';

  return (
    <span
      role="status"
      aria-label={`Connection risk: ${label}`}
      className={`inline-flex items-center font-bold rounded-md border whitespace-nowrap shrink-0 transition-colors duration-200 ${sizeClass} ${style.pillClass} ${className}`}
    >
      <Icon className={size === 'lg' ? 'w-4 h-4 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
      <span>{label}</span>
    </span>
  );
};
