import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Compass,
  Edit3,
  Loader2,
  MapPin,
  Train,
  Wallet,
  Zap,
} from 'lucide-react';
import { Badge, Button, Card } from '../ui';
import {
  FindLocationTripsResponse,
  fogApiClient,
  LocationTripOptionPayload,
} from '../../services/fogApiClient';

export interface LocationTripFinderPanelProps {
  defaultDate: string;
  onSelectOption: (option: LocationTripOptionPayload, travelDate: string) => void;
  onSwitchToManual: () => void;
}

/**
 * Location-based AI route finder powered by backend Amazon SageMaker AI.
 * Surfaces BOTH the Cheapest and Fastest connecting Indian Railways options side-by-side.
 */
export const LocationTripFinderPanel: React.FC<LocationTripFinderPanelProps> = ({
  defaultDate,
  onSelectOption,
  onSwitchToManual,
}) => {
  const [fromLocation, setFromLocation] = useState('');
  const [toLocation, setToLocation] = useState('');
  const [travelDate, setTravelDate] = useState(defaultDate);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<FindLocationTripsResponse | null>(null);

  const handleFindTrips = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromLocation.trim() || !toLocation.trim()) {
      setErrorMsg('Please enter both your starting city/station and destination.');
      return;
    }

    setErrorMsg('');
    setLoading(true);
    try {
      const res = await fogApiClient.findLocationTrips({
        fromLocation: fromLocation.trim(),
        toLocation: toLocation.trim(),
        date: travelDate,
      });
      setResult(res);
    } catch (err: any) {
      const msg = String(err?.message || '');
      setErrorMsg(
        msg.includes('503') || msg.includes('AI_NOT_CONFIGURED')
          ? 'Route search is temporarily unavailable. You can enter your trains manually below.'
          : 'Could not find routes right now. Please try again or enter your trains manually.'
      );
    } finally {
      setLoading(false);
    }
  };

  const renderOptionCard = (
    opt: LocationTripOptionPayload,
    type: 'CHEAP' | 'FAST'
  ) => {
    const isCheap = type === 'CHEAP';
    const Icon = isCheap ? Wallet : Zap;

    return (
      <Card
        padding="md"
        className={`flex flex-col justify-between space-y-4 border-t-4 ${
          isCheap ? 'border-t-[#16865D]' : 'border-t-[#1B5698]'
        }`}
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <Badge tone={isCheap ? 'safe' : 'blue'}>
              <span className="inline-flex items-center gap-1">
                <Icon className="w-3 h-3" />
                {isCheap ? 'Cheapest Option' : 'Fastest Option'}
              </span>
            </Badge>
            <span className="text-xs font-semibold text-[var(--fm-text-secondary)]">
              {opt.modeBadge}
            </span>
          </div>

          <div>
            <h3 className="text-base font-bold text-[var(--fm-text)]">{opt.title}</h3>
            <p className="text-xs text-[var(--fm-text-secondary)] mt-1 leading-relaxed">
              {opt.summary}
            </p>
          </div>

          {/* Cost & Duration Highlights */}
          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] text-xs">
            <div>
              <span className="text-[var(--fm-text-secondary)] block">Estimated Fare</span>
              <strong className={`font-mono-tabular ${isCheap ? 'text-[#16865D]' : 'text-[var(--fm-text)]'}`}>
                {opt.estimatedCostInr}
              </strong>
            </div>
            <div>
              <span className="text-[var(--fm-text-secondary)] block">Total Travel Time</span>
              <strong className={`font-mono-tabular ${!isCheap ? 'text-[#1B5698]' : 'text-[var(--fm-text)]'}`}>
                {opt.estimatedDuration}
              </strong>
            </div>
          </div>

          {/* Train 1 -> Interchange -> Train 2 */}
          <div className="space-y-2 text-xs">
            <div className="p-2.5 rounded-lg bg-[#C62828]/[0.04] border border-[#C62828]/20">
              <div className="flex items-center justify-between gap-2 font-semibold text-[#C62828]">
                <span className="inline-flex items-center gap-1">
                  <Train className="w-3.5 h-3.5" />
                  First Train · {opt.trainA.trainNumber || 'Train 1'}
                </span>
                <span className="font-mono-tabular">Arrives {opt.trainA.scheduledArrival}</span>
              </div>
              <p className="text-[var(--fm-text)] font-medium mt-0.5">{opt.trainA.trainName}</p>
              <p className="text-[var(--fm-text-secondary)]">
                {opt.trainA.fromStation} → {opt.connectingStation}
              </p>
            </div>

            <div className="p-2.5 rounded-lg bg-[#1B5698]/[0.04] border border-[#1B5698]/20">
              <div className="flex items-center justify-between gap-2 font-semibold text-[#1B5698]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Second Train · {opt.trainB.trainNumber || 'Train 2'}
                </span>
                <span className="font-mono-tabular">Departs {opt.trainB.scheduledDeparture}</span>
              </div>
              <p className="text-[var(--fm-text)] font-medium mt-0.5">{opt.trainB.trainName}</p>
              <p className="text-[var(--fm-text-secondary)]">
                {opt.connectingStation} → {opt.trainB.toStation}
              </p>
            </div>
          </div>
        </div>

        <Button
          onClick={() => onSelectOption(opt, travelDate)}
          rightIcon={<ArrowRight className="w-4 h-4" />}
          variant={isCheap ? 'primary' : 'secondary'}
          className="w-full"
        >
          {isCheap ? 'Use Cheapest Route in Form' : 'Use Fastest Route in Form'}
        </Button>
      </Card>
    );
  };

  return (
    <Card padding="lg" className="space-y-6 border-t-3 border-t-[#1B5698]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--fm-border)]">
        <div className="space-y-1">
          <Badge tone="blue">Option 3 · Smart Route Search</Badge>
          <h2 className="text-lg sm:text-xl font-bold text-[var(--fm-text)]">
            Find Cheapest &amp; Fastest Trains for Your Route
          </h2>
          <p className="text-xs sm:text-sm text-[var(--fm-text-secondary)]">
            Not sure which trains to take? Enter your starting city and destination to see both a budget-friendly and fastest route option.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={onSwitchToManual}
          leftIcon={<Edit3 className="w-3.5 h-3.5" />}
        >
          Enter Manually
        </Button>
      </div>

      <form onSubmit={handleFindTrips} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-4">
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C62828] mb-1.5">
            <MapPin className="w-3.5 h-3.5" />
            From City / Station *
          </label>
          <input
            type="text"
            list="indian-stations-datalist"
            value={fromLocation}
            onChange={(e) => setFromLocation(e.target.value)}
            placeholder="e.g. Agra Cantt or Bhopal"
            className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[var(--fm-surface)] text-[var(--fm-text)] border border-[var(--fm-border)] rounded-xl focus:outline-none focus:border-[#1B5698]"
          />
        </div>

        <div className="md:col-span-4">
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5698] mb-1.5">
            <MapPin className="w-3.5 h-3.5" />
            To City / Station *
          </label>
          <input
            type="text"
            list="indian-stations-datalist"
            value={toLocation}
            onChange={(e) => setToLocation(e.target.value)}
            placeholder="e.g. Chandigarh or Varanasi"
            className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[var(--fm-surface)] text-[var(--fm-text)] border border-[var(--fm-border)] rounded-xl focus:outline-none focus:border-[#1B5698]"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1.5">
            Travel Date
          </label>
          <input
            type="date"
            value={travelDate}
            onChange={(e) => setTravelDate(e.target.value)}
            className="w-full px-3 py-2.5 min-h-[44px] text-xs font-mono-tabular bg-[var(--fm-surface)] text-[var(--fm-text)] border border-[var(--fm-border)] rounded-xl focus:outline-none focus:border-[#1B5698]"
          />
        </div>

        <div className="md:col-span-2">
          <Button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px]"
            leftIcon={
              loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Compass className="w-4 h-4" />
            }
          >
            {loading ? 'Finding...' : 'Find Routes'}
          </Button>
        </div>
      </form>

      {/* Popular Sample Route Chips */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[var(--fm-text-secondary)] font-medium">Try example:</span>
        {[
          { from: 'Agra Cantt (AGC)', to: 'Chandigarh (CDG)' },
          { from: 'Bhopal Jn (BPL)', to: 'Varanasi Jn (BSB)' },
          { from: 'Jaipur Jn (JP)', to: 'Amritsar (ASR)' },
        ].map((sample) => (
          <button
            key={`${sample.from}-${sample.to}`}
            type="button"
            onClick={() => {
              setFromLocation(sample.from);
              setToLocation(sample.to);
              setErrorMsg('');
            }}
            className="px-2.5 py-1 rounded-lg bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] hover:border-[#1B5698]/50 text-[var(--fm-text)] font-medium cursor-pointer transition-colors"
          >
            {sample.from} → {sample.to}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-[#C62828]/8 border border-[#C62828]/25 flex items-center justify-between gap-3 flex-wrap text-xs text-[#9E1C1C]">
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {errorMsg}
          </span>
          <Button size="sm" variant="outline" onClick={onSwitchToManual}>
            Enter Manually
          </Button>
        </div>
      )}

      {result && (
        <div className="space-y-4 pt-2 border-t border-[var(--fm-border)]">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {renderOptionCard(result.cheapestOption, 'CHEAP')}
            {renderOptionCard(result.fastestOption, 'FAST')}
          </div>
          <p className="text-[11px] text-[var(--fm-text-secondary)] leading-relaxed">
            {result.dataNotice}
          </p>
        </div>
      )}
    </Card>
  );
};
