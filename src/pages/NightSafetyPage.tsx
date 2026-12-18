import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BedDouble, Moon, PhoneCall, Share2, Shield, Train } from 'lucide-react';
import { EmptyConnectionState } from '../components/EmptyConnectionState';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';
import { evaluateConnection } from '../utils/connectionEngine';

export const NightSafetyPage: React.FC = () => {
  const navigate = useNavigate();
  const { journeys, activeJourneyId } = useFogModeStore();
  const { t } = useTranslation();

  const journey =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null;

  if (!journey) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-[#1E2022]">{t.features.nightSafety.title}</h1>
        <EmptyConnectionState />
      </div>
    );
  }

  const evalRes = evaluateConnection(journey);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1E2022]">{t.features.nightSafety.title}</h1>
          <p className="text-sm text-[#757982] mt-1">{t.features.nightSafety.desc}</p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/pickup')}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
          <span>{t.features.pickupMode.title}</span>
        </button>
      </div>

      {/* Night Arrival Check */}
      <div
        className={`p-5 rounded-xl border shadow-[0_1px_4px_rgba(0,0,0,0.05)] ${
          evalRes.isNightArrival
            ? 'bg-[#FDF0ED] border-[#F5C6BD]'
            : 'bg-white border-[#E3E5EA]'
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#F06A54] text-white flex items-center justify-center shrink-0">
            <Moon className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#1E2022]">
              {evalRes.isNightArrival
                ? `Late-Night Arrival Detected (${evalRes.predictedArrivalA}) at ${journey.connectingStation}`
                : `Expected Arrival at ${evalRes.predictedArrivalA} — Daytime / Evening Window`}
            </h2>
            <p className="text-xs text-[#52565E] leading-relaxed">
              {evalRes.isNightArrival
                ? 'Because your expected arrival falls between 22:00 and 05:00, prioritize illuminated station waiting halls, official prepaid taxi booths, and morning Plan B trains over unverified late-night road travel.'
                : 'If winter fog pushes your arrival past 22:00, follow the verified station shelter and transit safety guidelines below.'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1E2022]">
            <BedDouble className="w-4 h-4 text-[#EB5E4C]" />
            <span>Station Retiring Rooms & Waiting Halls</span>
          </div>
          <p className="text-xs text-[#52565E] leading-relaxed">
            Use Upper-Class AC Waiting Rooms (free with valid PNR) or IRCTC Executive Lounges
            inside Platform 1 concourse while waiting for the first morning connection.
          </p>
        </div>

        <div className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1E2022]">
            <Shield className="w-4 h-4 text-[#1D8A4E]" />
            <span>Official Prepaid Taxi & Auto Booths</span>
          </div>
          <p className="text-xs text-[#52565E] leading-relaxed">
            Only board cabs or autos from the official Railway / Traffic Police Prepaid Booth inside
            the station forecourt, and verify driver registration slip before departing.
          </p>
        </div>

        <div className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1E2022]">
            <PhoneCall className="w-4 h-4 text-[#E07A22]" />
            <span>Indian Railways Security Helpline: 139</span>
          </div>
          <p className="text-xs text-[#52565E] leading-relaxed">
            Dial <strong className="font-mono-tabular text-[#1E2022]">139</strong> (Rail Madad / RPF
            Security) or <strong className="font-mono-tabular text-[#1E2022]">112</strong> for
            immediate assistance at any platform or station concourse.
          </p>
        </div>

        <div className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1E2022]">
            <Train className="w-4 h-4 text-[#1E73BE]" />
            <span>Check Morning Plan B Departures</span>
          </div>
          <p className="text-xs text-[#52565E] leading-relaxed">
            Inspect early-morning trains from {journey.connectingStation} to{' '}
            {journey.trainB.toStation} before leaving the station premises.
          </p>
          <button
            type="button"
            onClick={() => navigate('/plan-b')}
            className="text-xs font-semibold text-[#1E73BE] hover:underline cursor-pointer pt-1"
          >
            {t.protection.viewPlanB} →
          </button>
        </div>
      </div>
    </div>
  );
};
