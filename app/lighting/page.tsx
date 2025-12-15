'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Sun, Info } from 'lucide-react'
import { LightingLens } from '@/src/components'

export default function LightingPage() {
  const [baseImage, setBaseImage] = useState<string | null>(null)

  const handleLightingChange = (preset: any, config: any) => {
    console.log('Lighting changed:', preset, config)
  }

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-card border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 text-white/70 hover:text-white transition"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Dashboard</span>
            </Link>

            <div className="flex items-center gap-2">
              <Sun className="w-6 h-6 text-cyan-400" />
              <span className="text-xl font-bold gradient-text">Lighting Lens</span>
            </div>

            <div className="w-32" />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Title */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-3">Context-Aware Lighting</h1>
          <p className="text-white/60 max-w-2xl mx-auto">
            See your transformation under real-world lighting conditions. Different environments
            reveal different aspects of your aesthetic changes.
          </p>
        </div>

        {/* Info Banner */}
        <div className="glass-card p-4 border-l-4 border-cyan-500 mb-6">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-white font-medium mb-1">About Lighting Lens</h3>
              <p className="text-white/80 text-sm">
                Preview your transformation under different lighting conditions like bathroom mirrors,
                daylight, office fluorescent, evening warm, studio soft, and nightclub dramatic lighting.
                This helps you understand how you'll look in everyday situations.
              </p>
            </div>
          </div>
        </div>

        {/* Component */}
        <LightingLens
          baseImageUrl={baseImage || undefined}
          onLightingChange={handleLightingChange}
        />

        {/* How to Use */}
        <div className="mt-8 glass-card p-6">
          <h3 className="text-xl font-bold text-white mb-4">How to Use Lighting Lens</h3>

          <div className="space-y-4">
            <div>
              <h4 className="text-white font-medium mb-2">1. Upload Your Photo</h4>
              <p className="text-white/70 text-sm">
                Upload a transformation result or your current photo to see how different lighting
                affects your appearance.
              </p>
            </div>

            <div>
              <h4 className="text-white font-medium mb-2">2. Choose Lighting Presets</h4>
              <p className="text-white/70 text-sm">
                Select from common real-world lighting scenarios. Each preset adjusts color temperature,
                intensity, direction, and shadow characteristics.
              </p>
            </div>

            <div>
              <h4 className="text-white font-medium mb-2">3. Compare Side-by-Side</h4>
              <p className="text-white/70 text-sm">
                Use comparison mode to view multiple lighting conditions simultaneously. This helps
                you see exactly how your transformation holds up in different environments.
              </p>
            </div>

            <div>
              <h4 className="text-white font-medium mb-2">4. Fine-Tune Color Temperature</h4>
              <p className="text-white/70 text-sm">
                Adjust the custom color temperature slider to simulate any lighting environment
                from warm (2700K) to cool (6500K).
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
