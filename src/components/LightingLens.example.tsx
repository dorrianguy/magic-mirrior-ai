/**
 * EXAMPLE USAGE: LightingLens Component
 *
 * This file demonstrates how to use the LightingLens component
 * in your Magic Mirror AI application.
 */

'use client'

import { useState } from 'react'
import LightingLens from './LightingLens'
import type { LightingPreset, LightingConfig } from '../types/features'

export default function LightingLensExample() {
  const [selectedLighting, setSelectedLighting] = useState<{
    preset: LightingPreset
    config: LightingConfig
  } | null>(null)

  const handleLightingChange = (preset: LightingPreset, config: LightingConfig) => {
    console.log('Lighting changed:', { preset, config })
    setSelectedLighting({ preset, config })

    // Here you would typically:
    // 1. Send the lighting config to your AI service
    // 2. Apply lighting effects to the transformation
    // 3. Update the preview image
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-2">
          Lighting Lens Demo
        </h1>
        <p className="text-white/60 mb-8">
          Example implementation of the Context-Aware Lighting Lens component
        </p>

        {/* Component usage */}
        <LightingLens
          baseImageUrl="/path/to/transformation/image.jpg"
          onLightingChange={handleLightingChange}
          className="mb-8"
        />

        {/* Debug output */}
        {selectedLighting && (
          <div className="glass-card p-6">
            <h2 className="text-xl font-bold text-white mb-4">
              Current Selection (Debug)
            </h2>
            <pre className="text-xs text-white/70 overflow-auto">
              {JSON.stringify(selectedLighting, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * INTEGRATION EXAMPLES:
 *
 * 1. Basic Usage:
 * ```tsx
 * import LightingLens from '@/components/LightingLens'
 *
 * function TransformationPage() {
 *   return (
 *     <LightingLens
 *       baseImageUrl={userImage}
 *       onLightingChange={(preset, config) => {
 *         applyLightingEffect(preset, config)
 *       }}
 *     />
 *   )
 * }
 * ```
 *
 * 2. With AI Integration:
 * ```tsx
 * const handleLightingChange = async (preset, config) => {
 *   // Send to your AI service
 *   const result = await fetch('/api/transform/lighting', {
 *     method: 'POST',
 *     body: JSON.stringify({
 *       imageUrl: baseImageUrl,
 *       lightingPreset: preset,
 *       lightingConfig: config
 *     })
 *   })
 *
 *   const { transformedImage } = await result.json()
 *   setPreviewImage(transformedImage)
 * }
 * ```
 *
 * 3. With State Management (Zustand):
 * ```tsx
 * import { useTransformStore } from '@/store/transform'
 *
 * function LightingControl() {
 *   const { setLighting } = useTransformStore()
 *
 *   return (
 *     <LightingLens
 *       baseImageUrl={baseImage}
 *       onLightingChange={(preset, config) => {
 *         setLighting({ preset, config })
 *       }}
 *     />
 *   )
 * }
 * ```
 *
 * 4. Comparison Mode Example:
 * ```tsx
 * // Users can toggle comparison mode to see 2-4 lighting
 * // conditions side-by-side. The component handles this
 * // internally - no additional code needed!
 *
 * // Just click the expand icon in the header to enter
 * // comparison mode, then select multiple presets.
 * ```
 */
