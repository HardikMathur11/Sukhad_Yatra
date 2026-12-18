import React from 'react';
import { DataSourceType } from '../types/fogMode';

interface DataSourceTagProps {
  source: DataSourceType;
  label?: string;
}

const SOURCE_LABELS: Record<DataSourceType, string> = {
  SCHEDULED: 'Scheduled Timetable',
  USER_REPORTED: 'User-Entered Delay',
  SIMULATED: 'Simulated Replay',
  HISTORICAL: 'Historical Reference',
  UNAVAILABLE: 'Live Feed Not Connected',
};

export const DataSourceTag: React.FC<DataSourceTagProps> = ({ source, label }) => {
  return (
    <span className="text-xs font-medium text-[#757982] whitespace-nowrap">
      {label ?? SOURCE_LABELS[source]}
    </span>
  );
};
