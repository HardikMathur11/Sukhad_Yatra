import React from 'react';

interface FogModeLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

/**
 * Clean Sukhad Yatra wordmark without adjacent icon, finished with a subtle
 * tri-color Indian Railways track bar underneath the brand name.
 */
export const FogModeLogo: React.FC<FogModeLogoProps> = ({
  size = 'md',
  showTagline = false,
  className = '',
}) => {
  const titleSize =
    size === 'sm' ? 'text-[18px]' : size === 'lg' ? 'text-2xl' : 'text-[20px]';

  return (
    <div className={`inline-flex flex-col leading-none group ${className}`}>
      <span
        className={`font-display font-extrabold tracking-tight text-[var(--fm-text)] block ${titleSize}`}
      >
        Sukhad <span className="text-[#176B52]">Yatra</span>
      </span>

      {/* Synchronized Green · Blue · Red Indian Railways track underline */}
      <span className="mt-1 flex items-center gap-1" aria-hidden="true">
        <span className="h-[2.5px] w-5 rounded-full bg-[#176B52] transition-all duration-200 group-hover:w-6" />
        <span className="h-[2.5px] w-4 rounded-full bg-[#1B5698]" />
        <span className="h-[2.5px] w-3 rounded-full bg-[#C62828]" />
      </span>

      {showTagline && (
        <span className="text-[11px] font-medium text-[var(--fm-text-secondary)] block mt-1.5">
          Smarter Journeys. Safer Connections.
        </span>
      )}
    </div>
  );
};
