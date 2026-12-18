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
    <div className={standalone ? 'min-h-screen bg-[#EEF0F3]' : 'max-w-3xl mx-auto space-y-6'}>
      {standalone && (
        <header className="h-14 bg-gradient-to-r from-[#EB5E4C] to-[#F39848] px-4 sm:px-6 flex items-center justify-between gap-3 shadow-[0_1px_4px_rgba(0,0,0,0.08)]">
          <div className="flex items-center gap-2">
            <span className="text-base font-bold text-white">{t.brand}</span>
            <span className="px-2 py-0.5 rounded bg-white/20 text-white text-[10px] font-semibold uppercase tracking-wide">
              Public Pickup
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg border border-white/30 bg-white">
            <Globe className="w-3.5 h-3.5 text-[#EB5E4C]" />
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="bg-transparent text-xs font-medium text-[#1E2022] focus:outline-none cursor-pointer"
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
          <div>
            <h1 className="text-2xl font-bold text-[#1E2022]">{t.features.pickupMode.title}</h1>
            <p className="text-sm text-[#757982] mt-1">{t.features.pickupMode.desc}</p>
          </div>
        )}

        {/* Owner Share Link Box (not shown to public visitors) */}
        {!standalone && (
          <div className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-[#1E2022]">Shareable Read-Only Pickup Link</h2>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1D8A4E]">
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
                className="flex-1 px-3 py-2 min-h-[42px] text-xs font-mono-tabular bg-[#F6F4F0] border border-[#E5E2DC] rounded-lg text-[#1E2022]"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[42px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? t.common.copied : t.common.copyLink}</span>
                </button>
                <a
                  href={`/share/${effectiveToken}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 min-h-[42px] rounded-lg border border-[#E3E5EA] hover:bg-[#F6F4F0] text-xs font-semibold text-[#1E73BE] whitespace-nowrap"
                >
                  <span>Preview</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
            {journeys.length === 0 && (
              <p className="text-[11px] text-[#757982]">
                Currently sharing mock demo trip (<span className="font-mono-tabular">{effectiveToken}</span>). Add your own connection to generate a personal trip token.
              </p>
            )}
          </div>
        )}

        {/* Loading State on Public Share View */}
        {loading && (
          <div className="bg-white border border-[#E3E5EA] rounded-xl p-8 text-center space-y-2">
            <RefreshCw className="w-6 h-6 text-[#EB5E4C] animate-spin mx-auto" />
            <p className="text-sm font-semibold text-[#1E2022]">Loading pickup status...</p>
          </div>
        )}

        {/* Error / Invalid Token State */}
        {!loading && notFoundError && (
          <div className="bg-white border border-[#E3E5EA] rounded-xl p-8 text-center space-y-2">
            <AlertCircle className="w-7 h-7 text-[#D93829] mx-auto" />
            <h2 className="text-base font-bold text-[#1E2022]">Pickup Link Unavailable</h2>
            <p className="text-xs text-[#757982]">{notFoundError}</p>
          </div>
        )}

        {/* Read-Only Public Family Pickup Card */}
        {!loading && publicSnapshot && (
          <article className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E3E5EA] flex-wrap">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-[#EB5E4C]">
                    {t.features.pickupMode.title}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F6F4F0] border border-[#E5E2DC] text-[10px] font-semibold text-[#52565E]">
                    <Lock className="w-3 h-3" />
                    Read-Only
                  </span>
                  {publicSnapshot.isSimulated && (
                    <span className="px-2 py-0.5 rounded bg-[#FEF3C7] border border-[#F59E0B]/45 text-[10px] font-bold text-[#B45309]">
                      SIMULATED
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-bold text-[#1E2022] mt-1">
                  {publicSnapshot.connectingStation}
                </h2>
                <p className="text-xs font-mono-tabular text-[#757982]">
                  {publicSnapshot.journeyDate}
                </p>
              </div>
              <RiskStatus status={publicSnapshot.riskState} lang={lang} />
            </div>

            {/* Train A Status & Estimated Arrival */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-b border-[#E3E5EA]">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 text-xs text-[#757982]">
                  <Train className="w-3.5 h-3.5 text-[#EB5E4C]" />
                  {t.common.trainA} Status
                </span>
                <p className="text-sm font-bold text-[#1E2022]">
                  {publicSnapshot.trainANumberOrName}
                </p>
                <p className="text-xs font-semibold text-[#52565E]">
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
                <span className="inline-flex items-center gap-1 text-xs text-[#757982]">
                  <Clock className="w-3.5 h-3.5 text-[#EB5E4C]" />
                  {t.protection.trainAExpectedArrival}
                </span>
                <p className="text-2xl font-bold font-mono-tabular text-[#EB5E4C]">
                  {publicSnapshot.predictedArrivalA}
                </p>
                <p className="text-xs text-[#757982] font-mono-tabular">
                  {publicSnapshot.trainAPlatform} · {t.common.scheduled}{' '}
                  {publicSnapshot.scheduledArrivalA}
                </p>
              </div>
            </div>

            {/* Connecting Onward Train B Summary */}
            <div className="p-3.5 rounded-lg bg-[#F6F4F0] border border-[#E5E2DC] flex items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <span className="inline-flex items-center gap-1 text-[#757982]">
                  <MapPin className="w-3.5 h-3.5 text-[#EB5E4C]" />
                  {t.common.trainB}
                </span>
                <p className="font-semibold text-[#1E2022]">
                  {publicSnapshot.trainBNumberOrName} → {publicSnapshot.trainBToStation}
                </p>
              </div>
              <div className="text-right font-mono-tabular shrink-0">
                <p className="font-bold text-[#1E2022]">{publicSnapshot.expectedDepartureB}</p>
                <p className="text-[#757982]">{publicSnapshot.trainBPlatform}</p>
              </div>
            </div>

            {/* Latest Update Time & Refresh Button (Read-Only) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#757982]">
              <span className="font-mono-tabular">
                Latest update: <strong className="text-[#1E2022]">{publicSnapshot.latestUpdateTime}</strong>
                {publicSnapshot.riskState === 'UNCERTAIN' && publicSnapshot.lastKnownStatus
                  ? ` · Last known: ${publicSnapshot.lastKnownStatus} (not live)`
                  : ''}
              </span>

              {standalone && (
                <button
                  type="button"
                  onClick={() => void loadPublicShare()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E73BE] hover:underline cursor-pointer self-start sm:self-auto"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh status</span>
                </button>
              )}
            </div>

            <p className="text-[11px] text-[#757982] pt-2 border-t border-[#E3E5EA]">
              Privacy protection: Traveller email, passenger names, and PNR numbers are never
              shared on public pickup links. Visitors cannot edit trip details.
            </p>
          </article>
        )}
      </div>
    </div>
  );
};
