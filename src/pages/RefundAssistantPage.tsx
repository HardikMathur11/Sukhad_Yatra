import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, FileText, Link2 } from 'lucide-react';
import { EmptyConnectionState } from '../components/EmptyConnectionState';
import { StatusBadge } from '../components/StatusBadge';
import { Badge, Button, Card } from '../components/ui';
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
      <div className="space-y-6 fm-animate-page">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)]">
          {t.features.refundAssistant.title}
        </h1>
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
    <div className="max-w-4xl mx-auto space-y-6 fm-animate-page">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Badge tone="missed">Ticket Refund &amp; 3-Hour Rule</Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)]">
            {t.features.refundAssistant.title}
          </h1>
          <p className="text-sm text-[var(--fm-text-secondary)]">
            {t.features.refundAssistant.desc}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate('/pnr')}>
          {t.features.pnrAssistant.title}
        </Button>
      </div>

      <Card padding="sm" className="bg-[#D98218]/8 border-[#D98218]/25 flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-[#D98218] shrink-0 mt-0.5" />
        <p className="text-xs text-[var(--fm-text-secondary)] leading-relaxed">
          <strong className="text-[var(--fm-text)]">Good to Know:</strong> Final refund approval,
          cancellation charges, and cut-off times depend on official IRCTC / Indian Railways rules.
          Use this timer as a reminder for the 3-hour refund claim window at the station.
        </p>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card padding="md" className="space-y-4 border-t-2 border-t-[#C62828]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#C62828]">3-Hour Refund Timer (TDR)</span>
            <Clock className="w-4 h-4 text-[#C62828]" />
          </div>
          <p className="text-3xl font-extrabold font-mono-tabular text-[var(--fm-text)]">
            {formattedCountdown}
          </p>
          <p className="text-xs text-[var(--fm-text-secondary)]">
            Start after Train A arrives at {journey.connectingStation} if onward connection is missed.
          </p>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={() => setTicking((v) => !v)}>
              {ticking ? t.common.pause : t.common.play}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setTicking(false);
                setSecondsLeft(10800);
              }}
            >
              {t.common.reset}
            </Button>
          </div>
        </Card>

        <Card padding="md" className="lg:col-span-2 space-y-4 border-t-2 border-t-[#1B5698]">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[#1B5698]" />
              <h2 className="text-base font-bold text-[var(--fm-text)]">
                {isLinked ? 'Linked Journey Ticket' : 'Separate Tickets'}
              </h2>
            </div>
            <StatusBadge status={evalRes.status} lang={lang} size="sm" />
          </div>

          <p className="text-sm text-[var(--fm-text-secondary)] leading-relaxed">
            {isLinked
              ? 'Your journey is marked as Linked. If Train A arrives late and causes you to miss Train B, request a Station Master endorsement or file online TDR within 3 hours at the connecting station.'
              : 'Your journey is marked as Separate PNRs. Check whether Train B itself is delayed 3+ hours (TDR eligible) or cancel Train B before applicable chart/cutoff deadlines to reduce cancellation fees.'}
          </p>
        </Card>
      </div>

      <Card padding="md" className="space-y-4">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#176B52]" />
          <h2 className="text-base font-bold text-[var(--fm-text)]">
            Missed-Connection TDR Checklist
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              title: '01. Delay Endorsement',
              desc: 'Obtain a Station Master non-travel / late-arrival certificate if holding counter or linked tickets.',
              color: 'text-[#C62828]',
            },
            {
              title: '02. File Online TDR',
              desc: 'Select "Train Late More Than Three Hours / Missed Connection" in IRCTC File TDR before cutoff.',
              color: 'text-[#D98218]',
            },
            {
              title: '03. Cancel Before Rebooking',
              desc: 'Ensure original PNR TDR is filed before purchasing a Plan B ticket.',
              color: 'text-[#1B5698]',
            },
            {
              title: '04. Track Settlement',
              desc: 'Zonal railway verification credits approved refunds back to the original payment method.',
              color: 'text-[#16865D]',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="p-4 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] space-y-1.5"
            >
              <div className={`flex items-center gap-1.5 text-xs font-bold ${item.color}`}>
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{item.title}</span>
              </div>
              <p className="text-xs text-[var(--fm-text-secondary)] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
