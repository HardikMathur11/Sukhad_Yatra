import React from 'react';
import { BellRing, Compass, Eye, TrendingUp } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { DataSourceType, ProtectionState } from '../types/fogMode';

interface ProtectionPromiseSectionProps {
  protectionState?: ProtectionState;
  dataSource?: DataSourceType;
}

const STEP_ICONS = [Eye, TrendingUp, BellRing, Compass];

export const ProtectionPromiseSection: React.FC<ProtectionPromiseSectionProps> = ({
  protectionState = 'MONITORING_ACTIVE',
  dataSource = 'SCHEDULED',
}) => {
  const { t } = useTranslation();

  const states: ProtectionState[] = [
    'MONITORING_ACTIVE',
    'RISK_DETECTED',
    'ALTERNATIVES_READY',
    'ACTION_REQUIRED',
  ];

  const stateColors: Record<ProtectionState, string> = {
    MONITORING_ACTIVE: 'border-[#1D8A4E]/40 bg-[#1D8A4E]/10 text-[#166E3E]',
    RISK_DETECTED: 'border-[#E07A22]/40 bg-[#E07A22]/12 text-[#B45D12]',
    ALTERNATIVES_READY: 'border-[#F5C6BD] bg-[#FDF0ED] text-[#D94E38]',
    ACTION_REQUIRED: 'border-[#D93829]/40 bg-[#D93829]/10 text-[#B8281B]',
  };

  return (
    <section className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E3E5EA]">
        <div>
          <h2 className="text-lg font-bold text-[#1E2022]">{t.promise.heading}</h2>
          <p className="text-sm text-[#757982] mt-0.5">{t.promise.sub}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {states.map((st) => {
            const isActive = st === protectionState;
            return (
              <span
                key={st}
                className={`text-xs font-medium px-2.5 py-1 rounded-md border whitespace-nowrap ${
                  isActive
                    ? `${stateColors[st]} font-semibold`
                    : 'border-[#E3E5EA] bg-white text-[#757982]'
                }`}
              >
                {t.protectionState[st]}
              </span>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {t.promise.steps.map((step, idx) => {
          const Icon = STEP_ICONS[idx] ?? Eye;
          return (
            <div
              key={step.title}
              className="p-4 rounded-lg bg-[#F6F4F0] border border-[#E5E2DC] space-y-2"
            >
              <div className="w-8 h-8 rounded-lg bg-white border border-[#EAECEF] shadow-[0_1px_3px_rgba(0,0,0,0.05)] text-[#EB5E4C] flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-[#1E2022]">{step.title}</h3>
              <p className="text-xs text-[#757982] leading-relaxed">{step.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="pt-2 border-t border-[#E3E5EA] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#757982]">
        <span>
          Data transparency: Scheduled timetable ({dataSource === 'SCHEDULED' ? 'active' : 'base'}) ·
          User-entered delays · Simulated replay (never invented as live railway feed).
        </span>
        <span className="text-[#EB5E4C] font-semibold whitespace-nowrap">
          {t.corePromise}
        </span>
      </div>
    </section>
  );
};
