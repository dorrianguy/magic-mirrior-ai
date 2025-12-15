import React from 'react';
import { cn } from '@/src/lib/utils';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden bg-gray-800/50 rounded',
        'before:absolute before:inset-0',
        'before:bg-gradient-to-r before:from-transparent before:via-gray-700/30 before:to-transparent',
        'before:animate-shimmer',
        className
      )}
      style={{
        backgroundSize: '200% 100%',
      }}
    />
  );
}

interface SkeletonCardProps {
  className?: string;
  hasImage?: boolean;
  lines?: number;
}

export function SkeletonCard({ className, hasImage = true, lines = 3 }: SkeletonCardProps) {
  return (
    <div className={cn(
      'bg-gray-800/50 backdrop-blur-xl border border-gray-700/50 rounded-xl p-6',
      'shadow-glow-blue/20',
      className
    )}>
      {/* Image skeleton */}
      {hasImage && (
        <Skeleton className="w-full h-48 rounded-lg mb-4" />
      )}

      {/* Title skeleton */}
      <Skeleton className="h-6 w-3/4 mb-3" />

      {/* Content lines */}
      <div className="space-y-2">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton
            key={i}
            className={cn(
              'h-4',
              i === lines - 1 ? 'w-1/2' : 'w-full'
            )}
          />
        ))}
      </div>

      {/* Button skeleton */}
      <Skeleton className="h-10 w-32 mt-4 rounded-lg" />
    </div>
  );
}

interface SkeletonImageProps {
  className?: string;
  aspectRatio?: 'square' | 'video' | 'portrait';
}

export function SkeletonImage({ className, aspectRatio = 'square' }: SkeletonImageProps) {
  const aspectClasses = {
    square: 'aspect-square',
    video: 'aspect-video',
    portrait: 'aspect-[3/4]',
  };

  return (
    <div className={cn(
      'relative overflow-hidden bg-gray-800/50 rounded-lg',
      aspectClasses[aspectRatio],
      className
    )}>
      {/* Shimmer effect */}
      <div
        className="absolute inset-0 bg-gradient-to-r from-transparent via-gray-700/30 to-transparent animate-shimmer"
        style={{
          backgroundSize: '200% 100%',
        }}
      />

      {/* Magic Mirror effect - pulsing glow */}
      <div className="absolute inset-0 bg-gradient-to-br from-brand-cyan/5 via-brand-blue/5 to-brand-purple/5 animate-mirror-pulse" />
    </div>
  );
}

interface SkeletonTextProps {
  className?: string;
  lines?: number;
}

export function SkeletonText({ className, lines = 3 }: SkeletonTextProps) {
  return (
    <div className={cn('space-y-2', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={cn(
            'h-4 rounded',
            i === 0 ? 'w-full' : i === lines - 1 ? 'w-2/3' : 'w-11/12'
          )}
        />
      ))}
    </div>
  );
}

interface SkeletonAvatarProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function SkeletonAvatar({ className, size = 'md' }: SkeletonAvatarProps) {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
  };

  return (
    <Skeleton className={cn('rounded-full', sizeClasses[size], className)} />
  );
}

interface SkeletonListProps {
  className?: string;
  count?: number;
}

export function SkeletonList({ className, count = 5 }: SkeletonListProps) {
  return (
    <div className={cn('space-y-4', className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <SkeletonAvatar />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-3 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  );
}

interface SkeletonTableProps {
  className?: string;
  rows?: number;
  columns?: number;
}

export function SkeletonTable({ className, rows = 5, columns = 4 }: SkeletonTableProps) {
  return (
    <div className={cn('w-full', className)}>
      {/* Header */}
      <div className="grid gap-4 mb-4" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} className="h-6" />
        ))}
      </div>

      {/* Rows */}
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div
            key={rowIndex}
            className="grid gap-4"
            style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
          >
            {Array.from({ length: columns }).map((_, colIndex) => (
              <Skeleton key={colIndex} className="h-8" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

interface SkeletonDashboardProps {
  className?: string;
}

export function SkeletonDashboard({ className }: SkeletonDashboardProps) {
  return (
    <div className={cn('space-y-6', className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>
        <Skeleton className="h-10 w-32 rounded-lg" />
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="bg-gray-800/50 backdrop-blur-xl border border-gray-700/50 rounded-xl p-6"
          >
            <Skeleton className="h-5 w-24 mb-3" />
            <Skeleton className="h-10 w-32 mb-2" />
            <Skeleton className="h-3 w-20" />
          </div>
        ))}
      </div>

      {/* Main content area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SkeletonCard hasImage={false} lines={5} />
        <SkeletonCard hasImage={true} lines={3} />
      </div>

      {/* Table */}
      <div className="bg-gray-800/50 backdrop-blur-xl border border-gray-700/50 rounded-xl p-6">
        <Skeleton className="h-6 w-48 mb-4" />
        <SkeletonTable rows={5} columns={4} />
      </div>
    </div>
  );
}

export default Skeleton;
