import React from 'react';

interface FogModeLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

export const FogModeLogo: React.FC<FogModeLogoProps> = ({
  size = 'md',
  showTagline = false,
  className = '',
}) => {
  const titleSize =
    size === 'sm' ? 'text-[17px]' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className={`inline-flex flex-col leading-none ${className}`}>
      <span
        className={`font-display font-extrabold tracking-tight text-[var(--fm-text)] block ${titleSize}`}
      >
        Sukhad <span className="text-[#176B52]">Yatra</span>
      </span>
      {showTagline && (
        <span className="text-[11px] font-medium text-[var(--fm-text-secondary)] block mt-1">
          Smarter Journeys. Safer Connections.
        </span>
      )}
    </div>
  );
};
