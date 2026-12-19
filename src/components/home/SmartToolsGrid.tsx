import React from 'react';
import {
  ArrowRight,
  Compass,
  FileSearch,
  Route as RouteIcon,
  Share2,
  ShieldCheck,
  Train,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export interface SmartToolsGridProps {
  onNavigate: (to: string) => void;
}

const CORE_TOOLS = [
  {
    id: 'connectionProtection',
    to: '/protection',
    icon: ShieldCheck,
    topBorder: 'border-t-[#16865D]',
    iconClass: 'bg-[#16865D]/10 border-[#16865D]/25 text-[#16865D]',
  },
  {
    id: 'myJourney',
    to: '/my-journey',
    icon: RouteIcon,
    topBorder: 'border-t-[#1B5698]',
    iconClass: 'bg-[#1B5698]/10 border-[#1B5698]/25 text-[#1B5698]',
  },
  {
    id: 'planB',
    to: '/plan-b',
    icon: Train,
    topBorder: 'border-t-[#C62828]',
    iconClass: 'bg-[#C62828]/10 border-[#C62828]/25 text-[#C62828]',
  },
  {
    id: 'escapePlan',
    to: '/escape-plan',
    icon: Compass,
    topBorder: 'border-t-[#D98218]',
    iconClass: 'bg-[#D98218]/12 border-[#D98218]/30 text-[#B45309]',
  },
  {
    id: 'pnrAssistant',
    to: '/pnr',
    icon: FileSearch,
    topBorder: 'border-t-[#1B5698]',
    iconClass: 'bg-[#1B5698]/10 border-[#1B5698]/25 text-[#1B5698]',
  },
  {
    id: 'pickupMode',
    to: '/pickup',
    icon: Share2,
    topBorder: 'border-t-[#176B52]',
    iconClass: 'bg-[#176B52]/10 border-[#176B52]/25 text-[#176B52]',
  },
] as const;

/**
 * Airy, color-accented 6-card grid for the homepage's most-used passenger tools.
 */
export const SmartToolsGrid: React.FC<SmartToolsGridProps> = ({ onNavigate }) => {
  const { t } = useTranslation();

  return (
    <section aria-label="Core Railway Tools" className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--fm-text)]">Popular Travel Tools</h2>
          <p className="text-xs sm:text-sm text-[var(--fm-text-secondary)] mt-1">
            Tap any tool to check train status, find backups, or share arrival updates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/features')}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B5698] hover:underline cursor-pointer shrink-0"
        >
          <span>See all 16 tools</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {CORE_TOOLS.map((tool) => {
          const Icon = tool.icon;
          const copy = t.features[tool.id];
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onNavigate(tool.to)}
              className={`group text-left p-5 rounded-2xl bg-[var(--fm-surface)] border border-[var(--fm-border)] border-t-2 ${tool.topBorder} hover:shadow-md transition-all flex items-start gap-4 cursor-pointer`}
            >
              <div
                className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${tool.iconClass}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-[var(--fm-text)]">
                    {copy.title}
                  </h3>
                  <ArrowRight className="w-4 h-4 text-[var(--fm-text-secondary)] group-hover:text-[#176B52] group-hover:translate-x-0.5 transition-all shrink-0" />
                </div>
                <p className="text-xs text-[var(--fm-text-secondary)] leading-relaxed">
                  {copy.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
