import React from 'react';
import { AlertTriangle, CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { ConnectionStatus, Language } from '../types/fogMode';
import { getStatusMeta } from '../utils/connectionEngine';

interface StatusBadgeProps {
  status: ConnectionStatus;
  lang?: Language;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  lang = 'en',
  size = 'md',
}) => {
  const meta = getStatusMeta(status, lang);

  const Icon =
    status === 'SAFE'
      ? CheckCircle2
      : status === 'RISKY'
        ? AlertTriangle
        : status === 'MISSED'
          ? XCircle
          : HelpCircle;

  const padding = size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold rounded-md border whitespace-nowrap shrink-0 ${padding} ${meta.bgSoft} ${meta.borderSoft} ${meta.textColor}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
};
