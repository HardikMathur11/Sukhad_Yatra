import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BedDouble, Moon, PhoneCall, Share2, Shield, Train } from 'lucide-react';
import { EmptyConnectionState } from '../components/EmptyConnectionState';
import { Badge, Button, Card } from '../components/ui';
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
      <div className="space-y-6 fm-animate-page">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)]">
          {t.features.nightSafety.title}
        </h1>
        <EmptyConnectionState />
      </div>
    );
  }

  const evalRes = evaluateConnection(journey);

  return (
    <div className="max-w-4xl mx-auto space-y-6 fm-animate-page">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Badge tone={evalRes.isNightArrival ? 'risky' : 'blue'}>
            {evalRes.isNightArrival ? 'Night Window (22:00–05:00)' : 'Station Safety Guide'}
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)]">
            {t.features.nightSafety.title}
          </h1>
          <p className="text-sm text-[var(--fm-text-secondary)]">{t.features.nightSafety.desc}</p>
        </div>

        <Button onClick={() => navigate('/pickup')} leftIcon={<Share2 className="w-4 h-4" />}>
          {t.features.pickupMode.title}
        </Button>
      </div>

      {/* Night Arrival Check */}
      <Card
        padding="md"
        className={
          evalRes.isNightArrival
            ? 'bg-[#D98218]/10 border-[#D98218]/30'
            : 'bg-[#1B5698]/6 border-[#1B5698]/20'
        }
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 ${
              evalRes.isNightArrival ? 'bg-[#D98218]' : 'bg-[#1B5698]'
            }`}
          >
            <Moon className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[var(--fm-text)]">
              {evalRes.isNightArrival
                ? `Late-Night Arrival Detected (${evalRes.predictedArrivalA}) at ${journey.connectingStation}`
                : `Expected Arrival at ${evalRes.predictedArrivalA} — Daytime / Evening Window`}
            </h2>
            <p className="text-xs text-[var(--fm-text-secondary)] leading-relaxed">
              {evalRes.isNightArrival
                ? 'Because your expected arrival falls between 22:00 and 05:00, prioritize illuminated station waiting halls, official prepaid taxi booths, and morning Plan B trains over unverified late-night road travel.'
                : 'If winter fog pushes your arrival past 22:00, follow the verified station shelter and transit safety guidelines below.'}
            </p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card padding="md" className="space-y-2 border-t-2 border-t-[#1B5698]">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--fm-text)]">
            <BedDouble className="w-4 h-4 text-[#1B5698]" />
            <span>Station Retiring Rooms &amp; Waiting Halls</span>
          </div>
          <p className="text-xs text-[var(--fm-text-secondary)] leading-relaxed">
            Use Upper-Class AC Waiting Rooms (free with valid PNR) or IRCTC Executive Lounges
            inside Platform 1 concourse while waiting for the first morning connection.
          </p>
        </Card>

        <Card padding="md" className="space-y-2 border-t-2 border-t-[#176B52]">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--fm-text)]">
            <Shield className="w-4 h-4 text-[#176B52]" />
            <span>Official Prepaid Taxi &amp; Auto Booths</span>
          </div>
          <p className="text-xs text-[var(--fm-text-secondary)] leading-relaxed">
            Only board cabs or autos from the official Railway / Traffic Police Prepaid Booth inside
            the station forecourt, and verify driver registration slip before departing.
          </p>
        </Card>

        <Card padding="md" className="space-y-2 border-t-2 border-t-[#C62828]">
          <div className="flex items-center gap-2 text-sm font-bold text-[#C62828]">
            <PhoneCall className="w-4 h-4 text-[#C62828]" />
            <span>Indian Railways Security Helpline: 139</span>
          </div>
          <p className="text-xs text-[var(--fm-text-secondary)] leading-relaxed">
            Dial <strong className="font-mono-tabular text-[#C62828]">139</strong> (Rail Madad / RPF
            Security) or <strong className="font-mono-tabular text-[var(--fm-text)]">112</strong>{' '}
            for immediate assistance at any platform or station concourse.
          </p>
        </Card>

        <Card padding="md" className="space-y-2 border-t-2 border-t-[#D98218]">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--fm-text)]">
            <Train className="w-4 h-4 text-[#D98218]" />
            <span>Check Morning Plan B Departures</span>
          </div>
          <p className="text-xs text-[var(--fm-text-secondary)] leading-relaxed">
            Inspect early-morning trains from {journey.connectingStation} to{' '}
            {journey.trainB.toStation} before leaving the station premises.
          </p>
          <button
            type="button"
            onClick={() => navigate('/plan-b')}
            className="text-xs font-semibold text-[#1B5698] hover:underline cursor-pointer pt-1"
          >
            {t.protection.viewPlanB} →
          </button>
        </Card>
      </div>
    </div>
  );
};
