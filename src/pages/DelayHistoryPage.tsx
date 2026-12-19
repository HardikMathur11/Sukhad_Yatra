import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DataSourceTag } from '../components/DataSourceTag';
import { DELAY_HISTORY_DATA } from '../data/railwayReference';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';
import { fogApiClient } from '../services/fogApiClient';

export const DelayHistoryPage: React.FC = () => {
  const { t } = useTranslation();
  const { journeys, activeJourneyId } = useFogModeStore();
  const [season, setSeason] = useState<'ALL' | 'PEAK_FOG'>('ALL');
  const [prediction, setPrediction] = useState<any | null>(null);

  const activeJourney =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null;

  useEffect(() => {
    if (!activeJourney) return;
    let cancelled = false;
    fogApiClient
      .predictDelay(activeJourney.id)
      .then((res) => {
        if (!cancelled && res) setPrediction(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeJourney?.id]);

  const monthlyData = useMemo(() => {
    if (season === 'PEAK_FOG') {
      return DELAY_HISTORY_DATA.monthlyTrend.filter((m) =>
        ['Dec', 'Jan', 'Feb'].includes(m.month)
      );
    }
    return DELAY_HISTORY_DATA.monthlyTrend;
  }, [season]);

  return (
    <div className="space-y-6 fm-animate-page">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[var(--fm-text-secondary)]">
            <DataSourceTag source="HISTORICAL" label="Historical Reference Dataset (Not Live)" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)] mt-1">
            {t.features.delayHistory.title}
          </h1>
          <p className="text-sm text-[var(--fm-text-secondary)] mt-1">
            Reference winter fog delay patterns across major Indian railway corridors.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[var(--fm-surface)] border border-[var(--fm-border)] rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSeason('ALL')}
            className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              season === 'ALL' ? 'bg-[#176B52] text-white' : 'text-[var(--fm-text-secondary)]'
            }`}
          >
            Oct – Mar
          </button>
          <button
            type="button"
            onClick={() => setSeason('PEAK_FOG')}
            className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              season === 'PEAK_FOG' ? 'bg-[#176B52] text-white' : 'text-[var(--fm-text-secondary)]'
            }`}
          >
            Peak Fog (Dec–Feb)
          </button>
        </div>
      </div>

      {prediction && (
        <div className="bg-[var(--fm-surface)] border border-[var(--fm-border)] border-l-4 border-l-[#6D28D9] shadow-[0_1px_4px_rgba(20,35,29,0.05)] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#5B21B6]">
              Amazon SageMaker AI · Fog Delay Prediction
            </p>
            <h2 className="text-lg font-bold text-[var(--fm-text)] mt-0.5">
              Train {prediction.train_number} at {prediction.station}: ~{prediction.predicted_delay_min} min predicted delay
            </h2>
            <p className="text-xs text-[var(--fm-text-secondary)] mt-1">
              Model: <span className="font-mono-tabular font-semibold">{prediction.model_source}</span> · Confidence: {prediction.confidence} ({prediction.samples_used} DelayHistory samples)
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[var(--fm-surface)] border border-[var(--fm-border)] border-t-4 border-t-[#16865D] shadow-[0_1px_4px_rgba(20,35,29,0.05)] rounded-xl p-5">
          <h2 className="text-sm font-bold text-[var(--fm-text)] mb-4">
            Monthly Fog Delay vs Safe Connection Rate
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E5EA" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#757982' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#757982' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', borderColor: '#E3E5EA', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="avgDelay" name="Avg Delay (mins)" stroke="#C62828" strokeWidth={2.2} />
                <Line type="monotone" dataKey="safeRate" name="Safe Rate (%)" stroke="#16865D" strokeWidth={2.2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[var(--fm-surface)] border border-[var(--fm-border)] border-t-4 border-t-[#1B5698] shadow-[0_1px_4px_rgba(20,35,29,0.05)] rounded-xl p-5">
          <h2 className="text-sm font-bold text-[var(--fm-text)] mb-4">
            Corridor-Wise Delay Comparison (Annual vs Fog Season)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={DELAY_HISTORY_DATA.corridors}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E5EA" vertical={false} />
                <XAxis dataKey="corridor" tick={{ fontSize: 10, fill: '#757982' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#757982' }} axisLine={false} tickLine={false} unit="m" />
                <Tooltip contentStyle={{ borderRadius: '8px', borderColor: '#E3E5EA', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="avgDelay" name="Annual Avg (m)" fill="#1B5698" radius={[4, 4, 0, 0]} />
                <Bar dataKey="fogDelayAvg" name="Fog Avg (m)" fill="#C62828" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
