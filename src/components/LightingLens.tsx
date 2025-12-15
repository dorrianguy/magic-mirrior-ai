'use client'

import { useState } from 'react'
import {
  Sun,
  Moon,
  Lightbulb,
  MonitorSpeaker,
  Lamp,
  Zap,
  Camera,
  Users,
  Maximize2,
  Minimize2,
  Info,
} from 'lucide-react'
import type {
  LightingPreset,
  LightingConfig,
  LIGHTING_PRESETS,
} from '../types/features'

// Import the actual LIGHTING_PRESETS constant
import { LIGHTING_PRESETS as presets } from '../types/features'

interface LightingLensProps {
  baseImageUrl?: string
  onLightingChange?: (preset: LightingPreset, config: LightingConfig) => void
  className?: string
}

// Icon mapping for each preset
const PRESET_ICONS: Record<LightingPreset, React.ComponentType<any>> = {
  bathroom_mirror: Lightbulb,
  daylight_outdoor: Sun,
  office_fluorescent: MonitorSpeaker,
  evening_warm: Lamp,
  studio_soft: Camera,
  nightclub_dramatic: Zap,
  video_call: Users,
}

export default function LightingLens({
  baseImageUrl,
  onLightingChange,
  className = '',
}: LightingLensProps) {
  const [selectedPreset, setSelectedPreset] = useState<LightingPreset>('daylight_outdoor')
  const [customTemp, setCustomTemp] = useState(5500)
  const [comparisonMode, setComparisonMode] = useState(false)
  const [selectedComparisons, setSelectedComparisons] = useState<LightingPreset[]>([
    'daylight_outdoor',
    'bathroom_mirror',
  ])

  const currentConfig = presets[selectedPreset]

  const handlePresetClick = (preset: LightingPreset) => {
    setSelectedPreset(preset)
    const config = presets[preset]
    setCustomTemp(config.colorTemperature)
    onLightingChange?.(preset, config)
  }

  const handleTempChange = (value: number) => {
    setCustomTemp(value)
    // Create custom config based on current preset but with new temperature
    const customConfig = {
      ...currentConfig,
      colorTemperature: value,
    }
    onLightingChange?.(selectedPreset, customConfig)
  }

  const toggleComparison = (preset: LightingPreset) => {
    if (selectedComparisons.includes(preset)) {
      setSelectedComparisons(selectedComparisons.filter((p) => p !== preset))
    } else if (selectedComparisons.length < 4) {
      setSelectedComparisons([...selectedComparisons, preset])
    }
  }

  const getTempColor = (temp: number) => {
    if (temp < 3000) return 'from-orange-500 to-yellow-400'
    if (temp < 4500) return 'from-yellow-400 to-yellow-200'
    if (temp < 5500) return 'from-yellow-200 to-white'
    return 'from-white to-blue-200'
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header with info */}
      <div className="glass-card p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center flex-shrink-0">
            <Sun className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-white mb-2">Context-Aware Lighting Lens</h2>
            <p className="text-white/70 leading-relaxed">
              See your transformation under real-world lighting conditions. Different environments
              reveal different aspects of aesthetic changes. This helps you understand how you&apos;ll
              look in everyday situations, not just perfect studio lighting.
            </p>
          </div>
          <button
            onClick={() => setComparisonMode(!comparisonMode)}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition text-white/70 hover:text-white"
          >
            {comparisonMode ? (
              <Minimize2 className="w-5 h-5" />
            ) : (
              <Maximize2 className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Preset selector */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-cyan-400" />
          Lighting Presets
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {Object.entries(presets).map(([key, config]) => {
            const Icon = PRESET_ICONS[key as LightingPreset]
            const isSelected = selectedPreset === key
            const isComparisonActive = comparisonMode && selectedComparisons.includes(key as LightingPreset)

            return (
              <button
                key={key}
                onClick={() => {
                  if (comparisonMode) {
                    toggleComparison(key as LightingPreset)
                  } else {
                    handlePresetClick(key as LightingPreset)
                  }
                }}
                className={`
                  relative p-4 rounded-xl border-2 transition-all group
                  ${
                    isSelected && !comparisonMode
                      ? 'bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border-cyan-500'
                      : isComparisonActive
                      ? 'bg-gradient-to-br from-purple-500/20 to-pink-600/20 border-purple-500'
                      : 'bg-white/5 border-white/10 hover:border-white/30'
                  }
                `}
              >
                <div className="flex flex-col items-center gap-2">
                  <div
                    className={`
                    w-10 h-10 rounded-lg flex items-center justify-center transition
                    ${
                      isSelected && !comparisonMode
                        ? 'bg-gradient-to-br from-cyan-500 to-blue-600'
                        : isComparisonActive
                        ? 'bg-gradient-to-br from-purple-500 to-pink-600'
                        : 'bg-white/10 group-hover:bg-white/20'
                    }
                  `}
                  >
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-medium text-white">{config.name}</p>
                    <p className="text-xs text-white/50">{config.colorTemperature}K</p>
                  </div>
                </div>

                {/* Comparison badge */}
                {comparisonMode && isComparisonActive && (
                  <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center">
                    <span className="text-xs text-white font-bold">
                      {selectedComparisons.indexOf(key as LightingPreset) + 1}
                    </span>
                  </div>
                )}
              </button>
            )
          })}
        </div>

        {comparisonMode && (
          <div className="mt-4 p-3 rounded-lg bg-purple-500/10 border border-purple-500/30">
            <p className="text-sm text-white/70">
              <Info className="w-4 h-4 inline mr-1" />
              Comparison mode: Select 2-4 lighting conditions to compare side-by-side
              ({selectedComparisons.length}/4 selected)
            </p>
          </div>
        )}
      </div>

      {/* Current lighting details */}
      {!comparisonMode && (
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">{currentConfig.name}</h3>

          <div className="space-y-4">
            <p className="text-white/70">{currentConfig.description}</p>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <p className="text-xs text-white/50 uppercase tracking-wide">Temperature</p>
                <p className="text-lg font-semibold text-white">{currentConfig.colorTemperature}K</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-white/50 uppercase tracking-wide">Intensity</p>
                <p className="text-lg font-semibold text-white">{currentConfig.intensity}%</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-white/50 uppercase tracking-wide">Direction</p>
                <p className="text-lg font-semibold text-white capitalize">
                  {currentConfig.direction}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-white/50 uppercase tracking-wide">Shadows</p>
                <p className="text-lg font-semibold text-white capitalize">
                  {currentConfig.shadows}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom temperature slider */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Sun className="w-5 h-5 text-cyan-400" />
          Custom Color Temperature
        </h3>

        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-white/70">Warm (2700K)</span>
            <span className="text-lg font-bold text-white">{customTemp}K</span>
            <span className="text-white/70">Cool (6500K)</span>
          </div>

          <div className="relative">
            {/* Gradient track */}
            <div
              className={`absolute inset-0 rounded-full bg-gradient-to-r ${getTempColor(
                customTemp
              )} opacity-30`}
              style={{ height: '8px', top: '50%', transform: 'translateY(-50%)' }}
            />

            {/* Slider */}
            <input
              type="range"
              min="2700"
              max="6500"
              step="100"
              value={customTemp}
              onChange={(e) => handleTempChange(Number(e.target.value))}
              className="w-full h-2 bg-transparent rounded-lg appearance-none cursor-pointer relative z-10"
              style={{
                WebkitAppearance: 'none',
              }}
            />
          </div>

          <div className="flex items-center gap-2 text-xs text-white/50">
            <Info className="w-4 h-4" />
            <p>Adjust the color temperature to simulate different lighting environments</p>
          </div>
        </div>

        <style jsx>{`
          input[type='range']::-webkit-slider-thumb {
            appearance: none;
            width: 20px;
            height: 20px;
            border-radius: 50%;
            background: linear-gradient(135deg, #06b6d4, #3b82f6);
            cursor: pointer;
            border: 3px solid rgba(255, 255, 255, 0.2);
            box-shadow: 0 0 10px rgba(59, 130, 246, 0.5);
          }

          input[type='range']::-moz-range-thumb {
            width: 20px;
            height: 20px;
            border-radius: 50%;
            background: linear-gradient(135deg, #06b6d4, #3b82f6);
            cursor: pointer;
            border: 3px solid rgba(255, 255, 255, 0.2);
            box-shadow: 0 0 10px rgba(59, 130, 246, 0.5);
          }
        `}</style>
      </div>

      {/* Preview area */}
      {comparisonMode && selectedComparisons.length >= 2 ? (
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">
            Lighting Comparison ({selectedComparisons.length} conditions)
          </h3>

          <div
            className={`grid gap-4 ${
              selectedComparisons.length === 2
                ? 'grid-cols-2'
                : selectedComparisons.length === 3
                ? 'grid-cols-3'
                : 'grid-cols-2 lg:grid-cols-4'
            }`}
          >
            {selectedComparisons.map((preset) => {
              const config = presets[preset]
              const Icon = PRESET_ICONS[preset]

              return (
                <div key={preset} className="space-y-3">
                  <div className="relative aspect-[3/4] rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 overflow-hidden border border-white/10">
                    {baseImageUrl ? (
                      <img
                        src={baseImageUrl}
                        alt={config.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Icon className="w-12 h-12 text-white/20" />
                      </div>
                    )}

                    {/* Lighting overlay simulation */}
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          config.colorTemperature < 3500
                            ? 'radial-gradient(circle, rgba(255,179,71,0.2) 0%, transparent 70%)'
                            : config.colorTemperature > 5500
                            ? 'radial-gradient(circle, rgba(135,206,250,0.15) 0%, transparent 70%)'
                            : 'none',
                      }}
                    />

                    {/* Badge */}
                    <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-black/60 backdrop-blur-sm">
                      <p className="text-xs text-white font-medium">{config.name}</p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-white/50">Temperature</span>
                      <span className="text-white font-medium">{config.colorTemperature}K</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-white/50">Intensity</span>
                      <span className="text-white font-medium">{config.intensity}%</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Preview</h3>

          <div className="relative aspect-[3/4] max-w-md mx-auto rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 overflow-hidden border border-white/10">
            {baseImageUrl ? (
              <img
                src={baseImageUrl}
                alt="Transformation preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                <Camera className="w-16 h-16 text-white/20" />
                <p className="text-white/40 text-sm">Upload an image to see lighting effects</p>
              </div>
            )}

            {/* Lighting overlay simulation */}
            {baseImageUrl && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    currentConfig.colorTemperature < 3500
                      ? 'radial-gradient(circle, rgba(255,179,71,0.2) 0%, transparent 70%)'
                      : currentConfig.colorTemperature > 5500
                      ? 'radial-gradient(circle, rgba(135,206,250,0.15) 0%, transparent 70%)'
                      : 'none',
                }}
              />
            )}

            {/* Info overlay */}
            <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                  {(() => {
                    const Icon = PRESET_ICONS[selectedPreset]
                    return <Icon className="w-5 h-5 text-white" />
                  })()}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{currentConfig.name}</p>
                  <p className="text-xs text-white/60">
                    {currentConfig.colorTemperature}K • {currentConfig.intensity}% intensity
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Why lighting matters */}
      <div className="glass-card p-6 border-l-4 border-cyan-500">
        <div className="flex items-start gap-4">
          <Info className="w-6 h-6 text-cyan-400 flex-shrink-0 mt-1" />
          <div>
            <h3 className="text-lg font-semibold text-white mb-2">Why Lighting Context Matters</h3>
            <p className="text-white/70 leading-relaxed mb-3">
              Aesthetic changes can appear dramatically different under various lighting conditions.
              What looks perfect in soft studio lighting might reveal unexpected shadows or highlights
              in harsh bathroom lighting or natural daylight.
            </p>
            <p className="text-white/70 leading-relaxed">
              By previewing your transformation under real-world lighting scenarios, you get an honest
              visualization of how you&apos;ll look in everyday situations—from video calls to nights out,
              from morning bathroom mirrors to outdoor activities.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
