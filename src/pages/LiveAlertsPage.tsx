import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CheckCheck,
  Clock,
  Radio,
  Timer,
  Trash2,
} from 'lucide-react';
import { RiskStatus } from '../components/RiskStatus';
import { MOCK_MONITORED_JOURNEY } from '../data/railwayReference';
import { useTranslation } from '../hooks/useTranslation';
import { buildSmartAlert } from '../services/alertService';
import { useFogModeStore } from '../store/useFogModeStore';
import { ConnectionJourney } from '../types/fogMode';
import { evaluateConnection } from '../utils/connectionEngine';

export const LiveAlertsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    journeys,
    activeJourneyId,
    alerts,
    markAlertRead,
    markAllAlertsRead,
    receiveAlert,
    clearAlerts,
  } = useFogModeStore();
  const { t, lang } = useTranslation();
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const [simNotice, setSimNotice] = useState('');

  const activeJourney =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? MOCK_MONITORED_JOURNEY;

  const displayed = alerts.filter((a) => (filter === 'UNREAD' ? !a.read : true));

  const triggerMockAlert = (delayA: number, staleMinutes = 2) => {
    const nowIso = new Date(Date.now() - staleMinutes * 60000).toISOString();
    const simulated: ConnectionJourney = {
      ...activeJourney,
      trainA: {
        ...activeJourney.trainA,
        expectedDelayMinutes: delayA,
        lastUpdated: nowIso,
        runningStatus: delayA > 0 ? 'DELAYED' : 'ON_TIME',
      },
      trainB: {
        ...activeJourney.trainB,
        lastUpdated: nowIso,
      },
      lastUpdatedMinutesAgo: staleMinutes,
      lastUpdatedAtIso: nowIso,
    };

    const evalRes = evaluateConnection(simulated);
    const latestExisting = alerts.find((a) => a.journeyId === simulated.id);
    if (latestExisting && latestExisting.status === evalRes.status) {
      setSimNotice(
        `Duplicate suppressed: Connection is already in ${evalRes.status} state.`
      );
      return;
    }

    const alert = buildSmartAlert(simulated, evalRes, {
      prevStatus: latestExisting?.status,
      lang,
      source: 'MOCK_LOCAL',
    });
    receiveAlert(alert);
    setSimNotice(`Triggered ${evalRes.status} Smart Alert.`);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E73BE]">
            <Radio className="w-3.5 h-3.5" />
            <span>{t.alertsUi.backendReadyBadge}</span>
          </span>
          <h1 className="text-2xl font-bold text-[#1E2022] mt-1">
            {t.features.liveAlerts.title}
          </h1>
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
            onClick={() => {
              clearAlerts();
              setSimNotice('');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#E3E5EA] bg-white hover:bg-[#D93829]/10 text-xs font-medium text-[#D93829] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t.common.clearAll}</span>
          </button>
        </div>
      </div>

      {/* Mock Notification Trigger Bar (validates deduplication & state transitions) */}
      <section className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#1E2022]">Mock Smart Alert Tester</h2>
            <p className="text-xs text-[#757982]">
              Simulates status transitions for <strong className="text-[#1E2022]">{activeJourney.trainA.trainNumberOrName}</strong>. Repeated identical states are suppressed automatically.
            </p>
          </div>
          {simNotice && (
            <span className="text-xs font-semibold text-[#EB5E4C]">{simNotice}</span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => triggerMockAlert(0, 2)}
            className="px-3 py-1.5 min-h-[36px] rounded-lg border border-[#1D8A4E]/35 bg-[#1D8A4E]/10 text-xs font-semibold text-[#166E3E] cursor-pointer"
          >
            Trigger SAFE (0m late)
          </button>
          <button
            type="button"
            onClick={() => triggerMockAlert(15, 2)}
            className="px-3 py-1.5 min-h-[36px] rounded-lg border border-[#F59E0B]/50 bg-[#FEF3C7] text-xs font-semibold text-[#B45309] cursor-pointer"
          >
            Trigger RISKY (+15m)
          </button>
          <button
            type="button"
            onClick={() => triggerMockAlert(45, 2)}
            className="px-3 py-1.5 min-h-[36px] rounded-lg border border-[#D93829]/35 bg-[#D93829]/10 text-xs font-semibold text-[#B8281B] cursor-pointer"
          >
            Trigger MISSED (+45m)
          </button>
          <button
            type="button"
            onClick={() => triggerMockAlert(15, 22)}
            className="px-3 py-1.5 min-h-[36px] rounded-lg border border-[#64748B]/35 bg-[#F1F5F9] text-xs font-semibold text-[#475569] cursor-pointer"
          >
            Trigger UNCERTAIN (22m stale)
          </button>
        </div>
      </section>

      {/* Alert History Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-lg font-bold text-[#1E2022]">{t.alertsUi.historyTitle}</h2>
          <div className="flex items-center gap-1 p-1 bg-white border border-[#E3E5EA] rounded-lg">
            {(['ALL', 'UNREAD'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 min-h-[34px] rounded-md text-xs font-semibold cursor-pointer ${
                  filter === f ? 'bg-[#F06A54] text-white' : 'text-[#52565E]'
                }`}
              >
                {f === 'ALL'
                  ? `${t.common.all} (${alerts.length})`
                  : `${t.common.unread} (${alerts.filter((a) => !a.read).length})`}
              </button>
            ))}
          </div>
        </div>

        {displayed.length === 0 ? (
          <div className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-10 text-center space-y-2">
            <Bell className="w-8 h-8 text-[#757982] mx-auto" />
            <p className="text-sm font-semibold text-[#1E2022]">{t.alertsUi.noAlertsTitle}</p>
            <p className="text-xs text-[#757982]">{t.alertsUi.noAlertsDesc}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayed.map((alert) => (
              <article
                key={alert.id}
                onClick={() => markAlertRead(alert.id)}
                className={`bg-white border shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 cursor-pointer transition-colors space-y-3 ${
                  alert.read ? 'border-[#E3E5EA]' : 'border-[#EB5E4C]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <RiskStatus status={alert.status} lang={lang} size="sm" />
                    {alert.previousStatus && (
                      <span className="text-[11px] font-medium text-[#757982]">
                        from {alert.previousStatus}
                      </span>
                    )}
                    <span className="text-xs font-mono-tabular text-[#52565E]">
                      {alert.trainLabel}
                    </span>
                  </div>
                  <span className="text-xs font-mono-tabular text-[#757982]">
                    {alert.timestamp} · {alert.read ? 'Read' : 'Unread'}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[#1E2022]">{alert.title}</h3>
                  <p className="text-xs text-[#52565E] mt-1 leading-relaxed">{alert.reason}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-lg bg-[#F6F4F0] border border-[#E5E2DC] text-xs font-mono-tabular">
                  <span className="inline-flex items-center gap-1.5 text-[#1E2022]">
                    <Timer className="w-3.5 h-3.5 text-[#EB5E4C] shrink-0" />
                    <span>
                      {t.alertsUi.decisionDeadline}:{' '}
                      <strong>{alert.decisionDeadline ?? '--:--'}</strong>
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#1E2022]">
                    <Clock className="w-3.5 h-3.5 text-[#1E73BE] shrink-0" />
                    <span>
                      {t.alertsUi.latestUpdate}:{' '}
                      <strong>{alert.latestTrainUpdateTime ?? alert.timestamp}</strong>
                    </span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E3E5EA] flex-wrap">
                  <p className="text-xs font-semibold text-[#1E73BE]">
                    {t.alertsUi.nextAction}: {alert.nextAction}
                  </p>
                  {(alert.status === 'MISSED' || alert.status === 'RISKY') && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        markAlertRead(alert.id);
                        navigate('/plan-b');
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#EB5E4C] hover:underline cursor-pointer"
                    >
                      <span>{t.protection.viewPlanB}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
