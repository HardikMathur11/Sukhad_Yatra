import React from 'react';
import { ArrowRight, Clock, Globe, ShieldCheck, Train } from 'lucide-react';
import { Button } from '../ui';
import { ConnectionJourney } from '../../types/fogMode';

export interface HeroSectionProps {
  activeJourney: ConnectionJourney | null;
  onPlanJourney: () => void;
  onExploreFeatures: () => void;
  onOpenActiveTrip: () => void;
}

/**
 * Full-width responsive hero tailored for both mobile and wide desktop screens.
 */
export const HeroSection: React.FC<HeroSectionProps> = ({
  activeJourney,
  onPlanJourney,
  onExploreFeatures,
  onOpenActiveTrip,
}) => {
  return (
    <section className="rounded-2xl bg-[var(--fm-surface)] border border-[var(--fm-border)] shadow-sm overflow-hidden">
      {/* Balanced 4-Color Indian Railways Top Accent Bar */}
      <div className="h-1.5 w-full flex" aria-hidden="true">
        <span className="flex-1 bg-[#176B52]" />
        <span className="flex-1 bg-[#1B5698]" />
        <span className="flex-1 bg-[#D98218]" />
        <span className="flex-1 bg-[#C62828]" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left: Primary Value Proposition & Highlights */}
        <div className="lg:col-span-6 p-6 sm:p-10 lg:p-14 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#176B52]/[0.08] border border-[#176B52]/20">
              <span className="h-2 w-2 rounded-full bg-[#176B52]" />
              <span className="h-2 w-2 rounded-full bg-[#1B5698]" />
              <span className="h-2 w-2 rounded-full bg-[#D98218]" />
              <span className="h-2 w-2 rounded-full bg-[#C62828]" />
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#104C3B] ml-1">
                Sukhad Yatra
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl xl:text-[42px] font-extrabold text-[var(--fm-text)] leading-[1.15] text-balance">
              Every Journey Deserves a Peaceful Connection.
            </h1>

            <p className="text-sm sm:text-base text-[var(--fm-text-secondary)] leading-relaxed max-w-xl">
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
          </div>

          {/* Desktop Highlights / Active Trip Strip */}
          <div className="pt-6 border-t border-[var(--fm-border)] space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="flex items-center gap-2 text-[var(--fm-text)] font-medium">
                <ShieldCheck className="w-4 h-4 text-[#16865D] shrink-0" />
                <span>4 Clear Risk States</span>
              </div>
              <div className="flex items-center gap-2 text-[var(--fm-text)] font-medium">
                <Train className="w-4 h-4 text-[#1B5698] shrink-0" />
                <span>Plan B &amp; Escape Routes</span>
              </div>
              <div className="flex items-center gap-2 text-[var(--fm-text)] font-medium col-span-2 sm:col-span-1">
                <Globe className="w-4 h-4 text-[#C62828] shrink-0" />
                <span>10 Indian Languages</span>
              </div>
            </div>

            {activeJourney && (
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#1B5698]/[0.06] border border-[#1B5698]/20 text-xs flex-wrap">
                <span className="inline-flex items-center gap-2 text-[var(--fm-text)]">
                  <Clock className="w-4 h-4 text-[#1B5698] shrink-0" />
                  <span>
                    Selected trip:{' '}
                    <strong className="font-semibold">{activeJourney.label}</strong>
                  </span>
                </span>
                <button
                  type="button"
                  onClick={onOpenActiveTrip}
                  className="font-bold text-[#1B5698] hover:underline cursor-pointer"
                >
                  Check Status →
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Expansive Multi-Color Railway Illustration & Status Legend */}
        <div className="lg:col-span-6 bg-[#F4F7F9] border-t lg:border-t-0 lg:border-l border-[var(--fm-border)] p-6 sm:p-10 lg:p-12 flex flex-col justify-center gap-5">
          <svg
            viewBox="0 0 440 230"
            fill="none"
            aria-hidden="true"
            className="w-full max-w-[460px] mx-auto h-auto"
          >
            <rect x="0" y="0" width="440" height="230" rx="14" fill="#EDF2F6" />
            <rect x="0" y="144" width="440" height="86" fill="#DCE2DD" />
            <line x1="0" y1="144" x2="440" y2="144" stroke="#9AA5AC" strokeWidth="1.5" />

            <line x1="0" y1="42" x2="440" y2="42" stroke="#7E8E97" strokeWidth="1" />
            <line x1="100" y1="30" x2="100" y2="144" stroke="#4D5F6A" strokeWidth="2" />
            <line x1="340" y1="30" x2="340" y2="144" stroke="#4D5F6A" strokeWidth="2" />

            <line x1="196" y1="70" x2="196" y2="144" stroke="#4D5F6A" strokeWidth="2" />
            <rect x="191" y="64" width="10" height="18" rx="3" fill="#1E2529" />
            <circle cx="196" cy="70" r="2.6" fill="#16A36A" />

            <path
              d="M44 168 H200 C216 168 220 96 238 96 H396"
              stroke="#176B52"
              strokeWidth="2.2"
              strokeDasharray="6 6"
              className="sy-dash-flow"
            />

            <circle cx="220" cy="132" r="7" fill="#176B52" stroke="#FFFFFF" strokeWidth="2.2" />
            <text
              x="220"
              y="194"
              textAnchor="middle"
              fill="#14231D"
              fontSize="10"
              fontWeight="700"
              letterSpacing="1.3"
            >
              CHANGE STATION
            </text>

            {/* First Train (Crimson Red LHB + White/Red WAP-7) */}
            <g transform="translate(26, 118)">
              <rect width="88" height="22" rx="2.5" fill="#C62828" />
              <rect y="9.5" width="88" height="3.5" fill="#FFFFFF" />
              <rect x="10" y="4" width="12" height="4.2" rx="0.8" fill="#101E2B" />
              <rect x="28" y="4" width="12" height="4.2" rx="0.8" fill="#101E2B" />
              <rect x="46" y="4" width="12" height="4.2" rx="0.8" fill="#101E2B" />
              <rect x="64" y="4" width="12" height="4.2" rx="0.8" fill="#101E2B" />
              <circle cx="18" cy="24" r="2.6" fill="#1E2529" />
              <circle cx="70" cy="24" r="2.6" fill="#1E2529" />
              <g transform="translate(91, -3)">
                <path
                  d="M0 3C0 1.3 1.3 0 3 0H50C53 0 56 1.8 57.5 4.5L62 14.5V25H0V3Z"
                  fill="#FFFFFF"
                  stroke="#B6C0C6"
                  strokeWidth="0.8"
                />
                <rect y="14.5" width="60" height="4" fill="#C62828" />
                <rect y="18.5" width="61" height="2.2" fill="#1B5698" />
                <path d="M41 3H51L54.5 10H41V3Z" fill="#101E2B" />
                <circle cx="15" cy="27" r="2.7" fill="#1E2529" />
                <circle cx="48" cy="27" r="2.7" fill="#1E2529" />
              </g>
            </g>

            {/* Second Train (Royal Blue Express + White/Green WAP-7) */}
            <g transform="translate(254, 70)">
              <rect width="84" height="20" rx="2.5" fill="#1B5698" />
              <rect y="9" width="84" height="3" fill="#FFFFFF" />
              <rect x="9" y="3.5" width="11" height="4" rx="0.8" fill="#101E2B" />
              <rect x="26" y="3.5" width="11" height="4" rx="0.8" fill="#101E2B" />
              <rect x="43" y="3.5" width="11" height="4" rx="0.8" fill="#101E2B" />
              <rect x="60" y="3.5" width="11" height="4" rx="0.8" fill="#101E2B" />
              <circle cx="17" cy="22" r="2.4" fill="#1E2529" />
              <circle cx="67" cy="22" r="2.4" fill="#1E2529" />
              <g transform="translate(87, -2.5)">
                <path
                  d="M0 3C0 1.3 1.3 0 3 0H47C50 0 53 1.8 54.5 4.4L58 13.5V22.5H0V3Z"
                  fill="#FFFFFF"
                  stroke="#B6C0C6"
                  strokeWidth="0.8"
                />
                <rect y="12.5" width="56" height="3.5" fill="#1B5698" />
                <rect y="16" width="57" height="2" fill="#176B52" />
                <path d="M38 3H48L51 9.5H38V3Z" fill="#101E2B" />
                <circle cx="14" cy="24.5" r="2.5" fill="#1E2529" />
                <circle cx="45" cy="24.5" r="2.5" fill="#1E2529" />
              </g>
            </g>
          </svg>

          {/* Compact 4-State Clarity Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-[460px] mx-auto w-full text-[11px] font-semibold text-center">
            <div className="px-2 py-1.5 rounded-lg bg-[#16865D]/12 border border-[#16865D]/25 text-[#106646]">
              SAFE · 20m+
            </div>
            <div className="px-2 py-1.5 rounded-lg bg-[#D98218]/12 border border-[#D98218]/30 text-[#9E5B08]">
              RISKY · &lt;20m
            </div>
            <div className="px-2 py-1.5 rounded-lg bg-[#C62828]/10 border border-[#C62828]/25 text-[#9E1C1C]">
              MISSED · Plan B
            </div>
            <div className="px-2 py-1.5 rounded-lg bg-[#1B5698]/10 border border-[#1B5698]/25 text-[#1B5698]">
              UNCERTAIN
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
