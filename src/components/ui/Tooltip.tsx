import React from 'react';

export interface TooltipProps {
  content: string;
  position?: 'top' | 'left' | 'bottom';
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  position = 'top',
  children,
}) => {
  const posCls =
    position === 'left'
      ? 'right-full mr-2.5 top-1/2 -translate-y-1/2'
      : position === 'bottom'
        ? 'top-full mt-2 left-1/2 -translate-x-1/2'
        : 'bottom-full mb-2 left-1/2 -translate-x-1/2';

  return (
    <span className="relative inline-flex group">
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none absolute ${posCls} z-50 px-2.5 py-1.5 rounded-lg bg-[#17231F] text-white text-[11px] font-medium whitespace-nowrap shadow-md opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 group-focus-within:opacity-100 group-focus-within:scale-100 transition-all duration-150`}
      >
        {content}
      </span>
    </span>
  );
};
