import React from 'react';

export default function Loading() {
  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="relative">
        {/* Animated background effects */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-0 w-96 h-96 bg-brand-cyan/20 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-brand-purple/20 rounded-full blur-3xl animate-float-slow" />
        </div>

        {/* Loading content */}
        <div className="relative flex flex-col items-center justify-center gap-8">
          {/* Magic Mirror logo/spinner */}
          <div className="relative">
            {/* Outer rotating ring */}
            <div className="absolute inset-0 w-32 h-32 rounded-full">
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-brand-cyan via-brand-blue to-brand-purple opacity-30 blur-2xl animate-spin" />
            </div>

            {/* Main spinner rings */}
            <div className="relative w-32 h-32">
              {/* Outer ring */}
              <div className="absolute inset-0 rounded-full border-4 border-transparent bg-gradient-to-r from-brand-cyan via-brand-blue to-brand-purple bg-clip-border animate-spin">
                <div className="absolute inset-1 rounded-full bg-gray-900/90 backdrop-blur-sm" />
              </div>

              {/* Middle ring */}
              <div className="absolute inset-4 rounded-full border-4 border-transparent bg-gradient-to-r from-brand-purple via-brand-blue to-brand-cyan bg-clip-border animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}>
                <div className="absolute inset-1 rounded-full bg-gray-900/90 backdrop-blur-sm" />
              </div>

              {/* Inner pulse */}
              <div className="absolute inset-8 rounded-full bg-gradient-to-r from-brand-cyan/40 via-brand-blue/40 to-brand-purple/40 animate-mirror-pulse" />

              {/* Center glow */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-brand-cyan to-brand-blue blur-md animate-pulse" />
              </div>
            </div>
          </div>

          {/* Loading text */}
          <div className="text-center space-y-3">
            <h2 className="text-2xl font-bold bg-gradient-to-r from-brand-cyan via-brand-blue to-brand-purple bg-clip-text text-transparent animate-pulse">
              Magic Mirror AI
            </h2>
            <p className="text-gray-400 text-sm animate-pulse">
              Loading your transformation experience...
            </p>
          </div>

          {/* Loading dots animation */}
          <div className="flex gap-2">
            <div className="w-3 h-3 rounded-full bg-brand-cyan animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-3 h-3 rounded-full bg-brand-blue animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-3 h-3 rounded-full bg-brand-purple animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>
      </div>
    </div>
  );
}
