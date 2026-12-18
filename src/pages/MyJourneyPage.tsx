import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BellOff, Copy, Edit3, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { EmptyConnectionState } from '../components/EmptyConnectionState';
import { StatusBadge } from '../components/StatusBadge';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';
import { evaluateConnection } from '../utils/connectionEngine';

export const MyJourneyPage: React.FC = () => {
  const navigate = useNavigate();
  const { journeys, activeJourneyId, setActiveJourney, addJourney, updateJourney, deleteJourney } =
    useFogModeStore();
  const { t, lang } = useTranslation();

  if (journeys.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-[#1E2022]">{t.features.myJourney.title}</h1>
        <EmptyConnectionState />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1E2022]">{t.features.myJourney.title}</h1>
          <p className="text-sm text-[#757982] mt-1">{t.features.myJourney.desc}</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/add-connection')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.features.addConnection.title}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {journeys.map((j) => {
          const ev = evaluateConnection(j);
          const isActive = j.id === activeJourneyId;
          return (
            <article
              key={j.id}
              className={`bg-white rounded-xl p-5 border shadow-[0_1px_4px_rgba(0,0,0,0.05)] transition-colors space-y-4 ${
                isActive ? 'border-[#EB5E4C]' : 'border-[#E3E5EA]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#757982]">
                    <span className="font-mono-tabular">{j.journeyDate}</span>
                    <span aria-hidden="true">·</span>
                    <span>{j.connectingStation}</span>
                    {isActive && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#EB5E4C] font-semibold">Active</span>
                      </>
                    )}
                  </div>
                  <h2 className="text-base font-bold text-[#1E2022] mt-1">{j.label}</h2>
                </div>
                <StatusBadge status={ev.status} lang={lang} size="sm" />
              </div>

              <div className="grid grid-cols-2 gap-4 py-3 border-y border-[#E3E5EA] text-xs">
                <div>
                  <p className="text-[#757982]">{t.common.trainA}</p>
                  <p className="font-semibold text-[#1E2022] mt-0.5">{j.trainA.trainNumberOrName}</p>
                  <p className="font-mono-tabular text-[#52565E] mt-1">
                    {t.common.expected} {ev.predictedArrivalA} (+{j.trainA.expectedDelayMinutes ?? 0}m)
                  </p>
                </div>
                <div>
                  <p className="text-[#757982]">{t.common.trainB}</p>
                  <p className="font-semibold text-[#1E2022] mt-0.5">{j.trainB.trainNumberOrName}</p>
                  <p className="font-mono-tabular text-[#52565E] mt-1">
                    {t.common.expected} {ev.expectedDepartureB} · Slack {ev.availableSlackMinutes}m
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveJourney(j.id);
                      navigate('/protection');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{t.features.connectionProtection.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/edit-connection/${j.id}`)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#E3E5EA] hover:bg-[#F6F4F0] text-xs font-medium text-[#1E2022] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{t.common.edit}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      addJourney({
                        ...j,
                        id: `conn-${Date.now()}`,
                        label: `${j.label} (Copy)`,
                        shareToken: `fm-${Math.random().toString(36).slice(2, 10)}`,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[40px] rounded-lg border border-[#E3E5EA] hover:bg-[#F6F4F0] text-xs font-medium text-[#1E2022] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateJourney(j.id, { inAppAlerts: !j.inAppAlerts })}
                    className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[40px] rounded-lg border border-[#E3E5EA] hover:bg-[#F6F4F0] text-xs font-medium text-[#1E2022] cursor-pointer"
                  >
                    <BellOff className="w-3.5 h-3.5" />
                    <span>{j.inAppAlerts ? 'Mute' : 'Unmute'}</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => deleteJourney(j.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[40px] rounded-lg text-xs font-medium text-[#D93829] hover:bg-[#D93829]/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.common.delete}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
