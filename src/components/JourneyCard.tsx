import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  Compass,
  Copy,
  Edit3,
  MoreHorizontal,
  ShieldCheck,
  Train,
  Trash2,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { Badge, Button, Card } from './ui';
import { useTranslation } from '../hooks/useTranslation';
import { ConnectionJourney } from '../types/fogMode';
import { evaluateConnection } from '../utils/connectionEngine';

export interface JourneyCardProps {
  journey: ConnectionJourney;
  bucket: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  isActive: boolean;
  onView: (id: string) => void;
  onPlanB: (id: string) => void;
  onEscapePlan: (id: string) => void;
  onEdit: (id: string) => void;
  onDuplicate: (journey: ConnectionJourney) => void;
  onToggleAlerts: (id: string, next: boolean) => void;
  onRequestDelete: (id: string) => void;
}

/**
 * Clean, spacious card representing a single saved connecting journey.
 * Context-specific recovery actions (Plan B & Escape Plan) live right here inside My Journeys.
 */
export const JourneyCard: React.FC<JourneyCardProps> = ({
  journey,
  bucket,
  isActive,
  onView,
  onPlanB,
  onEscapePlan,
  onEdit,
  onDuplicate,
  onToggleAlerts,
  onRequestDelete,
}) => {
  const { t, lang } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);

  const ev = evaluateConnection(journey);
  const delayA = journey.trainA.expectedDelayMinutes ?? 0;

  const topRailClass =
    ev.status === 'SAFE'
      ? 'border-t-4 border-t-[#16865D]'
      : ev.status === 'RISKY'
        ? 'border-t-4 border-t-[#D98218]'
        : ev.status === 'MISSED'
          ? 'border-t-4 border-t-[#C62828]'
          : 'border-t-4 border-t-[#1B5698]';

  const summaryTintClass =
    ev.status === 'SAFE'
      ? 'bg-[#16865D]/8 border-[#16865D]/20 text-[#106646]'
      : ev.status === 'RISKY'
        ? 'bg-[#D98218]/10 border-[#D98218]/25 text-[#9E5B08]'
        : ev.status === 'MISSED'
          ? 'bg-[#C62828]/8 border-[#C62828]/25 text-[#9E1C1C]'
          : 'bg-[#1B5698]/8 border-[#1B5698]/20 text-[#1B5698]';

  return (
    <Card
      padding="lg"
      className={`space-y-5 relative ${topRailClass} ${
        isActive ? 'ring-1 ring-[#176B52]/20' : ''
      }`}
    >
      {/* Header: Date, Interchange & Single State Pill */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-[var(--fm-text-secondary)] flex-wrap">
            <span className="font-mono-tabular font-semibold text-[var(--fm-text)]">
              {journey.journeyDate}
            </span>
            <span aria-hidden="true">·</span>
            <span>Change at {journey.connectingStation}</span>
            {bucket === 'CANCELLED' ? (
              <Badge tone="missed">Cancelled</Badge>
            ) : bucket === 'COMPLETED' ? (
              <Badge tone="neutral">Past Trip</Badge>
            ) : isActive ? (
              <Badge tone="primary">Selected</Badge>
            ) : null}
          </div>
          <h2 className="text-lg font-bold text-[var(--fm-text)] leading-snug break-words">
            {journey.label}
          </h2>
        </div>

        <StatusBadge status={ev.status} lang={lang} size="sm" />
      </div>

      {/* Separated First & Second Train Panels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="p-3.5 rounded-xl bg-[#C62828]/[0.04] border border-[#C62828]/20 space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C62828]">
            <span className="w-2 h-2 rounded-full bg-[#C62828]" aria-hidden="true" />
            First Train
          </span>
          <p className="text-xs sm:text-sm font-semibold text-[var(--fm-text)] leading-snug">
            {journey.trainA.trainNumberOrName}
          </p>
          <p className="text-xs font-mono-tabular text-[var(--fm-text-secondary)]">
            Arrives <strong className="text-[var(--fm-text)]">{ev.predictedArrivalA}</strong>{' '}
            <span className={delayA > 0 ? 'text-[#C62828] font-semibold' : 'text-[#16865D]'}>
              {delayA > 0 ? `(+${delayA}m late)` : '(On time)'}
            </span>
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-[#1B5698]/[0.04] border border-[#1B5698]/20 space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B5698]">
            <span className="w-2 h-2 rounded-full bg-[#1B5698]" aria-hidden="true" />
            Second Train
          </span>
          <p className="text-xs sm:text-sm font-semibold text-[var(--fm-text)] leading-snug">
            {journey.trainB.trainNumberOrName}
          </p>
          <p className="text-xs font-mono-tabular text-[var(--fm-text-secondary)]">
            Departs <strong className="text-[var(--fm-text)]">{ev.expectedDepartureB}</strong>
          </p>
        </div>
      </div>

      {/* Clear Buffer Takeaway Strip */}
      <div
        className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs flex-wrap ${summaryTintClass}`}
      >
        <span className="font-semibold">
          {ev.availableSlackMinutes}m extra time left{' '}
          <span className="font-normal opacity-85">
            (needs {ev.requiredTransferTotalMinutes}m to switch)
          </span>
        </span>
        <span className="text-[11px] font-mono-tabular opacity-85">
          Updated {ev.dataAgeLabel}
        </span>
      </div>

      {/* Clean Actions Footer: Primary Trip Check + Journey-Specific Plan B & Escape Plan */}
      <div className="flex items-center justify-between gap-2.5 pt-3 border-t border-[var(--fm-border)] flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            size="sm"
            onClick={() => onView(journey.id)}
            leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
          >
            View Trip
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPlanB(journey.id)}
            leftIcon={<Train className="w-3.5 h-3.5 text-[#1B5698]" />}
          >
            Plan B
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEscapePlan(journey.id)}
            leftIcon={<Compass className="w-3.5 h-3.5 text-[#D98218]" />}
          >
            Escape Plan
          </Button>
        </div>

        <div className="relative ml-auto">
          <button
            type="button"
            aria-label="More trip options"
            onClick={() => setMenuOpen((o) => !o)}
            className="w-9 h-9 rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] hover:bg-[var(--fm-surface-subtle)] text-[var(--fm-text-secondary)] hover:text-[var(--fm-text)] flex items-center justify-center cursor-pointer transition-colors"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 bottom-11 z-20 w-44 rounded-xl bg-[var(--fm-surface)] border border-[var(--fm-border)] shadow-lg py-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onEdit(journey.id);
                }}
                className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[var(--fm-text)] hover:bg-[var(--fm-surface-subtle)] cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#176B52]" />
                <span>{t.common.edit} trip</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onDuplicate(journey);
                }}
                className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[var(--fm-text)] hover:bg-[var(--fm-surface-subtle)] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-[#1B5698]" />
                <span>Duplicate trip</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onToggleAlerts(journey.id, !journey.inAppAlerts);
                }}
                className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[var(--fm-text)] hover:bg-[var(--fm-surface-subtle)] cursor-pointer"
              >
                {journey.inAppAlerts ? (
                  <>
                    <BellOff className="w-3.5 h-3.5 text-[var(--fm-text-secondary)]" />
                    <span>Mute alerts</span>
                  </>
                ) : (
                  <>
                    <Bell className="w-3.5 h-3.5 text-[#176B52]" />
                    <span>Turn on alerts</span>
                  </>
                )}
              </button>
              <div className="my-1 border-t border-[var(--fm-border)]" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onRequestDelete(journey.id);
                }}
                className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[#C62828] hover:bg-[#C62828]/8 cursor-pointer font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t.common.delete} trip</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};
