import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  FileSearch,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { Badge, Button, Card } from '../ui';
import { MOCK_TRAIN_SCHEDULES } from '../../data/railwayReference';
import { fogApiClient } from '../../services/fogApiClient';
import { TicketRelationship } from '../../types/fogMode';

export interface PnrAutofillPayload {
  pnrA?: string;
  pnrB?: string;
  journeyDate?: string;
  ticketRelationship?: TicketRelationship;
  trainA?: {
    trainNumber: string;
    trainName: string;
    fromStation: string;
    toStation: string;
    scheduledArrival: string;
    platform: string;
  };
  trainB?: {
    trainNumber: string;
    trainName: string;
    fromStation: string;
    toStation: string;
    scheduledDeparture: string;
    platform: string;
  };
}

export interface PnrAutofillPanelProps {
  onApplyAutofill: (payload: PnrAutofillPayload, hasCompleteBothLegs: boolean) => void;
  onSwitchToManual: () => void;
  onJumpToReview?: () => void;
}

function findHaltMatch(halts: any[], codeOrName: string) {
  const clean = codeOrName.trim().toUpperCase();
  if (!clean || !Array.isArray(halts)) return null;
  return (
    halts.find(
      (h) =>
        String(h?.code || '').toUpperCase() === clean ||
        String(h?.name || '').toUpperCase().includes(clean)
    ) ?? null
  );
}

/**
 * Optional automatic PNR lookup card.
 * Automatically fetches & fills train details once a valid 10-digit PNR is entered,
 * while never blocking manual form entry if PNR is skipped or unavailable.
 */
export const PnrAutofillPanel: React.FC<PnrAutofillPanelProps> = ({
  onApplyAutofill,
  onSwitchToManual,
  onJumpToReview,
}) => {
  const [pnrA, setPnrA] = useState('');
  const [pnrB, setPnrB] = useState('');
  const [pnrMode, setPnrMode] = useState<'SINGLE_PNR' | 'TWO_PNRS'>('TWO_PNRS');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [summary, setSummary] = useState<{
    source: string;
    ticketType: string;
    filledText: string;
    hasBoth: boolean;
    incompleteNote?: string;
  } | null>(null);

  const lastFetchedKeyRef = useRef('');

  const validA = /^\d{10}$/.test(pnrA.trim());
  const validB = pnrMode === 'SINGLE_PNR' ? true : pnrB.trim() === '' || /^\d{10}$/.test(pnrB.trim());

  const resolveLegDetails = useCallback(async (leg: any, role: 'A' | 'B') => {
    const trainNumber = String(leg?.trainNumber || '').trim();
    const fromCode = String(leg?.from || '').trim();
    const toCode = String(leg?.to || '').trim();

    let trainName = '';
    let fromStation = fromCode;
    let toStation = toCode;
    let timeVal = role === 'A' ? '15:50' : '16:55';
    let platform = role === 'A' ? 'Platform 1' : 'Platform 3';
    let timeResolved = false;

    if (trainNumber) {
      try {
        const info = await fogApiClient.getTrainInfo(trainNumber);
        if (info?.name) trainName = String(info.name);
        const halts = Array.isArray(info?.halts) ? info.halts : [];
        const fromHalt = findHaltMatch(halts, fromCode);
        const toHalt = findHaltMatch(halts, toCode);

        if (fromHalt) {
          fromStation =
            fromHalt.name && fromHalt.code ? `${fromHalt.name} (${fromHalt.code})` : fromCode;
        } else if (info?.fromName && info?.fromCode) {
          fromStation = `${info.fromName} (${info.fromCode})`;
        }

        if (toHalt) {
          toStation = toHalt.name && toHalt.code ? `${toHalt.name} (${toHalt.code})` : toCode;
        } else if (info?.toName && info?.toCode) {
          toStation = `${info.toName} (${info.toCode})`;
        }

        if (role === 'A') {
          const arr = toHalt?.arrival || info?.arrivalTime;
          if (arr && /^\d{2}:\d{2}$/.test(String(arr))) {
            timeVal = String(arr);
            timeResolved = true;
          }
          const plat = toHalt?.platform || info?.arrivalPlatform;
          if (plat) platform = `Platform ${plat}`;
        } else {
          const dep = fromHalt?.departure || info?.departureTime;
          if (dep && /^\d{2}:\d{2}$/.test(String(dep))) {
            timeVal = String(dep);
            timeResolved = true;
          }
          const plat = fromHalt?.platform || info?.departurePlatform;
          if (plat) platform = `Platform ${plat}`;
        }
      } catch {
        const mockMatch = MOCK_TRAIN_SCHEDULES.find((m) => m.trainNumber === trainNumber);
        if (mockMatch) {
          trainName = mockMatch.trainName;
          fromStation = role === 'A' ? mockMatch.fromStation : mockMatch.connectingStation;
          toStation = role === 'A' ? mockMatch.connectingStation : mockMatch.toStation;
          timeVal = mockMatch.scheduledTime;
          platform = mockMatch.platform;
          timeResolved = true;
        }
      }
    }

    return {
      trainNumber,
      trainName: trainName || (trainNumber ? `Express ${trainNumber}` : ''),
      fromStation,
      toStation,
      timeVal,
      platform,
      timeResolved,
    };
  }, []);

  const handleFetchPnr = useCallback(async () => {
    setErrorMsg('');
    setSummary(null);
    if (!validA || !validB) {
      setErrorMsg('Please enter a 10-digit numeric PNR (or skip PNR and enter manually below).');
      return;
    }

    const activePnrA = pnrA.trim();
    const activePnrB = pnrMode === 'TWO_PNRS' && pnrB.trim() ? pnrB.trim() : undefined;
    lastFetchedKeyRef.current = `${activePnrA}|${activePnrB || ''}`;

    setLoading(true);
    try {
      const pnrRes = await fogApiClient.lookupPnr(activePnrA, activePnrB);

      if (pnrRes?.found === false || (!pnrRes?.legA && !pnrRes?.legB)) {
        setErrorMsg(
          pnrRes?.message ||
            'Could not find live details for this PNR. You can skip PNR and type your train details manually below.'
        );
        return;
      }

      const legADetails = pnrRes?.legA ? await resolveLegDetails(pnrRes.legA, 'A') : null;
      const legBDetails = pnrRes?.legB ? await resolveLegDetails(pnrRes.legB, 'B') : null;

      const payload: PnrAutofillPayload = {
        pnrA: activePnrA,
        pnrB: activePnrB,
        journeyDate: pnrRes?.legA?.date || undefined,
        ticketRelationship: pnrRes?.ticket_type === 'LINKED' ? 'LINKED' : 'SEPARATE',
        trainA: legADetails
          ? {
              trainNumber: legADetails.trainNumber,
              trainName: legADetails.trainName,
              fromStation: legADetails.fromStation,
              toStation: legADetails.toStation,
              scheduledArrival: legADetails.timeVal,
              platform: legADetails.platform,
            }
          : undefined,
        trainB: legBDetails
          ? {
              trainNumber: legBDetails.trainNumber,
              trainName: legBDetails.trainName,
              fromStation: legBDetails.fromStation,
              toStation: legBDetails.toStation,
              scheduledDeparture: legBDetails.timeVal,
              platform: legBDetails.platform,
            }
          : undefined,
      };

      const hasBoth = Boolean(legADetails?.trainNumber && legBDetails?.trainNumber);
      onApplyAutofill(payload, hasBoth);

      const filledParts = [
        legADetails
          ? `Train 1: ${legADetails.trainNumber} (${legADetails.fromStation} → ${legADetails.toStation})`
          : null,
        legBDetails
          ? `Train 2: ${legBDetails.trainNumber} (${legBDetails.fromStation} → ${legBDetails.toStation})`
          : null,
      ]
        .filter(Boolean)
        .join(' · ');

      setSummary({
        source: pnrRes?.source === 'RAILRADAR_LIVE' ? 'Live PNR Feed' : 'Sample PNR Lookup',
        ticketType: payload.ticketRelationship === 'LINKED' ? 'Linked PNR' : 'Separate PNRs',
        filledText: filledParts || 'Train details filled automatically below.',
        hasBoth,
        incompleteNote: !hasBoth
          ? 'Only First Train PNR was entered. Add your Second Train manually below to finish.'
          : !legADetails?.timeResolved || !legBDetails?.timeResolved
            ? 'Some station timings could not be fetched automatically. Please check the times below.'
            : undefined,
      });
    } catch {
      setErrorMsg(
        'Could not fetch PNR details right now. You can skip PNR and enter your train details manually below.'
      );
    } finally {
      setLoading(false);
    }
  }, [pnrA, pnrB, pnrMode, validA, validB, resolveLegDetails, onApplyAutofill]);

  // Automatically fetch as soon as a complete 10-digit PNR is typed or pasted
  useEffect(() => {
    const cleanA = pnrA.trim();
    const cleanB = pnrMode === 'TWO_PNRS' ? pnrB.trim() : '';
    const readyA = /^\d{10}$/.test(cleanA);
    const readyB = cleanB === '' || /^\d{10}$/.test(cleanB);
    if (!readyA || !readyB) return;

    const key = `${cleanA}|${cleanB}`;
    if (key === lastFetchedKeyRef.current) return;

    const timer = window.setTimeout(() => {
      void handleFetchPnr();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [pnrA, pnrB, pnrMode, handleFetchPnr]);

  return (
    <Card padding="lg" className="space-y-6 border-t-3 border-t-[#176B52]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--fm-border)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge tone="safe">Optional · Auto-Fill</Badge>
            <span className="text-xs font-semibold text-[#176B52] inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              No Passenger Names Stored
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[var(--fm-text)]">
            Fetch Details Automatically from PNR
          </h2>
          <p className="text-xs sm:text-sm text-[var(--fm-text-secondary)]">
            Enter a 10-digit PNR and your train details fill automatically below. PNR is not required; you can enter everything manually below anytime.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={onSwitchToManual}
          leftIcon={<Edit3 className="w-3.5 h-3.5" />}
        >
          Fill Manually Below ↓
        </Button>
      </div>

      {/* Mode Switch + Sample Test PNRs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] w-fit">
          <button
            type="button"
            onClick={() => setPnrMode('TWO_PNRS')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              pnrMode === 'TWO_PNRS'
                ? 'bg-[#176B52] text-white'
                : 'text-[var(--fm-text-secondary)] hover:text-[var(--fm-text)]'
            }`}
          >
            2 Separate PNRs
          </button>
          <button
            type="button"
            onClick={() => setPnrMode('SINGLE_PNR')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              pnrMode === 'SINGLE_PNR'
                ? 'bg-[#1B5698] text-white'
                : 'text-[var(--fm-text-secondary)] hover:text-[var(--fm-text)]'
            }`}
          >
            1 PNR Only
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            lastFetchedKeyRef.current = '';
            setPnrMode('TWO_PNRS');
            setPnrA('2451890123');
            setPnrB('2451890456');
            setErrorMsg('');
          }}
          className="text-xs font-semibold text-[#1B5698] hover:underline cursor-pointer self-start sm:self-auto"
        >
          Try sample PNRs (2451890123 + 2451890456)
        </button>
      </div>

      {/* PNR Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C62828] mb-1.5">
            <span className="w-2 h-2 rounded-full bg-[#C62828]" aria-hidden="true" />
            First Train PNR (Optional · 10 digits)
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={10}
            value={pnrA}
            onChange={(e) => {
              setPnrA(e.target.value.replace(/\D/g, ''));
              setErrorMsg('');
            }}
            placeholder="Type 10 digits to auto-fill (optional)"
            className="w-full px-3.5 py-2.5 min-h-[46px] text-sm font-mono-tabular bg-[var(--fm-surface)] text-[var(--fm-text)] border border-[var(--fm-border)] rounded-xl focus:outline-none focus:border-[#176B52]"
          />
        </div>

        {pnrMode === 'TWO_PNRS' && (
          <div>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5698] mb-1.5">
              <span className="w-2 h-2 rounded-full bg-[#1B5698]" aria-hidden="true" />
              Second Train PNR (Optional · 10 digits)
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={10}
              value={pnrB}
              onChange={(e) => {
                setPnrB(e.target.value.replace(/\D/g, ''));
                setErrorMsg('');
              }}
              placeholder="Type 10 digits to auto-fill (optional)"
              className="w-full px-3.5 py-2.5 min-h-[46px] text-sm font-mono-tabular bg-[var(--fm-surface)] text-[var(--fm-text)] border border-[var(--fm-border)] rounded-xl focus:outline-none focus:border-[#1B5698]"
            />
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-[#C62828]/8 border border-[#C62828]/25 flex items-center justify-between gap-3 flex-wrap text-xs text-[#9E1C1C]">
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {errorMsg}
          </span>
          <Button size="sm" variant="outline" onClick={onSwitchToManual}>
            Enter Manually Below
          </Button>
        </div>
      )}

      {summary && (
        <div className="p-4 rounded-xl bg-[#16865D]/8 border border-[#16865D]/25 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#106646]">
              <CheckCircle2 className="w-4 h-4" />
              Filled Automatically ({summary.source} · {summary.ticketType})
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onSwitchToManual}
                className="font-bold text-[#176B52] hover:underline cursor-pointer inline-flex items-center gap-1"
              >
                <span>Edit Details Below</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              {summary.hasBoth && onJumpToReview && (
                <button
                  type="button"
                  onClick={onJumpToReview}
                  className="font-bold text-[#1B5698] hover:underline cursor-pointer inline-flex items-center gap-1"
                >
                  <span>Go to Activate</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          <p className="text-[var(--fm-text)] font-medium">{summary.filledText}</p>
          {summary.incompleteNote && (
            <p className="text-[#9E5B08] font-medium">{summary.incompleteNote}</p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--fm-border)]">
        <span className="text-xs text-[var(--fm-text-secondary)]">
          Fills automatically as soon as 10 digits are entered, or click Fetch anytime.
        </span>
        <Button
          onClick={() => void handleFetchPnr()}
          disabled={loading || !pnrA.trim()}
          leftIcon={
            loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSearch className="w-4 h-4" />
          }
        >
          {loading ? 'Fetching Details...' : 'Fetch & Fill Details'}
        </Button>
      </div>
    </Card>
  );
};
