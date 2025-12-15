'use client'

import React from 'react';
import Link from 'next/link';
import { Search, Home, ArrowLeft, Sparkles } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4 overflow-hidden">
      {/* Animated background effects */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-cyan/10 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-brand-purple/10 rounded-full blur-3xl animate-float-slow" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-brand-blue/5 rounded-full blur-3xl animate-pulse-glow" />
      </div>

      <div className="max-w-4xl w-full relative">
        {/* Main 404 card */}
        <div className="relative bg-gray-800/50 backdrop-blur-xl border border-gray-700/50 rounded-3xl p-12 md:p-16 shadow-glow-blue">
          {/* Decorative gradient border effect */}
          <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-brand-cyan/20 via-brand-blue/20 to-brand-purple/20 -z-10 blur-xl animate-gradient" />

          {/* Large 404 number with glass effect */}
          <div className="text-center mb-8">
            <div className="relative inline-block">
              {/* Glow effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-brand-cyan via-brand-blue to-brand-purple blur-3xl opacity-40" />

              {/* 404 Text */}
              <h1 className="relative text-9xl md:text-[200px] font-bold bg-gradient-to-r from-brand-cyan via-brand-blue to-brand-purple bg-clip-text text-transparent animate-gradient leading-none">
                404
              </h1>

              {/* Sparkle decorations */}
              <div className="absolute -top-4 -right-4">
                <Sparkles className="w-8 h-8 text-brand-cyan animate-pulse" />
              </div>
              <div className="absolute -bottom-4 -left-4">
                <Sparkles className="w-6 h-6 text-brand-purple animate-pulse" style={{ animationDelay: '0.5s' }} />
              </div>
            </div>
          </div>

          {/* Error title */}
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-4 text-gray-100">
            Page Not Found
          </h2>

          {/* Error description */}
          <p className="text-gray-300 text-center text-lg mb-4 max-w-2xl mx-auto">
            The page you're looking for seems to have vanished into thin air.
            It might have been moved, deleted, or perhaps it never existed.
          </p>

          <p className="text-gray-400 text-center mb-12 max-w-xl mx-auto">
            Don't worry though - let's get you back on track to discover your perfect transformation.
          </p>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
            <Link
              href="/"
              className="group relative flex items-center justify-center gap-3 px-8 py-4 bg-gradient-to-r from-brand-cyan to-brand-blue text-white rounded-xl font-semibold hover:shadow-glow-blue transition-all duration-300 hover:scale-105"
            >
              <Home className="w-5 h-5" />
              Back to Home
            </Link>

            <button
              onClick={() => window.history.back()}
              className="flex items-center justify-center gap-3 px-8 py-4 bg-gray-700/50 text-gray-300 rounded-xl font-semibold hover:bg-gray-700 transition-all duration-300 hover:scale-105"
            >
              <ArrowLeft className="w-5 h-5" />
              Go Back
            </button>
          </div>

          {/* Popular links section */}
          <div className="border-t border-gray-700/50 pt-8">
            <div className="flex items-center justify-center gap-2 mb-6">
              <Search className="w-5 h-5 text-brand-cyan" />
              <h3 className="text-lg font-semibold text-gray-300">
                Explore Popular Pages
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-w-3xl mx-auto">
              <Link
                href="/dashboard"
                className="group p-4 bg-gray-700/30 hover:bg-gray-700/50 rounded-xl border border-gray-700/50 hover:border-brand-cyan/50 transition-all duration-300"
              >
                <h4 className="font-semibold text-gray-200 group-hover:text-brand-cyan transition-colors mb-1">
                  Dashboard
                </h4>
                <p className="text-sm text-gray-400">
                  View your transformations
                </p>
              </Link>

              <Link
                href="/upload"
                className="group p-4 bg-gray-700/30 hover:bg-gray-700/50 rounded-xl border border-gray-700/50 hover:border-brand-cyan/50 transition-all duration-300"
              >
                <h4 className="font-semibold text-gray-200 group-hover:text-brand-cyan transition-colors mb-1">
                  Upload Photo
                </h4>
                <p className="text-sm text-gray-400">
                  Start a new transformation
                </p>
              </Link>

              <Link
                href="/pricing"
                className="group p-4 bg-gray-700/30 hover:bg-gray-700/50 rounded-xl border border-gray-700/50 hover:border-brand-cyan/50 transition-all duration-300"
              >
                <h4 className="font-semibold text-gray-200 group-hover:text-brand-cyan transition-colors mb-1">
                  Pricing
                </h4>
                <p className="text-sm text-gray-400">
                  View our plans
                </p>
              </Link>

              <Link
                href="/features"
                className="group p-4 bg-gray-700/30 hover:bg-gray-700/50 rounded-xl border border-gray-700/50 hover:border-brand-cyan/50 transition-all duration-300"
              >
                <h4 className="font-semibold text-gray-200 group-hover:text-brand-cyan transition-colors mb-1">
                  Features
                </h4>
                <p className="text-sm text-gray-400">
                  Discover what we offer
                </p>
              </Link>

              <Link
                href="/about"
                className="group p-4 bg-gray-700/30 hover:bg-gray-700/50 rounded-xl border border-gray-700/50 hover:border-brand-cyan/50 transition-all duration-300"
              >
                <h4 className="font-semibold text-gray-200 group-hover:text-brand-cyan transition-colors mb-1">
                  About Us
                </h4>
                <p className="text-sm text-gray-400">
                  Learn our story
                </p>
              </Link>

              <Link
                href="/contact"
                className="group p-4 bg-gray-700/30 hover:bg-gray-700/50 rounded-xl border border-gray-700/50 hover:border-brand-cyan/50 transition-all duration-300"
              >
                <h4 className="font-semibold text-gray-200 group-hover:text-brand-cyan transition-colors mb-1">
                  Contact
                </h4>
                <p className="text-sm text-gray-400">
                  Get in touch
                </p>
              </Link>
            </div>
          </div>
        </div>

        {/* Help text */}
        <p className="text-gray-500 text-center text-sm mt-6">
          Still can't find what you're looking for? <Link href="/contact" className="text-brand-cyan hover:text-brand-blue transition-colors">Contact our support team</Link>
        </p>
      </div>
    </div>
  );
}
