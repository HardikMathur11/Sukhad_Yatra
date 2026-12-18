import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bus,
  Car,
  Compass,
  Footprints,
  Receipt,
  Train,
  TrainFront,
} from 'lucide-react';
import { EmptyConnectionState } from '../components/EmptyConnectionState';
import { ESCAPE_OPTIONS_REFERENCE } from '../data/railwayReference';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';
import { fogApiClient } from '../services/fogApiClient';
import { EscapeCategory } from '../types/fogMode';

const CATEGORY_ICON: Record<EscapeCategory, React.ComponentType<{ className?: string }>> = {
  NEXT_TRAIN: Train,
  INTERCITY_BUS: Bus,
  STATE_BUS: Bus,
  CAB: Car,
  AUTO: Car,
  METRO: TrainFront,
  CITY_BUS: Bus,
  E_RICKSHAW: Car,
  WALK_WAIT: Footprints,
};

export const EscapePlanPage: React.FC = () => {
  const navigate = useNavigate();
  const { journeys, activeJourneyId } = useFogModeStore();
  const { t } = useTranslation();
  const [filterBadge, setFilterBadge] = useState<'ALL' | 'FASTEST' | 'CHEAPEST' | 'SAFEST'>('ALL');
  const [apiEscape, setApiEscape] = useState<any | null>(null);

  const journey =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null;

  useEffect(() => {
    if (!journey) return;
    let cancelled = false;
    fogApiClient
      .getEscapePlan(journey.id)
      .then((res) => {
        if (!cancelled && res) setApiEscape(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [journey?.id]);

  if (!journey) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-[#1E2022]">{t.features.escapePlan.title}</h1>
        <EmptyConnectionState />
      </div>
    );
  }

  const filtered = ESCAPE_OPTIONS_REFERENCE.filter((opt) =>
    filterBadge === 'ALL' ? true : opt.badges.includes(filterBadge)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#757982]">
            {journey.connectingStation} → {journey.trainB.toStation}
          </p>
          <h1 className="text-2xl font-bold text-[#1E2022] mt-0.5">
            {t.features.escapePlan.title}
          </h1>
          <p className="text-sm text-[#757982] mt-1">{t.features.escapePlan.desc}</p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/refund')}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold cursor-pointer"
        >
          <Receipt className="w-4 h-4" />
          <span>{t.features.refundAssistant.title}</span>
        </button>
      </div>

      <div className="p-3.5 rounded-lg bg-white border border-[#E3E5EA] flex items-start gap-2.5 text-xs text-[#52565E]">
        <AlertTriangle className="w-4 h-4 text-[#E07A22] shrink-0 mt-0.5" />
        <span>
          Fares and durations are reference estimates for Indian railway junctions. Confirm real-time
          operator availability and official prepaid tariffs at the station.
        </span>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-1 p-1 bg-white border border-[#E3E5EA] rounded-lg w-fit">
        {(['ALL', 'FASTEST', 'CHEAPEST', 'SAFEST'] as const).map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => setFilterBadge(b)}
            className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-semibold cursor-pointer ${
              filterBadge === b
                ? 'bg-[#F06A54] text-white'
                : 'text-[#52565E] hover:text-[#1E2022]'
            }`}
          >
            {b === 'ALL' ? t.common.all : b}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((opt) => {
          const Icon = CATEGORY_ICON[opt.category] ?? Compass;
          return (
            <article
              key={opt.id}
              className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EB5E4C]">
                    <Icon className="w-4 h-4" />
                    <span>{opt.category.replace('_', ' ')}</span>
                  </span>
                  {opt.badges.length > 0 && (
                    <span className="text-[11px] font-semibold text-[#E07A22]">
                      {opt.badges.join(' · ')}
                    </span>
                  )}
                </div>
                <h2 className="text-sm font-bold text-[#1E2022]">{opt.label}</h2>
                <p className="text-xs text-[#757982]">{opt.providerHint}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-[#F6F4F0] border border-[#E5E2DC] text-xs">
                <div>
                  <span className="text-[#757982] block">Est. Fare</span>
                  <strong className="font-mono-tabular text-[#1E2022]">
                    {opt.estimatedFareRange}
                  </strong>
                </div>
                <div>
                  <span className="text-[#757982] block">Duration · Dist</span>
                  <strong className="font-mono-tabular text-[#1E2022]">
                    {opt.durationMinutes}m · {opt.distanceKm} km
                  </strong>
                </div>
              </div>

              <p className="text-xs text-[#52565E] leading-relaxed">{opt.recommendedAction}</p>
            </article>
          );
        })}
      </div>
    </div>
  );
};
