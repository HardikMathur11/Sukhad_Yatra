import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  HelpCircle,
  PhoneCall,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ProtectionPromiseSection } from '../components/ProtectionPromiseSection';
import { Badge, Button, Card } from '../components/ui';
import { useTranslation } from '../hooks/useTranslation';

export const AboutPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const states = [
    {
      name: 'SAFE',
      rule: '20+ mins extra buffer',
      desc: 'Even after walking between platforms and adding winter/safety time, you still have 20+ extra minutes before your 2nd train leaves.',
      cls: 'bg-[#16865D]/10 border-[#16865D]/30 text-[#106646]',
      Icon: CheckCircle2,
    },
    {
      name: 'RISKY',
      rule: '0–19 mins extra buffer',
      desc: 'Your gap is very tight. Sukhad Yatra tells you the cut-off time to decide and shows backup trains early.',
      cls: 'bg-[#D98218]/12 border-[#D98218]/38 text-[#9E5B08]',
      Icon: AlertTriangle,
    },
    {
      name: 'MISSED',
      rule: 'Short on time (or cancelled)',
      desc: 'Your 1st train is expected to arrive too late to catch the 2nd train. Check Plan B trains and bus/cab Escape Plan right away.',
      cls: 'bg-[#C62828]/10 border-[#C62828]/30 text-[#9E1C1C]',
      Icon: XCircle,
    },
    {
      name: 'UNCERTAIN',
      rule: 'Timing missing or >15m old',
      desc: 'Honest status: Sukhad Yatra never guesses when live train updates are missing or older than 15 minutes.',
      cls: 'bg-[#1B5698]/10 border-dashed border-[#1B5698]/35 text-[#1B5698]',
      Icon: HelpCircle,
    },
  ];

  return (
    <div className="space-y-10 fm-animate-page">
      <Card padding="lg" className="space-y-4">
        <Badge tone="primary">About Sukhad Yatra</Badge>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--fm-text)]">
          Smarter Journeys. Safer Connections.
        </h1>
        <p className="text-sm sm:text-base text-[var(--fm-text-secondary)] leading-relaxed">
          Sukhad Yatra is built for Indian Railways passengers travelling on connecting trains, especially during winter fog when a delay on the first train can affect the next one. Instead of checking two trains separately, Sukhad Yatra watches both trains together around your walking pace.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Button onClick={() => navigate('/add-connection')} rightIcon={<ArrowRight className="w-4 h-4" />}>
            Plan My Journey
          </Button>
          <Button variant="outline" onClick={() => navigate('/protection')}>
            Open Train Status
          </Button>
        </div>
      </Card>

      <div id="how-it-works">
        <ProtectionPromiseSection />
      </div>

      {/* 4 Authoritative Risk States */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-[var(--fm-text)]">
            How We Check If You Will Catch Your Train
          </h2>
          <p className="text-xs sm:text-sm text-[var(--fm-text-secondary)] mt-1">
            Simple Math:{' '}
            <code className="font-mono-tabular text-[#176B52] font-semibold">
              Extra Time Left = 2nd Train Departure − (1st Train Arrival + Walk, Winter &amp; Safety Time)
            </code>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {states.map((st) => {
            const Icon = st.Icon;
            return (
              <Card key={st.name} padding="md" className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold ${st.cls}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {st.name}
                  </span>
                  <span className="text-xs font-mono-tabular font-semibold text-[var(--fm-text-secondary)]">
                    {st.rule}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--fm-text-secondary)] leading-relaxed">
                  {st.desc}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* AWS Architecture & Open-Source License */}
      <Card padding="md" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--fm-border)]">
          <div>
            <h2 className="text-base font-bold text-[var(--fm-text)]">
              AWS Serverless Architecture
            </h2>
            <p className="text-xs text-[var(--fm-text-secondary)]">
              Built on event-driven AWS services by Team Sukhad Yatra · Released under the MIT License.
            </p>
          </div>
          <Badge tone="blue">MIT License</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {[
            {
              name: 'AWS Lambda',
              role: '15 serverless handlers for status, Plan B, Escape Plan & AI',
              cls: 'border-t-[#D98218] bg-[#D98218]/[0.05] text-[#9E5B08]',
            },
            {
              name: 'Amazon DynamoDB',
              role: '6 tables storing trips, 24h timetables, live cache & delay logs',
              cls: 'border-t-[#1B5698] bg-[#1B5698]/[0.05] text-[#1B5698]',
            },
            {
              name: 'Amazon EventBridge',
              role: '5-minute scheduled rule polling active trains automatically',
              cls: 'border-t-[#C62828] bg-[#C62828]/[0.05] text-[#9E1C1C]',
            },
            {
              name: 'Amazon SNS',
              role: 'Bilingual English & Hindi email alerts on delay or missed risk',
              cls: 'border-t-[#7C3AED] bg-[#7C3AED]/[0.05] text-[#5B21B6]',
            },
            {
              name: 'Amazon SageMaker',
              role: 'Fog delay predictions, Rail Sewak chat & smart route finder',
              cls: 'border-t-[#176B52] bg-[#176B52]/[0.06] text-[#104C3B]',
            },
          ].map((svc) => (
            <div
              key={svc.name}
              className={`p-3 rounded-xl border border-[var(--fm-border)] border-t-3 space-y-1 ${svc.cls}`}
            >
              <p className="font-bold">{svc.name}</p>
              <p className="text-[11px] text-[var(--fm-text-secondary)] leading-relaxed">
                {svc.role}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Data Transparency & Helplines */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card padding="md" className="space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--fm-text)]">
            <ShieldCheck className="w-4 h-4 text-[#176B52]" />
            <span>Clear &amp; Honest Train Updates</span>
          </div>
          <p className="text-xs text-[var(--fm-text-secondary)] leading-relaxed">
            Sukhad Yatra clearly shows when timing comes from live railway updates, delays you entered
            yourself, timetable schedules, or sample demos. Updates older than 15 minutes are never shown
            as live.
          </p>
          <p className="text-[11px] text-[var(--fm-text-secondary)] flex items-center gap-1.5 pt-1">
            <Clock className="w-3.5 h-3.5 text-[#176B52]" />
            <span>{t.common.noGuaranteeNote}</span>
          </p>
        </Card>

        <Card padding="md" className="space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--fm-text)]">
            <PhoneCall className="w-4 h-4 text-[#176B52]" />
            <span>Official Indian Railways Emergency Helplines</span>
          </div>
          <div className="space-y-1.5 text-xs text-[var(--fm-text-secondary)]">
            <p>
              Rail Madad / RPF Security:{' '}
              <strong className="font-mono-tabular text-[var(--fm-text)]">139</strong>
            </p>
            <p>
              National Emergency Helpline:{' '}
              <strong className="font-mono-tabular text-[var(--fm-text)]">112</strong>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};
