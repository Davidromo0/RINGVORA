import React from 'react';

export interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = 'h-4 w-full' }) => (
  <div
    aria-hidden="true"
    className={`rs-skeleton rounded-lg bg-[#1B2230] ${className}`.trim()}
  />
);

export const ViewSkeleton: React.FC = () => (
  <div className="space-y-4 p-4 rounded-2xl bg-[#141923]/70 border border-white/10" aria-busy="true">
    <div className="flex items-center justify-between gap-4">
      <Skeleton className="h-7 w-48" />
      <Skeleton className="h-9 w-28" />
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
    <Skeleton className="h-36 w-full" />
  </div>
);
