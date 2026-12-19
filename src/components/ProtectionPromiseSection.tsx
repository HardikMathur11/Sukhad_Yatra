import React from 'react';
import { BellRing, Compass, Eye, TrendingUp } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { DataSourceType, ProtectionState } from '../types/fogMode';

interface ProtectionPromiseSectionProps {
  protectionState?: ProtectionState;
  dataSource?: DataSourceType;
}

const STEP_ICONS = [Eye, TrendingUp, BellRing, Compass];

const STEP_STYLES = [
  'bg-[#176B52]/10 border-[#176B52]/25 text-[#176B52]',
  'bg-[#1B5698]/10 border-[#1B5698]/25 text-[#1B5698]',
  'bg-[#D98218]/10 border-[#D98218]/25 text-[#B45309]',
  'bg-[#C62828]/10 border-[#C62828]/25 text-[#C62828]',
];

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

  return (
    <section className="rounded-xl border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--fm-border)]">
        <div>
          <h2 className="text-lg font-bold text-[var(--fm-text)]">{t.promise.heading}</h2>
          <p className="text-sm text-[var(--fm-text-secondary)] mt-0.5">{t.promise.sub}</p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {states.map((st) => {
            const isActive = st === protectionState;
            const activeCls =
              st === 'ACTION_REQUIRED'
                ? 'border-[#C62828] bg-[#C62828]/10 text-[#C62828] font-semibold'
                : st === 'RISK_DETECTED'
                  ? 'border-[#D98218] bg-[#D98218]/10 text-[#B45309] font-semibold'
                  : st === 'ALTERNATIVES_READY'
                    ? 'border-[#1B5698] bg-[#1B5698]/10 text-[#1B5698] font-semibold'
                    : 'border-[#176B52] bg-[#176B52]/10 text-[#104C3B] font-semibold';
            return (
              <span
                key={st}
                className={`text-[11px] font-medium px-2.5 py-1 rounded-md border whitespace-nowrap transition-colors ${
                  isActive
                    ? activeCls
                    : 'border-[var(--fm-border)] bg-[var(--fm-surface)] text-[var(--fm-text-secondary)]'
                }`}
              >
                {t.protectionState[st]}
              </span>
            );
          })}
        </div>
      </div>

      {/* Clean horizontal steps without nested card borders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {t.promise.steps.map((step, idx) => {
          const Icon = STEP_ICONS[idx] ?? Eye;
          const badgeStyle = STEP_STYLES[idx] ?? STEP_STYLES[0];
          return (
            <div key={step.title} className="space-y-2">
              <div className={`w-8 h-8 rounded-lg border flex items-center justify-center ${badgeStyle}`}>
                <Icon className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-[var(--fm-text)]">{step.title}</h3>
              <p className="text-xs text-[var(--fm-text-secondary)] leading-relaxed">
                {step.desc}
              </p>
            </div>
          );
        })}
      </div>

      <div className="pt-3 border-t border-[var(--fm-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--fm-text-secondary)]">
        <span>
          Clear updates: Scheduled train timings ({dataSource === 'SCHEDULED' ? 'on' : 'saved'}) ·
          Delays you enter · Sample demos (we never guess or invent live train timing).
        </span>
        <span className="text-[#176B52] font-semibold whitespace-nowrap">{t.corePromise}</span>
      </div>
    </section>
  );
};
