import React from 'react';
import { ArrowRight, Clock } from 'lucide-react';
import { Button } from '../ui';
import { ConnectionJourney } from '../../types/fogMode';

export interface HeroSectionProps {
  activeJourney: ConnectionJourney | null;
  onPlanJourney: () => void;
  onExploreFeatures: () => void;
  onOpenActiveTrip: () => void;
}

/**
 * Clean, spacious hero section featuring the Sukhad Yatra value proposition
 * and multi-color Indian Railways connecting-trains visual.
 */
export const HeroSection: React.FC<HeroSectionProps> = ({
  activeJourney,
  onPlanJourney,
  onExploreFeatures,
  onOpenActiveTrip,
}) => {
  return (
    <section className="rounded-2xl bg-[var(--fm-surface)] border border-[var(--fm-border)] shadow-sm overflow-hidden">
      {/* Subtle 3-color Indian Railways Top Rail */}
      <div className="h-1 w-full flex" aria-hidden="true">
        <span className="flex-1 bg-[#176B52]" />
        <span className="flex-1 bg-[#1B5698]" />
        <span className="flex-1 bg-[#C62828]" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
        {/* Primary Message & Actions */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 space-y-6">
          <div className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#176B52]" />
            <span className="h-2 w-2 rounded-full bg-[#1B5698]" />
            <span className="h-2 w-2 rounded-full bg-[#C62828]" />
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#176B52] ml-1">
              Sukhad Yatra
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--fm-text)] leading-[1.18] text-balance max-w-xl">
            Every Journey Deserves a Peaceful Connection.
          </h1>

          <p className="text-sm sm:text-base text-[var(--fm-text-secondary)] leading-relaxed max-w-lg">
            Check if your connecting trains are safe, spot delays early, and see backup trains or
            buses before you get stuck at the station.
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-3.5">
            <Button
              size="lg"
              onClick={onPlanJourney}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Plan My Journey
            </Button>
            <Button variant="outline" size="lg" onClick={onExploreFeatures}>
              Explore All Tools
            </Button>
          </div>

          {activeJourney && (
            <div className="pt-5 border-t border-[var(--fm-border)] flex items-center gap-2.5 text-xs text-[var(--fm-text-secondary)]">
              <Clock className="w-4 h-4 text-[#176B52] shrink-0" />
              <span>
                Selected trip:{' '}
                <button
                  type="button"
                  onClick={onOpenActiveTrip}
                  className="font-semibold text-[#1B5698] hover:underline cursor-pointer"
                >
                  {activeJourney.label}
                </button>
              </span>
            </div>
          )}
        </div>

        {/* Synchronized Multi-Color Railway Illustration (Red LHB, Blue Express, Green Signal) */}
        <div className="lg:col-span-5 bg-[#F4F7F9] border-t lg:border-t-0 lg:border-l border-[var(--fm-border)] p-6 sm:p-10 flex items-center justify-center">
          <svg
            viewBox="0 0 380 220"
            fill="none"
            aria-hidden="true"
            className="w-full max-w-[360px] h-auto"
          >
            <rect x="0" y="0" width="380" height="220" rx="12" fill="#EDF2F6" />
            <rect x="0" y="138" width="380" height="82" fill="#DCE2DD" />
            <line x1="0" y1="138" x2="380" y2="138" stroke="#9AA5AC" strokeWidth="1.5" />

            <line x1="0" y1="40" x2="380" y2="40" stroke="#7E8E97" strokeWidth="1" />
            <line x1="90" y1="28" x2="90" y2="138" stroke="#4D5F6A" strokeWidth="2" />
            <line x1="290" y1="28" x2="290" y2="138" stroke="#4D5F6A" strokeWidth="2" />

            <line x1="168" y1="68" x2="168" y2="138" stroke="#4D5F6A" strokeWidth="2" />
            <rect x="163" y="62" width="10" height="18" rx="3" fill="#1E2529" />
            <circle cx="168" cy="68" r="2.6" fill="#16A36A" />

            <path
              d="M42 162 H172 C188 162 192 92 208 92 H338"
              stroke="#176B52"
              strokeWidth="2"
              strokeDasharray="4 4"
            />

            <circle cx="190" cy="127" r="6.5" fill="#176B52" stroke="#FFFFFF" strokeWidth="2" />
            <text
              x="190"
              y="186"
              textAnchor="middle"
              fill="#14231D"
              fontSize="9"
              fontWeight="700"
              letterSpacing="1.2"
            >
              CHANGE STATION
            </text>

            {/* First Train (Crimson Red LHB + White/Red WAP-7) */}
            <g transform="translate(22, 113)">
              <rect width="78" height="21" rx="2.5" fill="#C62828" />
              <rect y="9" width="78" height="3.5" fill="#FFFFFF" />
              <rect x="8" y="4" width="11" height="4" rx="0.8" fill="#101E2B" />
              <rect x="24" y="4" width="11" height="4" rx="0.8" fill="#101E2B" />
              <rect x="40" y="4" width="11" height="4" rx="0.8" fill="#101E2B" />
              <rect x="56" y="4" width="11" height="4" rx="0.8" fill="#101E2B" />
              <circle cx="16" cy="23" r="2.5" fill="#1E2529" />
              <circle cx="62" cy="23" r="2.5" fill="#1E2529" />
              <g transform="translate(81, -3)">
                <path
                  d="M0 3C0 1.3 1.3 0 3 0H46C49 0 52 1.8 53.5 4.5L58 14V24H0V3Z"
                  fill="#FFFFFF"
                  stroke="#B6C0C6"
                  strokeWidth="0.8"
                />
                <rect y="14" width="56" height="4" fill="#C62828" />
                <rect y="18" width="57" height="2" fill="#1B5698" />
                <path d="M38 3H47L50.5 9.5H38V3Z" fill="#101E2B" />
                <circle cx="14" cy="26" r="2.6" fill="#1E2529" />
                <circle cx="44" cy="26" r="2.6" fill="#1E2529" />
              </g>
            </g>

            {/* Second Train (Royal Blue Express + White/Green WAP-7) */}
            <g transform="translate(220, 68)">
              <rect width="74" height="19" rx="2.5" fill="#1B5698" />
              <rect y="8.5" width="74" height="2.8" fill="#FFFFFF" />
              <rect x="8" y="3.5" width="10" height="3.8" rx="0.8" fill="#101E2B" />
              <rect x="23" y="3.5" width="10" height="3.8" rx="0.8" fill="#101E2B" />
              <rect x="38" y="3.5" width="10" height="3.8" rx="0.8" fill="#101E2B" />
              <rect x="53" y="3.5" width="10" height="3.8" rx="0.8" fill="#101E2B" />
              <circle cx="15" cy="21" r="2.2" fill="#1E2529" />
              <circle cx="59" cy="21" r="2.2" fill="#1E2529" />
              <g transform="translate(77, -2.5)">
                <path
                  d="M0 3C0 1.3 1.3 0 3 0H43C46 0 48.8 1.8 50.2 4.4L54 13V21.5H0V3Z"
                  fill="#FFFFFF"
                  stroke="#B6C0C6"
                  strokeWidth="0.8"
                />
                <rect y="12" width="52" height="3.5" fill="#1B5698" />
                <rect y="15.5" width="53" height="2" fill="#176B52" />
                <path d="M35 3H44L47 9H35V3Z" fill="#101E2B" />
                <circle cx="13" cy="23.5" r="2.4" fill="#1E2529" />
                <circle cx="42" cy="23.5" r="2.4" fill="#1E2529" />
              </g>
            </g>
          </svg>
        </div>
      </div>
    </section>
  );
};
