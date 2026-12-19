import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Box,
  FileSearch,
  History,
  MapPin,
  Moon,
  Receipt,
  Repeat,
  Route as RouteIcon,
  Settings,
  Share2,
  ShieldCheck,
  Snowflake,
} from 'lucide-react';
import { Badge, Card } from '../components/ui';
import { useTranslation } from '../hooks/useTranslation';

export const FeaturesPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const groups = [
    {
      title: 'Your Trips & Live Tracking',
      subtitle: 'Open My Journeys to plan a trip, check connection safety, or view Plan B and Escape Plan.',
      accent: 'green' as const,
      items: [
        { id: 'myJourney', to: '/my-journey', icon: RouteIcon, primary: true, tint: 'bg-[#176B52] text-white', topBar: 'border-t-3 border-t-[#176B52]' },
        { id: 'connectionProtection', to: '/protection', icon: ShieldCheck, tint: 'bg-[#16865D]/10 border border-[#16865D]/20 text-[#16865D]', topBar: 'border-t-3 border-t-[#16865D]' },
        { id: 'liveAlerts', to: '/alerts', icon: Bell, tint: 'bg-[#C62828]/10 border border-[#C62828]/20 text-[#C62828]', topBar: 'border-t-3 border-t-[#C62828]' },
      ] as const,
    },
    {
      title: 'Tickets, Station & Family',
      subtitle: 'Verify ticket rules, check platform walk time, and share live arrival links.',
      accent: 'blue' as const,
      items: [
        { id: 'pnrAssistant', to: '/pnr', icon: FileSearch, tint: 'bg-[#1B5698]/10 border border-[#1B5698]/20 text-[#1B5698]', topBar: 'border-t-3 border-t-[#1B5698]' },
        { id: 'refundAssistant', to: '/refund', icon: Receipt, tint: 'bg-[#C62828]/10 border border-[#C62828]/20 text-[#C62828]', topBar: 'border-t-3 border-t-[#C62828]' },
        { id: 'platformWatch', to: '/platform-watch', icon: MapPin, tint: 'bg-[#6D28D9]/10 border border-[#6D28D9]/20 text-[#5B21B6]', topBar: 'border-t-3 border-t-[#6D28D9]' },
        { id: 'coach3d', to: '/coach-3d', icon: Box, tint: 'bg-[#D98218]/12 border border-[#D98218]/25 text-[#B45309]', topBar: 'border-t-3 border-t-[#D98218]' },
        { id: 'pickupMode', to: '/pickup', icon: Share2, tint: 'bg-[#0F766E]/10 border border-[#0F766E]/20 text-[#0F766E]', topBar: 'border-t-3 border-t-[#0F766E]' },
      ] as const,
    },
    {
      title: 'Safety, Fog Season & Guides',
      subtitle: 'Night travel tips, extra winter fog buffers, historical trends, and language settings.',
      accent: 'red' as const,
      items: [
        { id: 'nightSafety', to: '/night-safety', icon: Moon, tint: 'bg-[#C62828]/10 border border-[#C62828]/20 text-[#C62828]', topBar: 'border-t-3 border-t-[#C62828]' },
        { id: 'winterBuffer', to: '/winter-buffer', icon: Snowflake, tint: 'bg-[#1B5698]/10 border border-[#1B5698]/20 text-[#1B5698]', topBar: 'border-t-3 border-t-[#1B5698]' },
        { id: 'delayHistory', to: '/delay-history', icon: History, tint: 'bg-[#D98218]/10 border border-[#D98218]/25 text-[#B45309]', topBar: 'border-t-3 border-t-[#D98218]' },
        { id: 'fogReplay', to: '/fog-replay', icon: Repeat, tint: 'bg-[#6D28D9]/10 border border-[#6D28D9]/20 text-[#5B21B6]', topBar: 'border-t-3 border-t-[#6D28D9]' },
        { id: 'settingsHelp', to: '/settings', icon: Settings, tint: 'bg-[#176B52]/10 border border-[#176B52]/20 text-[#176B52]', topBar: 'border-t-3 border-t-[#176B52]' },
      ] as const,
    },
  ];

  return (
    <div className="space-y-8 fm-animate-page">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Badge tone="primary">13 Travel Tools</Badge>
          <span className="inline-flex items-center gap-1" aria-hidden="true">
            <span className="w-2.5 h-1 rounded-full bg-[#176B52]" />
            <span className="w-2.5 h-1 rounded-full bg-[#1B5698]" />
            <span className="w-2.5 h-1 rounded-full bg-[#C62828]" />
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)]">
          Everything You Need for Connecting Rail Journeys
        </h1>
        <p className="text-sm text-[var(--fm-text-secondary)] max-w-2xl">
          Add new journeys and inspect Plan B or Escape Plan options inside <strong>My Journeys</strong>, or open any travel utility below.
        </p>
      </div>

      <div className="space-y-8">
        {groups.map((group) => (
          <section key={group.title} className="space-y-3.5">
            <div className="flex items-center gap-2.5">
              <span
                className={`w-1 h-5 rounded-full ${
                  group.accent === 'green'
                    ? 'bg-[#176B52]'
                    : group.accent === 'blue'
                      ? 'bg-[#1B5698]'
                      : 'bg-[#C62828]'
                }`}
                aria-hidden="true"
              />
              <div>
                <h2 className="text-lg font-bold text-[var(--fm-text)]">{group.title}</h2>
                <p className="text-xs text-[var(--fm-text-secondary)]">{group.subtitle}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {group.items.map((item) => {
                const Icon = item.icon;
                const copy = t.features[item.id];
                const isPrimary = 'primary' in item && item.primary;
                return (
                  <Card
                    key={item.id}
                    interactive
                    padding="md"
                    onClick={() => navigate(item.to)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate(item.to);
                      }
                    }}
                    className={`group cursor-pointer flex flex-col justify-between min-h-[124px] ${item.topBar} ${
                      isPrimary ? 'border-[#176B52]/40 bg-[#176B52]/[0.05]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${item.tint}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <ArrowRight className="w-4 h-4 text-[var(--fm-text-secondary)] group-hover:text-[#176B52] group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <div className="mt-3">
                      <h3 className="text-sm font-bold text-[var(--fm-text)]">{copy.title}</h3>
                      <p className="text-xs text-[var(--fm-text-secondary)] mt-1 leading-relaxed">
                        {copy.desc}
                      </p>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};
