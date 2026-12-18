import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, FileText, Link2 } from 'lucide-react';
import { EmptyConnectionState } from '../components/EmptyConnectionState';
import { StatusBadge } from '../components/StatusBadge';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';
import { evaluateConnection } from '../utils/connectionEngine';

export const RefundAssistantPage: React.FC = () => {
  const navigate = useNavigate();
  const { journeys, activeJourneyId } = useFogModeStore();
  const { t, lang } = useTranslation();

  const journey =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null;

  const [secondsLeft, setSecondsLeft] = useState(10800);
  const [ticking, setTicking] = useState(false);

  useEffect(() => {
    if (!ticking) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [ticking]);

  if (!journey) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-[#1E2022]">{t.features.refundAssistant.title}</h1>
        <EmptyConnectionState />
      </div>
    );
  }

  const evalRes = evaluateConnection(journey);
  const hrs = Math.floor(secondsLeft / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;
  const formattedCountdown = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(
    2,
    '0'
  )}:${String(secs).padStart(2, '0')}`;

  const isLinked = journey.ticketRelationship === 'LINKED';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1E2022]">{t.features.refundAssistant.title}</h1>
          <p className="text-sm text-[#757982] mt-1">{t.features.refundAssistant.desc}</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/pnr')}
          className="px-4 py-2 min-h-[40px] rounded-lg border border-[#E3E5EA] bg-white hover:bg-[#F6F4F0] text-xs font-semibold text-[#1E73BE] cursor-pointer"
        >
          {t.features.pnrAssistant.title}
        </button>
      </div>

      <div className="p-4 rounded-xl bg-white border border-[#E3E5EA] flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-[#E07A22] shrink-0 mt-0.5" />
        <p className="text-xs text-[#52565E] leading-relaxed">
          <strong className="text-[#1E2022]">Policy Disclaimer:</strong> Actual refund eligibility,
          clerkage charges, and TDR deadlines depend on official Indian Railways / IRCTC rules at
          the time of travel. Use this timer as a personal reminder for the 3-hour junction
          surrender window.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#757982]">3-Hour TDR Window Timer</span>
            <Clock className="w-4 h-4 text-[#EB5E4C]" />
          </div>
          <p className="text-3xl font-bold font-mono-tabular text-[#1E2022]">
            {formattedCountdown}
          </p>
          <p className="text-xs text-[#757982]">
            Start after Train A arrives at {journey.connectingStation} if onward connection is missed.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTicking((v) => !v)}
              className="px-3.5 py-2 min-h-[38px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold cursor-pointer"
            >
              {ticking ? t.common.pause : t.common.play}
            </button>
            <button
              type="button"
              onClick={() => {
                setTicking(false);
                setSecondsLeft(10800);
              }}
              className="px-3.5 py-2 min-h-[38px] rounded-lg border border-[#E3E5EA] hover:bg-[#F6F4F0] text-xs font-medium text-[#1E2022] cursor-pointer"
            >
              {t.common.reset}
            </button>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[#EB5E4C]" />
              <h2 className="text-base font-bold text-[#1E2022]">
                {isLinked ? 'Linked Journey Ticket' : 'Separate Tickets'}
              </h2>
            </div>
            <StatusBadge status={evalRes.status} lang={lang} size="sm" />
          </div>

          <p className="text-sm text-[#52565E] leading-relaxed">
            {isLinked
              ? 'Your journey is marked as Linked. If Train A arrives late and causes you to miss Train B, request a Station Master endorsement or file online TDR within 3 hours at the connecting station.'
              : 'Your journey is marked as Separate PNRs. Check whether Train B itself is delayed 3+ hours (TDR eligible) or cancel Train B before applicable chart/cutoff deadlines to reduce cancellation fees.'}
          </p>
        </div>
      </div>

      <section className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#EB5E4C]" />
          <h2 className="text-base font-bold text-[#1E2022]">Missed-Connection TDR Checklist</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              title: '01. Delay Endorsement',
              desc: 'Obtain a Station Master non-travel / late-arrival certificate if holding counter or linked tickets.',
            },
            {
              title: '02. File Online TDR',
              desc: 'Select "Train Late More Than Three Hours / Missed Connection" in IRCTC File TDR before cutoff.',
            },
            {
              title: '03. Cancel Before Rebooking',
              desc: 'Ensure original PNR TDR is filed before purchasing a Plan B ticket.',
            },
            {
              title: '04. Track Settlement',
              desc: 'Zonal railway verification credits approved refunds back to the original payment method.',
            },
          ].map((item) => (
            <div key={item.title} className="p-4 rounded-lg bg-[#F6F4F0] border border-[#E5E2DC] space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E2022]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1D8A4E] shrink-0" />
                <span>{item.title}</span>
              </div>
              <p className="text-xs text-[#52565E] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
