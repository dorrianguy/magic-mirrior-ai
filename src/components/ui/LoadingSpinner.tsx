import React from 'react';
import { cn } from '@/src/lib/utils';

export type SpinnerSize = 'sm' | 'md' | 'lg';

interface LoadingSpinnerProps {
  size?: SpinnerSize;
  text?: string;
  className?: string;
  fullScreen?: boolean;
}

const sizeClasses = {
  sm: 'w-6 h-6',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
};

const textSizeClasses = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-lg',
};

export function LoadingSpinner({
  size = 'md',
  text,
  className,
  fullScreen = false
}: LoadingSpinnerProps) {
  const spinner = (
    <div className={cn('flex flex-col items-center justify-center gap-4', className)}>
      {/* Magic Mirror branded spinner with cyan/blue gradient */}
      <div className="relative">
        {/* Outer glow ring */}
        <div className={cn(
          sizeClasses[size],
          'absolute inset-0 rounded-full bg-gradient-to-r from-brand-cyan via-brand-blue to-brand-purple opacity-20 blur-md animate-spin'
        )} />

        {/* Main spinner */}
        <div className={cn(
          sizeClasses[size],
          'relative rounded-full border-4 border-transparent bg-gradient-to-r from-brand-cyan via-brand-blue to-brand-purple bg-clip-border',
          'before:absolute before:inset-0 before:rounded-full before:border-4 before:border-t-transparent before:border-r-transparent before:border-brand-cyan/50',
          'animate-spin'
        )}>
          <div className="absolute inset-1 rounded-full bg-gray-900/90 backdrop-blur-sm" />
        </div>

        {/* Inner pulse */}
        <div className={cn(
          sizeClasses[size],
          'absolute inset-0 rounded-full bg-gradient-to-r from-brand-cyan/30 to-brand-blue/30 animate-mirror-pulse'
        )} />
      </div>

      {/* Loading text */}
      {text && (
        <p className={cn(
          textSizeClasses[size],
          'text-gray-300 font-medium bg-gradient-to-r from-brand-cyan to-brand-blue bg-clip-text text-transparent animate-pulse'
        )}>
          {text}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/80 backdrop-blur-sm">
        {spinner}
      </div>
    );
  }

  return spinner;
}

export default LoadingSpinner;
