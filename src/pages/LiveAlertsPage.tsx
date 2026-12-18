import React, { useState } from 'react';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { EmptyConnectionState } from '../components/EmptyConnectionState';
import { StatusBadge } from '../components/StatusBadge';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';

export const LiveAlertsPage: React.FC = () => {
  const { journeys, alerts, markAlertRead, markAllAlertsRead, clearAlerts } = useFogModeStore();
  const { t, lang } = useTranslation();
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');

  if (journeys.length === 0 && alerts.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-[#1E2022]">{t.features.liveAlerts.title}</h1>
        <EmptyConnectionState />
      </div>
    );
  }

  const displayed = alerts.filter((a) => (filter === 'UNREAD' ? !a.read : true));

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1E2022]">{t.features.liveAlerts.title}</h1>
          <p className="text-sm text-[#757982] mt-1">{t.features.liveAlerts.desc}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={markAllAlertsRead}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#E3E5EA] bg-white hover:bg-[#F6F4F0] text-xs font-medium text-[#1E2022] cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5 text-[#1E73BE]" />
            <span>{t.common.markAllRead}</span>
          </button>
          <button
            type="button"
            onClick={clearAlerts}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#E3E5EA] bg-white hover:bg-[#D93829]/10 text-xs font-medium text-[#D93829] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t.common.clearAll}</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 bg-white border border-[#E3E5EA] rounded-lg w-fit">
        {(['ALL', 'UNREAD'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-semibold cursor-pointer ${
              filter === f ? 'bg-[#F06A54] text-white' : 'text-[#52565E]'
            }`}
          >
            {f === 'ALL'
              ? `${t.common.all} (${alerts.length})`
              : `${t.common.unread} (${alerts.filter((a) => !a.read).length})`}
          </button>
        ))}
      </div>

      {displayed.length === 0 ? (
        <div className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-10 text-center space-y-2">
          <Bell className="w-8 h-8 text-[#757982] mx-auto" />
          <p className="text-sm font-semibold text-[#1E2022]">No alerts to display</p>
          <p className="text-xs text-[#757982]">
            Alerts appear automatically when your connection status changes in Connection Protection.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayed.map((alert) => (
            <article
              key={alert.id}
              onClick={() => markAlertRead(alert.id)}
              className={`bg-white border shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 cursor-pointer transition-colors ${
                alert.read ? 'border-[#E3E5EA]' : 'border-[#EB5E4C]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <StatusBadge status={alert.status} lang={lang} size="sm" />
                  <span className="text-xs font-mono-tabular text-[#757982]">
                    {alert.trainLabel}
                  </span>
                </div>
                <span className="text-xs font-mono-tabular text-[#757982]">
                  {alert.timestamp} · {alert.read ? 'Read' : 'Unread'}
                </span>
              </div>

              <h2 className="text-sm font-bold text-[#1E2022] mt-2.5">{alert.title}</h2>
              <p className="text-xs text-[#52565E] mt-1 leading-relaxed">{alert.reason}</p>
              <p className="text-xs font-semibold text-[#1E73BE] mt-2 pt-2 border-t border-[#E3E5EA]">
                Next: {alert.nextAction}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
