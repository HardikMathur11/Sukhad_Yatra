import React from 'react';
import { DataSourceType } from '../types/fogMode';

interface DataSourceTagProps {
  source: DataSourceType;
  label?: string;
}

const SOURCE_LABELS: Record<DataSourceType, string> = {
  LIVE: 'Live Train Update',
  SCHEDULED: 'Timetable Schedule',
  USER_REPORTED: 'Delay You Entered',
  SIMULATED: 'Sample Demo',
  HISTORICAL: 'Past Route Data',
  UNAVAILABLE: 'Live Status Offline',
};

export const DataSourceTag: React.FC<DataSourceTagProps> = ({ source, label }) => {
  const toneClass =
    source === 'LIVE'
      ? 'text-[#16865D]'
      : source === 'SIMULATED'
        ? 'text-[#1B5698]'
        : source === 'UNAVAILABLE'
          ? 'text-[#C62828]'
          : 'text-[var(--fm-text-secondary)]';
  return (
    <span className={`text-xs font-semibold whitespace-nowrap ${toneClass}`}>
      {label ?? SOURCE_LABELS[source]}
    </span>
  );
};
