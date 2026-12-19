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
import { Badge, Button, Card } from '../components/ui';
import { ESCAPE_OPTIONS_REFERENCE } from '../data/railwayReference';
import { useTranslation } from '../hooks/useTranslation';
import { fogApiClient } from '../services/fogApiClient';
import { useFogModeStore } from '../store/useFogModeStore';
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
      <div className="space-y-6 fm-animate-page">
        <h1 className="text-2xl font-bold text-[var(--fm-text)]">
          {t.features.escapePlan.title}
        </h1>
        <EmptyConnectionState />
      </div>
    );
  }

  const filtered = ESCAPE_OPTIONS_REFERENCE.filter((opt) =>
    filterBadge === 'ALL' ? true : opt.badges.includes(filterBadge)
  );

  return (
    <div className="space-y-6 fm-animate-page">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--fm-text-secondary)]">
            {journey.connectingStation} → {journey.trainB.toStation}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)] mt-0.5">
            {t.features.escapePlan.title}
          </h1>
          <p className="text-sm text-[var(--fm-text-secondary)] mt-1">
            {t.features.escapePlan.desc}
          </p>
        </div>

        <Button
          onClick={() => navigate('/refund')}
          leftIcon={<Receipt className="w-4 h-4" />}
        >
          {t.features.refundAssistant.title}
        </Button>
      </div>

      {/* Backend Road Route Options if available */}
      {Array.isArray(apiEscape?.options) && apiEscape.options.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-base font-bold text-[var(--fm-text)]">
              Backend Escape Plan ({apiEscape.distance_km} km · {apiEscape.route_source})
            </h2>
            {apiEscape.is_night_mode && (
              <Badge tone="risky">Night Mode Tariff Active</Badge>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {apiEscape.options.map((opt: any) => (
              <Card key={opt.mode} padding="md" className="space-y-3 border-t-2 border-t-[#1B5698]">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="blue">{opt.mode}</Badge>
                  <span className="text-[11px] font-bold text-[#176B52]">{opt.tag}</span>
                </div>
                <h3 className="text-sm font-bold text-[var(--fm-text)]">{opt.label}</h3>
                <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] text-xs font-mono-tabular">
                  <div>
                    <span className="text-[var(--fm-text-secondary)] font-sans block">Est. Fare</span>
                    <strong>₹{opt.estimated_fare_inr}</strong>
                  </div>
                  <div>
                    <span className="text-[var(--fm-text-secondary)] font-sans block">Duration</span>
                    <strong>~{opt.estimated_time_min}m</strong>
                  </div>
                </div>
                {Array.isArray(opt.steps) && (
                  <ul className="text-xs text-[var(--fm-text-secondary)] space-y-1 list-disc list-inside">
                    {opt.steps.map((s: string) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                )}
              </Card>
            ))}
          </div>
        </section>
      )}

      <div className="p-3.5 rounded-xl bg-[#D98218]/8 border border-[#D98218]/25 flex items-start gap-2.5 text-xs text-[var(--fm-text-secondary)]">
        <AlertTriangle className="w-4 h-4 text-[#D98218] shrink-0 mt-0.5" />
        <span>
          Fares and durations are reference estimates for Indian railway junctions. Confirm real-time
          operator availability and official prepaid tariffs at the station.
        </span>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-1 p-1 bg-[var(--fm-surface)] border border-[var(--fm-border)] rounded-xl w-fit">
        {(['ALL', 'FASTEST', 'CHEAPEST', 'SAFEST'] as const).map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => setFilterBadge(b)}
            className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              filterBadge === b
                ? 'bg-[#176B52] text-white'
                : 'text-[var(--fm-text-secondary)] hover:text-[var(--fm-text)]'
            }`}
          >
            {b === 'ALL' ? t.common.all : b}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((opt) => {
          const Icon = CATEGORY_ICON[opt.category] ?? Compass;
          const catColor =
            opt.category === 'NEXT_TRAIN' || opt.category === 'METRO'
              ? 'text-[#176B52]'
              : opt.category === 'CAB' || opt.category === 'AUTO'
                ? 'text-[#B45309]'
                : 'text-[#1B5698]';
          return (
            <Card key={opt.id} padding="md" className="flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${catColor}`}>
                    <Icon className="w-4 h-4" />
                    <span>{opt.category.replace('_', ' ')}</span>
                  </span>
                  {opt.badges.length > 0 && (
                    <Badge tone={opt.badges.includes('FASTEST') ? 'risky' : 'safe'}>
                      {opt.badges.join(' · ')}
                    </Badge>
                  )}
                </div>
                <h2 className="text-sm font-bold text-[var(--fm-text)]">{opt.label}</h2>
                <p className="text-xs text-[var(--fm-text-secondary)]">{opt.providerHint}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] text-xs">
                <div>
                  <span className="text-[var(--fm-text-secondary)] block">Est. Fare</span>
                  <strong className="font-mono-tabular text-[var(--fm-text)]">
                    {opt.estimatedFareRange}
                  </strong>
                </div>
                <div>
                  <span className="text-[var(--fm-text-secondary)] block">Duration · Dist</span>
                  <strong className="font-mono-tabular text-[var(--fm-text)]">
                    {opt.durationMinutes}m · {opt.distanceKm} km
                  </strong>
                </div>
              </div>

              <p className="text-xs text-[var(--fm-text-secondary)] leading-relaxed">
                {opt.recommendedAction}
              </p>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
