import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Check, Clock, Copy, Globe, MapPin, ShieldCheck, Train } from 'lucide-react';
import { EmptyConnectionState } from '../components/EmptyConnectionState';
import { StatusBadge } from '../components/StatusBadge';
import { useTranslation } from '../hooks/useTranslation';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import { useFogModeStore } from '../store/useFogModeStore';
import { Language } from '../types/fogMode';
import { evaluateConnection } from '../utils/connectionEngine';

interface PickupModePageProps {
  standalone?: boolean;
}

export const PickupModePage: React.FC<PickupModePageProps> = ({ standalone = false }) => {
  const { token } = useParams<{ token?: string }>();
  const { journeys, activeJourneyId } = useFogModeStore();
  const { t, lang, setLanguage } = useTranslation();
  const [copied, setCopied] = useState(false);

  const journey =
    (token
      ? journeys.find((j) => j.shareToken === token)
      : journeys.find((j) => j.id === activeJourneyId)) ??
    journeys[0] ??
    null;

  if (!journey) {
    return (
      <div className={standalone ? 'min-h-screen bg-[#EEF0F3] p-6' : 'space-y-6'}>
        {!standalone && (
          <h1 className="text-2xl font-bold text-[#1E2022]">{t.features.pickupMode.title}</h1>
        )}
        <EmptyConnectionState />
      </div>
    );
  }

  const evalRes = evaluateConnection(journey);
  const shareUrl = `${window.location.origin}/share/${journey.shareToken}`;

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
          <span className="text-base font-bold text-white">{t.brand}</span>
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

        {!standalone && (
          <div className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-[#1E2022]">Shareable Pickup Link</h2>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1D8A4E]">
                <ShieldCheck className="w-3.5 h-3.5" />
                No Login · No PNR or Name Shared
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 px-3 py-2 min-h-[42px] text-xs font-mono-tabular bg-[#F6F4F0] border border-[#E5E2DC] rounded-lg text-[#1E2022]"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? t.common.copied : t.common.copyLink}</span>
              </button>
            </div>
          </div>
        )}

        {/* Read-Only Family Arrival Card */}
        <article className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E3E5EA]">
            <div>
              <p className="text-xs font-semibold text-[#EB5E4C]">{t.features.pickupMode.title}</p>
              <h2 className="text-lg font-bold text-[#1E2022] mt-0.5">{journey.connectingStation}</h2>
            </div>
            <StatusBadge status={evalRes.status} lang={lang} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-b border-[#E3E5EA]">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 text-xs text-[#757982]">
                <Train className="w-3.5 h-3.5 text-[#EB5E4C]" />
                {t.common.trainA}
              </span>
              <p className="text-sm font-bold text-[#1E2022]">{journey.trainA.trainNumberOrName}</p>
              <p className="text-xs text-[#52565E]">
                {(journey.trainA.expectedDelayMinutes ?? 0) > 0
                  ? `${t.common.delay}: +${journey.trainA.expectedDelayMinutes}m`
                  : 'On Time'}
              </p>
            </div>

            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 text-xs text-[#757982]">
                <Clock className="w-3.5 h-3.5 text-[#EB5E4C]" />
                {t.protection.trainAExpectedArrival}
              </span>
              <p className="text-2xl font-bold font-mono-tabular text-[#EB5E4C]">
                {evalRes.predictedArrivalA}
              </p>
              <p className="text-xs text-[#757982] font-mono-tabular">
                {journey.trainA.platform} · {t.common.scheduled} {journey.trainA.scheduledTime}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#F6F4F0] border border-[#E5E2DC] flex items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5">
              <span className="inline-flex items-center gap-1 text-[#757982]">
                <MapPin className="w-3.5 h-3.5 text-[#EB5E4C]" />
                {t.common.trainB}
              </span>
              <p className="font-semibold text-[#1E2022]">
                {journey.trainB.trainNumberOrName} → {journey.trainB.toStation}
              </p>
            </div>
            <div className="text-right font-mono-tabular">
              <p className="font-bold text-[#1E2022]">{evalRes.expectedDepartureB}</p>
              <p className="text-[#757982]">{journey.trainB.platform}</p>
            </div>
          </div>

          <p className="text-xs text-[#757982]">
            Privacy notice: Personal passenger names and PNR digits are hidden on shared pickup links.
          </p>
        </article>
      </div>
    </div>
  );
};
