import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  Lock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Train,
} from 'lucide-react';
import { RiskStatus } from '../components/RiskStatus';
import { MOCK_MONITORED_JOURNEY } from '../data/railwayReference';
import { useTranslation } from '../hooks/useTranslation';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import {
  fetchPublicPickupByToken,
  publishPublicPickupSnapshot,
  toPublicPickupSnapshot,
} from '../services/pickupApiService';
import { useFogModeStore } from '../store/useFogModeStore';
import { fogApiClient } from '../services/fogApiClient';
import { Language, PublicPickupSnapshot } from '../types/fogMode';

interface PickupModePageProps {
  standalone?: boolean;
}

const TRAIN_STATUS_LABELS = {
  ON_TIME: 'On Time',
  DELAYED: 'Delayed',
  CANCELLED: 'Cancelled',
  UNAVAILABLE: 'Status Unavailable',
} as const;

export const PickupModePage: React.FC<PickupModePageProps> = ({ standalone = false }) => {
  const { token } = useParams<{ token?: string }>();
  const { journeys, activeJourneyId } = useFogModeStore();
  const { t, lang, setLanguage } = useTranslation();

  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(Boolean(standalone && token));
  const [notFoundError, setNotFoundError] = useState<string | null>(null);
  const [publicSnapshot, setPublicSnapshot] = useState<PublicPickupSnapshot | null>(null);

  const activeJourney =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? MOCK_MONITORED_JOURNEY;

  // In authenticated/owner view (/pickup), keep sanitized snapshot published for sharing
  useEffect(() => {
    if (!standalone) {
      publishPublicPickupSnapshot(activeJourney);
      setPublicSnapshot(toPublicPickupSnapshot(activeJourney));
      setLoading(false);
      setNotFoundError(null);
    }
  }, [standalone, activeJourney]);

  // In public share view (/share/:token), fetch read-only snapshot from Backend API with local fallback
  const loadPublicShare = async () => {
    if (!token) return;
    setLoading(true);
    setNotFoundError(null);
    try {
      const apiData = await fogApiClient.getShareView(token);
      if (apiData && apiData.share_token) {
        setPublicSnapshot({
          shareToken: apiData.share_token,
          connectingStation: apiData.station,
          journeyDate: apiData.date,
          trainANumberOrName: apiData.trainA,
          trainARunningStatus: apiData.state === 'UNCERTAIN' ? 'UNAVAILABLE' : 'DELAYED',
          trainADelayMinutes: null,
          predictedArrivalA: apiData.predicted_arrival_a,
          scheduledArrivalA: apiData.predicted_arrival_a,
          trainAPlatform: apiData.platform_a,
          trainBNumberOrName: apiData.trainB,
          trainBToStation: apiData.dest,
          expectedDepartureB: '',
          trainBPlatform: '',
          riskState: apiData.state,
          lastKnownStatus: apiData.state,
          latestUpdateTime: apiData.data_age_min != null ? `${apiData.data_age_min}m ago` : 'Live',
          dataAgeLabel: apiData.data_age_min != null ? `${apiData.data_age_min}m ago` : 'Live',
          isSimulated: Boolean(apiData.is_simulated),
          readOnly: true,
        });
        setLoading(false);
        return;
      }
    } catch {
      // Fall back to local registry
    }
    const res = await fetchPublicPickupByToken(token, journeys);
    if (res.status === 200) {
      setPublicSnapshot(res.data);
    } else {
      setPublicSnapshot(null);
      setNotFoundError(res.error);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (standalone && token) {
      void loadPublicShare();
    }
  }, [standalone, token, journeys]);

  const effectiveToken = token ?? activeJourney.shareToken;
  const shareUrl = `${window.location.origin}/p/${effectiveToken}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Fallback copy handled by UI feedback
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={standalone ? 'min-h-screen bg-[var(--fm-bg)]' : 'space-y-6 fm-animate-page'}>
      {standalone && (
        <header className="h-14 bg-[#104C3B] px-4 sm:px-6 flex items-center justify-between gap-3 shadow-[0_1px_4px_rgba(0,0,0,0.08)]">
          <div className="flex items-center gap-2">
            <span className="text-base font-bold text-white">{t.brand}</span>
            <span className="px-2 py-0.5 rounded-full bg-white/15 text-white text-[10px] font-semibold uppercase tracking-wide">
              Public Pickup
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-xl border border-white/25 bg-white">
            <Globe className="w-3.5 h-3.5 text-[#176B52]" />
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="bg-transparent text-xs font-medium text-[var(--fm-text)] focus:outline-none cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel}
                </option>
              ))}
            </select>
          </div>
        </header>
      )}

      <div className={standalone ? 'max-w-lg mx-auto p-4 sm:p-8 space-y-5' : 'space-y-6'}>
        {!standalone && (
          <div className="space-y-1.5">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#176B52]/10 border border-[#176B52]/25 text-[#176B52] text-[11px] font-semibold">
              Privacy-Safe Family Tracking
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)]">
              {t.features.pickupMode.title}
            </h1>
            <p className="text-sm text-[var(--fm-text-secondary)]">
              {t.features.pickupMode.desc}
            </p>
          </div>
        )}

        <div className={standalone ? 'space-y-5' : 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'}>
          {/* Owner Share Link Box (not shown to public visitors) */}
          {!standalone && (
            <div className="lg:col-span-5 bg-[var(--fm-surface)] border border-[var(--fm-border)] border-t-2 border-t-[#1B5698] shadow-sm rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-[var(--fm-text)]">Shareable Read-Only Pickup Link</h2>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#16865D]">
                <ShieldCheck className="w-3.5 h-3.5" />
                Unique Token · No Email or PNR Exposed
              </span>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                aria-label="Shareable Pickup URL"
                className="flex-1 px-3 py-2 min-h-[42px] text-xs font-mono-tabular bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] rounded-lg text-[var(--fm-text)]"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[42px] rounded-xl bg-[#176B52] hover:bg-[#104C3B] text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? t.common.copied : t.common.copyLink}</span>
                </button>
                <a
                  href={`/share/${effectiveToken}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 min-h-[42px] rounded-lg border border-[var(--fm-border)] hover:bg-[var(--fm-surface-subtle)] text-xs font-semibold text-[#176B52] whitespace-nowrap"
                >
                  <span>Preview</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
            {journeys.length === 0 && (
              <p className="text-[11px] text-[var(--fm-text-secondary)]">
                Currently sharing mock demo trip (<span className="font-mono-tabular">{effectiveToken}</span>). Add your own connection to generate a personal trip token.
              </p>
            )}
          </div>
        )}

        {/* Loading State on Public Share View */}
        {loading && (
          <div className={`${standalone ? '' : 'lg:col-span-7 '}bg-[var(--fm-surface)] border border-[var(--fm-border)] rounded-xl p-8 text-center space-y-2`}>
            <RefreshCw className="w-6 h-6 text-[#176B52] animate-spin mx-auto" />
            <p className="text-sm font-semibold text-[var(--fm-text)]">Loading pickup status...</p>
          </div>
        )}

        {/* Error / Invalid Token State */}
        {!loading && notFoundError && (
          <div className={`${standalone ? '' : 'lg:col-span-7 '}bg-[var(--fm-surface)] border border-[#C62828]/30 rounded-xl p-8 text-center space-y-2`}>
            <AlertCircle className="w-7 h-7 text-[#C62828] mx-auto" />
            <h2 className="text-base font-bold text-[var(--fm-text)]">Pickup Link Unavailable</h2>
            <p className="text-xs text-[var(--fm-text-secondary)]">{notFoundError}</p>
          </div>
        )}

        {/* Read-Only Public Family Pickup Card */}
        {!loading && publicSnapshot && (
          <article className={`${standalone ? '' : 'lg:col-span-7 '}bg-[var(--fm-surface)] border border-[var(--fm-border)] rounded-xl p-5 sm:p-6 space-y-5`}>
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--fm-border)] flex-wrap">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-[#176B52]">
                    {t.features.pickupMode.title}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] text-[10px] font-semibold text-[var(--fm-text-secondary)]">
                    <Lock className="w-3 h-3" />
                    Read-Only
                  </span>
                  {publicSnapshot.isSimulated && (
                    <span className="px-2 py-0.5 rounded-md bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] text-[10px] font-bold text-[var(--fm-text)]">
                      SIMULATED
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-bold text-[var(--fm-text)] mt-1">
                  {publicSnapshot.connectingStation}
                </h2>
                <p className="text-xs font-mono-tabular text-[var(--fm-text-secondary)]">
                  {publicSnapshot.journeyDate}
                </p>
              </div>
              <RiskStatus status={publicSnapshot.riskState} lang={lang} />
            </div>

            {/* Train A Status & Estimated Arrival */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-b border-[var(--fm-border)]">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C62828]">
                  <Train className="w-3.5 h-3.5 text-[#C62828]" />
                  {t.common.trainA} Status
                </span>
                <p className="text-sm font-bold text-[var(--fm-text)]">
                  {publicSnapshot.trainANumberOrName}
                </p>
                <p className="text-xs font-semibold text-[var(--fm-text-secondary)]">
                  {TRAIN_STATUS_LABELS[publicSnapshot.trainARunningStatus]}
                  {publicSnapshot.trainADelayMinutes !== null &&
                  publicSnapshot.trainADelayMinutes > 0
                    ? ` (+${publicSnapshot.trainADelayMinutes}m)`
                    : publicSnapshot.trainADelayMinutes === null
                      ? ' (Delay missing)'
                      : ''}
                </p>
              </div>

              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16865D]">
                  <Clock className="w-3.5 h-3.5 text-[#16865D]" />
                  {t.protection.trainAExpectedArrival}
                </span>
                <p className="text-2xl font-bold font-mono-tabular text-[#16865D]">
                  {publicSnapshot.predictedArrivalA}
                </p>
                <p className="text-xs text-[var(--fm-text-secondary)] font-mono-tabular">
                  {publicSnapshot.trainAPlatform} · {t.common.scheduled}{' '}
                  {publicSnapshot.scheduledArrivalA}
                </p>
              </div>
            </div>

            {/* Connecting Onward Train B Summary */}
            <div className="p-3.5 rounded-lg bg-[#1B5698]/6 border border-[#1B5698]/20 flex items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <span className="inline-flex items-center gap-1 text-[#1B5698] font-semibold">
                  <MapPin className="w-3.5 h-3.5 text-[#1B5698]" />
                  {t.common.trainB}
                </span>
                <p className="font-semibold text-[var(--fm-text)]">
                  {publicSnapshot.trainBNumberOrName} → {publicSnapshot.trainBToStation}
                </p>
              </div>
              <div className="text-right font-mono-tabular shrink-0">
                <p className="font-bold text-[var(--fm-text)]">{publicSnapshot.expectedDepartureB}</p>
                <p className="text-[var(--fm-text-secondary)]">{publicSnapshot.trainBPlatform}</p>
              </div>
            </div>

            {/* Latest Update Time & Refresh Button (Read-Only) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--fm-text-secondary)]">
              <span className="font-mono-tabular">
                Latest update: <strong className="text-[var(--fm-text)]">{publicSnapshot.latestUpdateTime}</strong>
                {publicSnapshot.riskState === 'UNCERTAIN' && publicSnapshot.lastKnownStatus
                  ? ` · Last known: ${publicSnapshot.lastKnownStatus} (not live)`
                  : ''}
              </span>

              {standalone && (
                <button
                  type="button"
                  onClick={() => void loadPublicShare()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#176B52] hover:underline cursor-pointer self-start sm:self-auto"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh status</span>
                </button>
              )}
            </div>

            <p className="text-[11px] text-[var(--fm-text-secondary)] pt-2 border-t border-[var(--fm-border)]">
              Privacy protection: Traveller email, passenger names, and PNR numbers are never
              shared on public pickup links. Visitors cannot edit trip details.
            </p>
          </article>
        )}
        </div>
      </div>
    </div>
  );
};
