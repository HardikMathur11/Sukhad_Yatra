import React from 'react';

export interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = 'h-4 w-full rounded-lg' }) => (
  <div aria-hidden="true" className={`fm-skeleton ${className}`} />
);

export const CardSkeleton: React.FC = () => (
  <div className="rounded-2xl border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5 space-y-4">
    <div className="flex items-center justify-between">
      <Skeleton className="h-4 w-32 rounded-md" />
      <Skeleton className="h-6 w-20 rounded-full" />
    </div>
    <Skeleton className="h-6 w-3/4 rounded-md" />
    <div className="grid grid-cols-3 gap-3">
      <Skeleton className="h-14 rounded-xl" />
      <Skeleton className="h-14 rounded-xl" />
      <Skeleton className="h-14 rounded-xl" />
    </div>
  </div>
);
