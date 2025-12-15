'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Eye, X, ExternalLink, Info } from 'lucide-react'

export default function DemoBadge() {
  const [isExpanded, setIsExpanded] = useState(false)

  const handleExitDemo = () => {
    sessionStorage.removeItem('demo_authorized')
    window.location.href = '/'
  }

  return (
    <>
      {/* Floating Badge */}
      <div className="fixed top-4 left-4 z-50">
        <div
          className={`glass-card transition-all duration-300 ${
            isExpanded ? 'p-4 w-80' : 'p-3'
          }`}
        >
          {!isExpanded ? (
            <button
              onClick={() => setIsExpanded(true)}
              className="flex items-center gap-2 text-cyan-400 hover:text-cyan-300 transition"
            >
              <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <Eye className="w-4 h-4" />
              <span className="text-sm font-semibold">Demo Mode</span>
            </button>
          ) : (
            <div className="space-y-3">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                    <Eye className="w-4 h-4 text-cyan-400" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">Demo Mode Active</div>
                    <div className="text-xs text-white/60">Investor Presentation</div>
                  </div>
                </div>
                <button
                  onClick={() => setIsExpanded(false)}
                  className="p-1 hover:bg-white/10 rounded transition"
                >
                  <X className="w-4 h-4 text-white/60" />
                </button>
              </div>

              {/* Info */}
              <div className="flex items-start gap-2 p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
                <Info className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-white/70">
                  You're viewing a demonstration with sample data. All features are functional but data is simulated.
                </p>
              </div>

              {/* Actions */}
              <div className="space-y-2">
                <button
                  onClick={handleExitDemo}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition"
                >
                  <ExternalLink className="w-4 h-4" />
                  Exit to Real App
                </button>
                <Link
                  href="/demo"
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 text-sm font-medium transition"
                >
                  Back to Demo Home
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
