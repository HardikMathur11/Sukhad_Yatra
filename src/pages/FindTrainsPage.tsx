import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, ArrowRight, Clock, Database, Search, Train } from 'lucide-react';
import { fogApiClient } from '../services/fogApiClient';

const POPULAR_ROUTES = [
  { from: 'NDLS', to: 'CDG', label: 'NDLS → CDG' },
  { from: 'JU', to: 'INDB', label: 'JU → INDB' },
  { from: 'AGC', to: 'NDLS', label: 'AGC → NDLS' },
  { from: 'BPL', to: 'NDLS', label: 'BPL → NDLS' },
];

const DAY_LABELS = [
  { key: 'mon', label: 'M' },
  { key: 'tue', label: 'T' },
  { key: 'wed', label: 'W' },
  { key: 'thu', label: 'T' },
  { key: 'fri', label: 'F' },
  { key: 'sat', label: 'S' },
  { key: 'sun', label: 'S' },
];

function formatDuration(min: number): string {
  if (!min || min <= 0) return '--';
  return `${Math.floor(min / 60)}h ${min % 60}m`;
}

export const FindTrainsPage: React.FC = () => {
  const navigate = useNavigate();
  const [from, setFrom] = useState('NDLS');
  const [to, setTo] = useState('CDG');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    from: string;
    to: string;
    source: string;
    count: number;
    trains: any[];
  } | null>(null);

  const runSearch = async (f = from, t = to) => {
    const fromClean = f.trim().toUpperCase();
    const toClean = t.trim().toUpperCase();
    if (!fromClean || !toClean) {
      setError('Enter both From and To station codes.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await fogApiClient.searchTrainsBetween(fromClean, toClean);
      setResult(data);
    } catch {
      setError('Could not fetch trains. Check backend API connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--fm-text)]">Find Trains</h1>
        <p className="text-sm text-[var(--fm-text-secondary)] mt-1">
          IRCTC-style live search powered by RailRadar with a 24-hour DynamoDB cache (0 repeat API calls).
        </p>
      </div>

      {/* Search Bar Card */}
      <div className="bg-[var(--fm-surface)] border border-[var(--fm-border)] rounded-2xl p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto] gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1">From Station</label>
            <input
              type="text"
              value={from}
              onChange={(e) => setFrom(e.target.value.toUpperCase())}
              placeholder="e.g. NDLS"
              className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-[var(--fm-border)] rounded-lg bg-[var(--fm-surface-subtle)] text-[var(--fm-text)] focus:outline-none focus:border-[#176B52]"
            />
          </div>

          <button
            type="button"
            aria-label="Swap stations"
            onClick={() => {
              const prevFrom = from;
              setFrom(to);
              setTo(prevFrom);
            }}
            className="h-10 w-10 rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface-subtle)] hover:border-[#176B52] flex items-center justify-center text-[var(--fm-text)] cursor-pointer mx-auto"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <div>
            <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1">To Station</label>
            <input
              type="text"
              value={to}
              onChange={(e) => setTo(e.target.value.toUpperCase())}
              placeholder="e.g. CDG"
              className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-[var(--fm-border)] rounded-lg bg-[var(--fm-surface-subtle)] text-[var(--fm-text)] focus:outline-none focus:border-[#176B52]"
            />
          </div>

          <button
            type="button"
            onClick={() => runSearch()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 h-10 rounded-lg bg-[#176B52] hover:bg-[#104C3B] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? 'Searching...' : 'Search Trains'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-semibold text-[var(--fm-text-secondary)]">Popular:</span>
          {POPULAR_ROUTES.map((r) => (
            <button
              key={r.label}
              type="button"
              onClick={() => {
                setFrom(r.from);
                setTo(r.to);
                void runSearch(r.from, r.to);
              }}
              className="px-2.5 py-1 rounded-full border border-[var(--fm-border)] bg-[var(--fm-surface-subtle)] hover:border-[#176B52] text-[11px] font-mono-tabular font-semibold text-[var(--fm-text)] cursor-pointer"
            >
              {r.label}
            </button>
          ))}
        </div>

        {error && <p className="text-xs font-medium text-[#C62828]">{error}</p>}
      </div>

      {/* Results Header */}
      {result && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[var(--fm-text)]">
              {result.count} trains found · {result.from} → {result.to}
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#176B52]/10 text-[#176B52] border border-[#176B52]/20">
              <Database className="w-3 h-3" />
              <span>
                {result.source === 'DYNAMODB_CACHE'
                  ? 'Served from 24h DynamoDB Cache (0 API calls)'
                  : result.source === 'RAILRADAR_LIVE'
                    ? 'Live RailRadar Timetable (Cached 24h)'
                    : 'No trains found'}
              </span>
            </span>
          </div>

          {result.trains.map((tr) => {
            const runSet = new Set((tr.runDays || []).map((d: string) => d.toLowerCase().slice(0, 3)));
            return (
              <article
                key={tr.number}
                className="bg-[var(--fm-surface)] border border-[var(--fm-border)] rounded-xl p-4 sm:p-5 shadow-sm hover:border-[#176B52]/50 transition-colors space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1 text-xs font-mono-tabular font-bold text-[#176B52]">
                        <Train className="w-3.5 h-3.5" />
                        {tr.number}
                      </span>
                      <h3 className="text-base font-bold text-[var(--fm-text)]">{tr.name}</h3>
                      <span className="px-2 py-0.5 rounded bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] text-[10px] font-semibold text-[var(--fm-text-secondary)]">
                        {tr.type}
                      </span>
                    </div>
                  </div>

                  {/* Run Days Strip */}
                  <div className="flex items-center gap-1" aria-label="Running days">
                    {DAY_LABELS.map((d) => {
                      const active = runSet.has(d.key);
                      return (
                        <span
                          key={d.key}
                          className={`w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center ${
                            active
                              ? 'bg-[#176B52] text-white'
                              : 'bg-[var(--fm-surface-subtle)] text-[var(--fm-text-secondary)] opacity-50'
                          }`}
                        >
                          {d.label}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* IRCTC Timing Strip */}
                <div className="grid grid-cols-3 gap-2 items-center py-3 px-4 rounded-lg bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)]">
                  <div>
                    <p className="text-lg font-extrabold font-mono-tabular text-[var(--fm-text)]">
                      {tr.departure || '--:--'}
                    </p>
                    <p className="text-xs text-[var(--fm-text-secondary)]">
                      {tr.fromName} ({tr.fromCode})
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fm-text-secondary)]">
                      <Clock className="w-3 h-3" />
                      {formatDuration(tr.durationMin)}
                    </p>
                    <div className="h-[2px] bg-[#176B52]/30 my-1.5 rounded-full" />
                    <p className="text-[10px] text-[var(--fm-text-secondary)]">
                      {tr.distanceKm ? `${tr.distanceKm} km` : ''}
                      {tr.halts ? ` · ${tr.halts} halts` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-extrabold font-mono-tabular text-[var(--fm-text)]">
                      {tr.arrival || '--:--'}
                    </p>
                    <p className="text-xs text-[var(--fm-text-secondary)]">
                      {tr.toName} ({tr.toCode})
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(tr.classes || ['SL', '3A', '2A']).map((cls: string) => (
                      <span
                        key={cls}
                        className="px-2.5 py-1 rounded-md border border-[var(--fm-border)] bg-[var(--fm-surface)] text-xs font-semibold text-[var(--fm-text)]"
                      >
                        {cls}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/add-connection', {
                        state: {
                          prefillTrainA: {
                            number: tr.number,
                            name: tr.name,
                            fromStation: `${tr.fromName} (${tr.fromCode})`,
                            toStation: `${tr.toName} (${tr.toCode})`,
                            arrivalTime: tr.arrival,
                          },
                        },
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#176B52] hover:bg-[#104C3B] text-white text-xs font-semibold cursor-pointer"
                  >
                    <span>Protect Connection</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
