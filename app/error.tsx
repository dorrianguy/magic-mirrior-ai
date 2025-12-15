'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, RefreshCw, Home, Mail } from 'lucide-react';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error('Global error:', error);
    // TODO: Add error tracking service (Sentry, etc.)
  }, [error]);

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="max-w-3xl w-full">
        {/* Animated background effects */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-cyan/10 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-brand-purple/10 rounded-full blur-3xl animate-float-slow" />
        </div>

        {/* Main error card */}
        <div className="relative bg-gray-800/50 backdrop-blur-xl border border-gray-700/50 rounded-3xl p-12 shadow-glow-blue">
          {/* Decorative gradient border effect */}
          <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-brand-cyan/20 via-brand-blue/20 to-brand-purple/20 -z-10 blur-xl animate-pulse-glow" />

          {/* Error icon with glow effect */}
          <div className="flex justify-center mb-8">
            <div className="relative">
              {/* Outer glow ring */}
              <div className="absolute inset-0 bg-gradient-to-r from-red-500/30 to-orange-500/30 blur-3xl rounded-full animate-pulse" />

              {/* Icon container */}
              <div className="relative bg-gradient-to-r from-red-500 to-orange-500 p-6 rounded-2xl shadow-lg">
                <AlertTriangle className="w-16 h-16 text-white" />
              </div>
            </div>
          </div>

          {/* Error title */}
          <h1 className="text-4xl md:text-5xl font-bold text-center mb-4 bg-gradient-to-r from-brand-cyan via-brand-blue to-brand-purple bg-clip-text text-transparent">
            Something Went Wrong
          </h1>

          {/* Error description */}
          <p className="text-gray-300 text-center text-lg mb-8 max-w-2xl mx-auto">
            We've encountered an unexpected error. Our team has been notified and we're working to fix it.
            Please try again or return to the homepage.
          </p>

          {/* Error details (development only) */}
          {process.env.NODE_ENV === 'development' && (
            <div className="mb-8 p-6 bg-gray-900/80 backdrop-blur-sm rounded-xl border border-red-500/30">
              <div className="flex items-start gap-3 mb-3">
                <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-red-400 font-semibold text-sm mb-1">Development Error Details</p>
                  <p className="text-red-300 font-mono text-sm break-all">
                    {error.message}
                  </p>
                </div>
              </div>

              {error.digest && (
                <p className="text-gray-500 text-xs font-mono mt-2">
                  Error ID: {error.digest}
                </p>
              )}

              {error.stack && (
                <details className="mt-4">
                  <summary className="text-gray-400 text-sm cursor-pointer hover:text-gray-300 font-medium">
                    View Stack Trace
                  </summary>
                  <pre className="text-xs text-gray-500 mt-3 overflow-auto max-h-64 p-4 bg-gray-950/50 rounded-lg">
                    {error.stack}
                  </pre>
                </details>
              )}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <button
              onClick={reset}
              className="group relative flex items-center justify-center gap-3 px-8 py-4 bg-gradient-to-r from-brand-cyan to-brand-blue text-white rounded-xl font-semibold hover:shadow-glow-blue transition-all duration-300 hover:scale-105"
            >
              <RefreshCw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
              Try Again
            </button>

            <a
              href="/"
              className="flex items-center justify-center gap-3 px-8 py-4 bg-gray-700/50 text-gray-300 rounded-xl font-semibold hover:bg-gray-700 transition-all duration-300 hover:scale-105"
            >
              <Home className="w-5 h-5" />
              Back to Home
            </a>
          </div>

          {/* Support information */}
          <div className="mt-12 pt-8 border-t border-gray-700/50">
            <div className="text-center space-y-3">
              <p className="text-gray-400 text-sm">
                Need help? Our support team is here for you.
              </p>
              <a
                href="mailto:support@magicmirror.ai"
                className="inline-flex items-center gap-2 text-brand-cyan hover:text-brand-blue transition-colors text-sm font-medium"
              >
                <Mail className="w-4 h-4" />
                support@magicmirror.ai
              </a>
            </div>
          </div>
        </div>

        {/* Additional help text */}
        <p className="text-gray-500 text-center text-sm mt-6">
          This error has been automatically logged. Error ID: {error.digest || 'N/A'}
        </p>
      </div>
    </div>
  );
}
