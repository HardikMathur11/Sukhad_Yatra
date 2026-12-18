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

  return (
    <div
      role="region"
      aria-label="Latest Smart Alert"
      className="mb-5 bg-white border-2 border-[#EB5E4C] shadow-[0_4px_14px_rgba(235,94,76,0.14)] rounded-xl p-4 space-y-2.5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#EB5E4C]">
            <BellRing className="w-4 h-4" />
            <span>Smart Alert</span>
          </span>
          <RiskStatus status={latestUnread.status} lang={lang} size="sm" />
          <span className="text-[11px] font-mono-tabular text-[#757982]">
            {latestUnread.trainLabel}
          </span>
        </div>
        <button
          type="button"
          onClick={() => markAlertRead(latestUnread.id)}
          aria-label="Dismiss alert"
          className="p-1 rounded-md text-[#757982] hover:text-[#1E2022] hover:bg-[#F6F4F0] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-sm font-bold text-[#1E2022]">{latestUnread.title}</p>
      <p className="text-xs text-[#52565E] leading-relaxed">{latestUnread.reason}</p>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#E3E5EA] text-xs">
        <div className="flex items-center gap-3 flex-wrap text-[#52565E] font-mono-tabular">
          <span className="inline-flex items-center gap-1">
            <Timer className="w-3.5 h-3.5 text-[#EB5E4C]" />
            {t.alertsUi.decisionDeadline}: <strong className="text-[#1E2022]">{latestUnread.decisionDeadline}</strong>
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-[#1E73BE]" />
            {t.alertsUi.latestUpdate}: <strong className="text-[#1E2022]">{latestUnread.latestTrainUpdateTime}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              markAlertRead(latestUnread.id);
              navigate('/alerts');
            }}
            className="px-2.5 py-1.5 rounded-lg border border-[#E3E5EA] hover:bg-[#F6F4F0] text-xs font-semibold text-[#1E2022] cursor-pointer"
          >
            {t.alertsUi.historyTitle}
          </button>
          <button
            type="button"
            onClick={() => {
              markAlertRead(latestUnread.id);
              navigate(targetRoute);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold cursor-pointer"
          >
            <span>{latestUnread.status === 'MISSED' || latestUnread.status === 'RISKY' ? t.protection.viewPlanB : t.common.open}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
