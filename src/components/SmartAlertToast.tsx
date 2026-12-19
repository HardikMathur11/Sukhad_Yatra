import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BellRing, Clock, Timer, X } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';
import { RiskStatus } from './RiskStatus';

export const SmartAlertToast: React.FC = () => {
  const navigate = useNavigate();
  const { alerts, markAlertRead } = useFogModeStore();
  const { t, lang } = useTranslation();

  const latestUnread = alerts.find((a) => !a.read) ?? null;
  if (!latestUnread) return null;

  const targetRoute =
    latestUnread.status === 'MISSED' || latestUnread.status === 'RISKY'
      ? '/plan-b'
      : '/alerts';

  const borderAccent =
    latestUnread.status === 'MISSED'
      ? 'border-[#C62828]/40 border-l-4 border-l-[#C62828]'
      : latestUnread.status === 'RISKY'
        ? 'border-[#D98218]/40 border-l-4 border-l-[#D98218]'
        : latestUnread.status === 'UNCERTAIN'
          ? 'border-[#1B5698]/35 border-l-4 border-l-[#1B5698]'
          : 'border-[#16865D]/35 border-l-4 border-l-[#16865D]';

  const labelColor =
    latestUnread.status === 'MISSED'
      ? 'text-[#C62828]'
      : latestUnread.status === 'RISKY'
        ? 'text-[#B45309]'
        : latestUnread.status === 'UNCERTAIN'
          ? 'text-[#1B5698]'
          : 'text-[#16865D]';

  return (
    <div
      role="region"
      aria-label="Latest Smart Alert"
      className={`mb-5 bg-[var(--fm-surface)] border rounded-xl p-4 space-y-2.5 fm-animate-page ${borderAccent}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${labelColor}`}>
            <BellRing className="w-4 h-4" />
            <span>Smart Alert</span>
          </span>
          <RiskStatus status={latestUnread.status} lang={lang} size="sm" />
          <span className="text-[11px] font-mono-tabular text-[var(--fm-text-secondary)]">
            {latestUnread.trainLabel}
          </span>
        </div>
        <button
          type="button"
          onClick={() => markAlertRead(latestUnread.id)}
          aria-label="Dismiss alert"
          className="p-1.5 rounded-lg text-[var(--fm-text-secondary)] hover:text-[var(--fm-text)] hover:bg-[var(--fm-surface-subtle)] cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-sm font-bold text-[var(--fm-text)]">{latestUnread.title}</p>
      <p className="text-xs text-[var(--fm-text-secondary)] leading-relaxed">{latestUnread.reason}</p>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[var(--fm-border)] text-xs">
        <div className="flex items-center gap-3 flex-wrap text-[var(--fm-text-secondary)] font-mono-tabular">
          <span className="inline-flex items-center gap-1">
            <Timer className="w-3.5 h-3.5 text-[#176B52]" />
            {t.alertsUi.decisionDeadline}:{' '}
            <strong className="text-[var(--fm-text)]">{latestUnread.decisionDeadline}</strong>
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-[#176B52]" />
            {t.alertsUi.latestUpdate}:{' '}
            <strong className="text-[var(--fm-text)]">{latestUnread.latestTrainUpdateTime}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              markAlertRead(latestUnread.id);
              navigate('/alerts');
            }}
            className="px-3 py-1.5 rounded-lg border border-[var(--fm-border)] hover:bg-[var(--fm-surface-subtle)] text-xs font-semibold text-[var(--fm-text)] cursor-pointer transition-colors"
          >
            {t.alertsUi.historyTitle}
          </button>
          <button
            type="button"
            onClick={() => {
              markAlertRead(latestUnread.id);
              navigate(targetRoute);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#176B52] hover:bg-[#104C3B] text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            <span>
              {latestUnread.status === 'MISSED' || latestUnread.status === 'RISKY'
                ? t.protection.viewPlanB
                : t.common.open}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
