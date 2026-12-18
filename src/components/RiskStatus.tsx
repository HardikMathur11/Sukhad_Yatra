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

const RISK_STYLE_MAP: Record<
  ConnectionStatus,
  {
    colorHex: string;
    pillClass: string;
    cardClass: string;
    dotClass: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  SAFE: {
    colorHex: '#1D8A4E',
    pillClass: 'bg-[#1D8A4E]/10 border-[#1D8A4E]/35 text-[#166E3E]',
    cardClass: 'bg-[#1D8A4E]/8 border-[#1D8A4E]/30 text-[#166E3E]',
    dotClass: 'bg-[#1D8A4E]',
    Icon: CheckCircle2,
  },
  RISKY: {
    colorHex: '#D97706',
    pillClass: 'bg-[#FEF3C7] border-[#F59E0B]/50 text-[#B45309]',
    cardClass: 'bg-[#FFFBEB] border-[#F59E0B]/45 text-[#B45309]',
    dotClass: 'bg-[#D97706]',
    Icon: AlertTriangle,
  },
  MISSED: {
    colorHex: '#D93829',
    pillClass: 'bg-[#D93829]/10 border-[#D93829]/35 text-[#B8281B]',
    cardClass: 'bg-[#D93829]/8 border-[#D93829]/30 text-[#B8281B]',
    dotClass: 'bg-[#D93829]',
    Icon: XCircle,
  },
  UNCERTAIN: {
    colorHex: '#64748B',
    pillClass: 'bg-[#64748B]/12 border-[#64748B]/35 text-[#475569]',
    cardClass: 'bg-[#F1F5F9] border-[#CBD5E1] text-[#475569]',
    dotClass: 'bg-[#64748B]',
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
  const summary = subtitle ?? t.statusSummary[status];

  if (variant === 'card') {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`rounded-xl border p-4 flex items-start gap-3 ${style.cardClass} ${className}`}
      >
        <div className="mt-0.5 shrink-0">
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`w-2 h-2 rounded-full ${style.dotClass}`} />
            <span className="text-xs font-bold tracking-wide uppercase">{label}</span>
          </div>
          <p className="text-xs sm:text-sm font-medium text-[#1E2022] leading-snug">
            {summary}
          </p>
        </div>
      </div>
    );
  }

  const sizeClass =
    size === 'sm'
      ? 'px-2.5 py-1 text-xs gap-1.5'
      : size === 'lg'
        ? 'px-3.5 py-2 text-sm gap-2'
        : 'px-3 py-1.5 text-xs gap-1.5';

  return (
    <span
      role="status"
      aria-label={`Connection risk: ${label}`}
      className={`inline-flex items-center font-bold rounded-lg border whitespace-nowrap shrink-0 ${sizeClass} ${style.pillClass} ${className}`}
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${style.dotClass}`} />
      <Icon className={size === 'lg' ? 'w-4 h-4 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
      <span>{label}</span>
    </span>
  );
};
