import React from 'react';

export function KpiSkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-${count} gap-4`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card flex items-center gap-4 animate-pulse">
          <div className="w-12 h-12 rounded-2xl bg-slate-200 shrink-0" />
          <div className="space-y-2 flex-1">
            <div className="h-3 w-24 bg-slate-200 rounded" />
            <div className="h-6 w-16 bg-slate-200 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton({ height = 'h-80' }: { height?: string }) {
  return (
    <div className={`card ${height} flex flex-col justify-between animate-pulse`}>
      <div className="space-y-2">
        <div className="h-4 w-40 bg-slate-200 rounded" />
        <div className="h-3 w-64 bg-slate-100 rounded" />
      </div>
      <div className="flex-1 mt-4 bg-slate-100 rounded-xl" />
    </div>
  );
}

export function ColdStartBanner({ message }: { message?: string }) {
  return (
    <div className="card border-blue-200 bg-blue-50/70 text-blue-800 text-sm flex items-center gap-3">
      <div className="w-4 h-4 rounded-full border-2 border-blue-500 border-t-transparent animate-spin shrink-0" />
      <span>
        {message || 'Connecting to backend server… If deployed on Render, cold starts may take 20–40 seconds.'}
      </span>
    </div>
  );
}
