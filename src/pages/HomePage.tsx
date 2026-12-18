import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Box,
  Clock,
  Compass,
  FileSearch,
  History,
  MapPin,
  Moon,
  PlusCircle,
  Receipt,
  Repeat,
  Route as RouteIcon,
  Settings,
  Share2,
  ShieldCheck,
  Snowflake,
  Train,
} from 'lucide-react';
import { ProtectionPromiseSection } from '../components/ProtectionPromiseSection';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { journeys } = useFogModeStore();

  const featureCards = [
    { id: 'addConnection', to: '/add-connection', icon: PlusCircle, highlight: true, iconTint: 'text-white' },
    { id: 'myJourney', to: '/my-journey', icon: RouteIcon, iconTint: 'text-[#3B3B8F]' },
    { id: 'connectionProtection', to: '/protection', icon: ShieldCheck, iconTint: 'text-[#1D8A4E]' },
    { id: 'planB', to: '/plan-b', icon: Train, iconTint: 'text-[#1E73BE]' },
    { id: 'escapePlan', to: '/escape-plan', icon: Compass, iconTint: 'text-[#EB5E4C]' },
    { id: 'pnrAssistant', to: '/pnr', icon: FileSearch, iconTint: 'text-[#1E73BE]' },
    { id: 'platformWatch', to: '/platform-watch', icon: MapPin, iconTint: 'text-[#3B3B8F]' },
    { id: 'liveAlerts', to: '/alerts', icon: Bell, iconTint: 'text-[#E07A22]' },
    { id: 'pickupMode', to: '/pickup', icon: Share2, iconTint: 'text-[#1D8A4E]' },
    { id: 'refundAssistant', to: '/refund', icon: Receipt, iconTint: 'text-[#1E73BE]' },
    { id: 'nightSafety', to: '/night-safety', icon: Moon, iconTint: 'text-[#3B3B8F]' },
    { id: 'delayHistory', to: '/delay-history', icon: History, iconTint: 'text-[#E07A22]' },
    { id: 'winterBuffer', to: '/winter-buffer', icon: Snowflake, iconTint: 'text-[#1E73BE]' },
    { id: 'fogReplay', to: '/fog-replay', icon: Repeat, iconTint: 'text-[#EB5E4C]' },
    { id: 'coach3d', to: '/coach-3d', icon: Box, iconTint: 'text-[#1E73BE]' },
    { id: 'settingsHelp', to: '/settings', icon: Settings, iconTint: 'text-[#1E2022]' },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Clean Hero Card — Zero fake journeys, zero sample PNRs, zero invented status */}
      <section className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-6 sm:p-8">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold text-[#EB5E4C]">{t.corePromise}</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1E2022] text-balance">
            {t.homeHeading}
          </h1>
          <p className="text-base text-[#757982]">{t.homeSubtitle}</p>
          <p className="text-sm text-[#52565E] leading-relaxed">{t.supportingMessage}</p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/add-connection')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
            >
              <span>{t.protectMyConnection}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {journeys.length > 0 && (
              <button
                type="button"
                onClick={() => navigate('/protection')}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[46px] rounded-lg border border-[#E3E5EA] bg-white hover:bg-[#FDF0ED] hover:border-[#F5C6BD] text-[#1E2022] text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
              >
                <Clock className="w-4 h-4 text-[#EB5E4C]" />
                <span>{t.viewProtection}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 15 Rectangular Feature Cards: 2 cols mobile, 3-4 cols desktop */}
      <section aria-label="Fog Mode Features">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {featureCards.map((card) => {
            const Icon = card.icon;
            const copy = t.features[card.id];
            const isPrimaryCard = 'highlight' in card && card.highlight;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => navigate(card.to)}
                className={`group text-left p-4 rounded-xl border transition-all min-h-[112px] flex flex-col justify-between cursor-pointer ${
                  isPrimaryCard
                    ? 'bg-[#FDF0ED] border-[#F5C6BD] hover:border-[#EB5E4C] shadow-[0_1px_4px_rgba(235,94,76,0.08)]'
                    : 'bg-white border-[#E3E5EA] hover:border-[#EB5E4C]/55 shadow-[0_1px_4px_rgba(0,0,0,0.04)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      isPrimaryCard
                        ? 'bg-[#F06A54] text-white shadow-[0_2px_6px_rgba(240,106,84,0.28)]'
                        : `bg-white border border-[#EAECEF] shadow-[0_2px_6px_rgba(0,0,0,0.06)] ${card.iconTint}`
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#8C9199] group-hover:text-[#EB5E4C] transition-colors" />
                </div>

                <div className="mt-3">
                  <h2 className="text-sm font-bold text-[#1E2022] leading-snug">{copy.title}</h2>
                  <p className="text-xs text-[#757982] mt-1 line-clamp-2">{copy.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* How Fog Mode Protects Your Connection */}
      <ProtectionPromiseSection />
    </div>
  );
};
