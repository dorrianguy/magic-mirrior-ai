'use client'

/**
 * Capability Graph Viewer Component
 * Visual display of user's aesthetic capability graph with export options
 */

'use client'

import { useState } from 'react'
import {
  Camera,
  Palette,
  Glasses,
  Scissors,
  Sparkles,
  Download,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Maximize2,
  RotateCcw,
  Sun,
  Moon,
  Eye,
  Copy,
  CheckCircle,
  RefreshCw,
  Share2,
} from 'lucide-react'
import {
  CapabilityGraph,
  FaceGeometry,
} from '../types/features'

interface CapabilityGraphViewerProps {
  userId: string
  onExport?: (format: 'arKit' | 'mediaPipe' | 'openCV') => void
}

// Demo data
const DEMO_GRAPH: CapabilityGraph = {
  userId: 'demo_user',
  faceGeometry: {
    faceShape: 'oval',
    faceWidth: 145,
    faceLength: 195,
    jawlineAngle: 125,
    cheekboneProminence: 72,
    foreheadHeight: 65,
    chinProjection: 28,
    symmetryScore: 94,
    asymmetryAreas: ['slight left eyebrow raise'],
  },
  flattering: {
    bestAngles: [
      { pitch: -10, yaw: 15, description: 'Slight chin down, head turned 15° right' },
      { pitch: 0, yaw: 0, description: 'Straight on with good lighting' },
      { pitch: 5, yaw: -20, description: 'Chin slightly up, head turned 20° left' },
    ],
    harmonizingColors: [
      { category: 'warm', hexCodes: ['#D4A574', '#C08552', '#8B4513'], useCase: 'clothing' },
      { category: 'cool', hexCodes: ['#6B8E9F', '#4A7C8F', '#2F5F6F'], useCase: 'accessories' },
      { category: 'neutral', hexCodes: ['#F5F5DC', '#E8E4D9', '#D4CFC4'], useCase: 'makeup' },
    ],
    glassesStyles: [
      { shape: 'Round', fits: true, reason: 'Softens angular features and balances face width' },
      { shape: 'Aviator', fits: true, reason: 'Classic style that complements oval face' },
      { shape: 'Cat-eye', fits: true, reason: 'Adds definition and lifts the face' },
      { shape: 'Square', fits: false, reason: 'May create too much angular contrast' },
    ],
    hairStyles: [
      { length: 'medium', style: 'Layered waves', compatibility: 95, reason: 'Adds movement and frames face beautifully' },
      { length: 'long', style: 'Side-swept', compatibility: 88, reason: 'Elongates and adds elegance' },
      { length: 'short', style: 'Textured pixie', compatibility: 75, reason: 'Bold choice that highlights bone structure' },
    ],
    makeupFocus: [
      { feature: 'Eyes', technique: 'Soft smoky eye with warm tones', reason: 'Your eye shape allows for dramatic looks' },
      { feature: 'Cheekbones', technique: 'Soft bronzer on the hollows', reason: 'Your cheekbone prominence is a natural highlight' },
      { feature: 'Lips', technique: 'Warm nude with gloss', reason: 'Balances eye emphasis while staying harmonious' },
    ],
  },
  cautions: [
    { feature: 'Heavy contouring', reason: 'Your natural bone structure is already well-defined', alternatives: ['Light bronzing', 'Soft highlighting'] },
    { feature: 'Very angular frames', reason: 'May create harsh contrast with facial features', alternatives: ['Round frames', 'Soft rectangular shapes'] },
  ],
  exportFormats: {
    arKit: { type: 'arkit', version: '2.0' },
    mediaPipe: { type: 'mediapipe', version: '1.0' },
    openCV: { type: 'opencv', version: '4.0' },
  },
}

const FACE_SHAPE_ICONS = {
  oval: '🥚',
  round: '🔴',
  square: '⬜',
  heart: '💜',
  oblong: '📏',
  diamond: '💎',
}

export default function CapabilityGraphViewer({
  userId,
  onExport,
}: CapabilityGraphViewerProps) {
  const [graph, setGraph] = useState<CapabilityGraph>(DEMO_GRAPH)
  const [isLoading, setIsLoading] = useState(false)
  const [activeSection, setActiveSection] = useState<string | null>('angles')
  const [exportFormat, setExportFormat] = useState<'arKit' | 'mediaPipe' | 'openCV' | null>(null)
  const [copied, setCopied] = useState(false)

  const refreshGraph = async () => {
    setIsLoading(true)
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500))
    setGraph(DEMO_GRAPH)
    setIsLoading(false)
  }

  const handleExport = async (format: 'arKit' | 'mediaPipe' | 'openCV') => {
    setExportFormat(format)
    onExport?.(format)

    // Simulate export
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Create download
    const data = JSON.stringify(graph.exportFormats[format], null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `capability-graph-${format}.json`
    a.click()
    URL.revokeObjectURL(url)

    setExportFormat(null)
  }

  const toggleSection = (section: string) => {
    setActiveSection(activeSection === section ? null : section)
  }

  const copyGraphId = async () => {
    await navigator.clipboard.writeText(`graph_${userId}_${Date.now()}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="bg-gray-900 rounded-2xl overflow-hidden border border-gray-800">
      {/* Header */}
      <div className="bg-gradient-to-r from-violet-600 to-purple-600 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-lg">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Capability Graph</h2>
              <p className="text-sm text-white/80">What works for your unique features</p>
            </div>
          </div>

          <button
            onClick={refreshGraph}
            disabled={isLoading}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Face Geometry Summary */}
        <div className="bg-gradient-to-br from-violet-500/10 to-purple-500/10 rounded-xl p-4 border border-violet-500/20">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center text-3xl">
              {FACE_SHAPE_ICONS[graph.faceGeometry.faceShape]}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white capitalize">
                {graph.faceGeometry.faceShape} Face Shape
              </h3>
              <div className="flex items-center gap-2 mt-1">
                <div className="bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full text-xs">
                  {graph.faceGeometry.symmetryScore}% Symmetry
                </div>
                {graph.faceGeometry.asymmetryAreas.length > 0 && (
                  <div className="text-xs text-gray-400">
                    Minor: {graph.faceGeometry.asymmetryAreas[0]}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Measurements Grid */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-gray-800/50 rounded-lg p-2">
              <div className="text-lg font-bold text-white">{graph.faceGeometry.faceWidth}mm</div>
              <div className="text-xs text-gray-400">Width</div>
            </div>
            <div className="bg-gray-800/50 rounded-lg p-2">
              <div className="text-lg font-bold text-white">{graph.faceGeometry.faceLength}mm</div>
              <div className="text-xs text-gray-400">Length</div>
            </div>
            <div className="bg-gray-800/50 rounded-lg p-2">
              <div className="text-lg font-bold text-white">{graph.faceGeometry.jawlineAngle}°</div>
              <div className="text-xs text-gray-400">Jawline</div>
            </div>
          </div>
        </div>

        {/* Best Camera Angles */}
        <div className="bg-gray-800/50 rounded-xl overflow-hidden">
          <button
            onClick={() => toggleSection('angles')}
            className="w-full flex items-center justify-between p-4 hover:bg-gray-800/70 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Camera className="w-5 h-5 text-cyan-400" />
              <span className="font-medium text-white">Best Camera Angles</span>
            </div>
            {activeSection === 'angles' ? (
              <ChevronUp className="w-5 h-5 text-gray-400" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-400" />
            )}
          </button>

          {activeSection === 'angles' && (
            <div className="px-4 pb-4 space-y-2">
              {graph.flattering.bestAngles.map((angle, index) => (
                <div key={index} className="bg-gray-700/50 rounded-lg p-3 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-cyan-500/20 flex items-center justify-center">
                    <RotateCcw className="w-5 h-5 text-cyan-400" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm text-white">{angle.description}</div>
                    <div className="text-xs text-gray-400">
                      Pitch: {angle.pitch}° | Yaw: {angle.yaw}°
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Harmonizing Colors */}
        <div className="bg-gray-800/50 rounded-xl overflow-hidden">
          <button
            onClick={() => toggleSection('colors')}
            className="w-full flex items-center justify-between p-4 hover:bg-gray-800/70 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Palette className="w-5 h-5 text-pink-400" />
              <span className="font-medium text-white">Harmonizing Colors</span>
            </div>
            {activeSection === 'colors' ? (
              <ChevronUp className="w-5 h-5 text-gray-400" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-400" />
            )}
          </button>

          {activeSection === 'colors' && (
            <div className="px-4 pb-4 space-y-3">
              {graph.flattering.harmonizingColors.map((colorSet, index) => (
                <div key={index} className="bg-gray-700/50 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-300 capitalize">{colorSet.category} tones</span>
                    <span className="text-xs text-gray-400">For {colorSet.useCase}</span>
                  </div>
                  <div className="flex gap-2">
                    {colorSet.hexCodes.map((hex, i) => (
                      <div
                        key={i}
                        className="w-10 h-10 rounded-lg border border-gray-600"
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Glasses Styles */}
        <div className="bg-gray-800/50 rounded-xl overflow-hidden">
          <button
            onClick={() => toggleSection('glasses')}
            className="w-full flex items-center justify-between p-4 hover:bg-gray-800/70 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Glasses className="w-5 h-5 text-blue-400" />
              <span className="font-medium text-white">Glasses Styles</span>
            </div>
            {activeSection === 'glasses' ? (
              <ChevronUp className="w-5 h-5 text-gray-400" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-400" />
            )}
          </button>

          {activeSection === 'glasses' && (
            <div className="px-4 pb-4 space-y-2">
              {graph.flattering.glassesStyles.map((style, index) => (
                <div
                  key={index}
                  className={`rounded-lg p-3 flex items-center gap-3 ${
                    style.fits ? 'bg-green-500/10 border border-green-500/30' : 'bg-gray-700/50'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    style.fits ? 'bg-green-500/20' : 'bg-gray-600'
                  }`}>
                    {style.fits ? (
                      <CheckCircle className="w-4 h-4 text-green-400" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className={`text-sm font-medium ${style.fits ? 'text-green-300' : 'text-gray-400'}`}>
                      {style.shape}
                    </div>
                    <div className="text-xs text-gray-400">{style.reason}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Hair Styles */}
        <div className="bg-gray-800/50 rounded-xl overflow-hidden">
          <button
            onClick={() => toggleSection('hair')}
            className="w-full flex items-center justify-between p-4 hover:bg-gray-800/70 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Scissors className="w-5 h-5 text-orange-400" />
              <span className="font-medium text-white">Hair Styles</span>
            </div>
            {activeSection === 'hair' ? (
              <ChevronUp className="w-5 h-5 text-gray-400" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-400" />
            )}
          </button>

          {activeSection === 'hair' && (
            <div className="px-4 pb-4 space-y-2">
              {graph.flattering.hairStyles.map((style, index) => (
                <div key={index} className="bg-gray-700/50 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-white font-medium">{style.style}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      style.compatibility >= 90 ? 'bg-green-500/20 text-green-400' :
                      style.compatibility >= 75 ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-gray-600 text-gray-300'
                    }`}>
                      {style.compatibility}% match
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <span className="capitalize">{style.length}</span>
                    <span>•</span>
                    <span>{style.reason}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Makeup Focus */}
        <div className="bg-gray-800/50 rounded-xl overflow-hidden">
          <button
            onClick={() => toggleSection('makeup')}
            className="w-full flex items-center justify-between p-4 hover:bg-gray-800/70 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-purple-400" />
              <span className="font-medium text-white">Makeup Focus</span>
            </div>
            {activeSection === 'makeup' ? (
              <ChevronUp className="w-5 h-5 text-gray-400" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-400" />
            )}
          </button>

          {activeSection === 'makeup' && (
            <div className="px-4 pb-4 space-y-2">
              {graph.flattering.makeupFocus.map((focus, index) => (
                <div key={index} className="bg-gray-700/50 rounded-lg p-3">
                  <div className="text-sm font-medium text-purple-300 mb-1">{focus.feature}</div>
                  <div className="text-sm text-white mb-1">{focus.technique}</div>
                  <div className="text-xs text-gray-400">{focus.reason}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cautions */}
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle className="w-5 h-5 text-yellow-400" />
            <span className="font-medium text-yellow-300">Things to Be Mindful Of</span>
          </div>
          <div className="space-y-3">
            {graph.cautions.map((caution, index) => (
              <div key={index} className="bg-gray-800/50 rounded-lg p-3">
                <div className="text-sm text-yellow-200 font-medium mb-1">{caution.feature}</div>
                <div className="text-xs text-gray-400 mb-2">{caution.reason}</div>
                <div className="flex flex-wrap gap-1">
                  <span className="text-xs text-gray-500">Try instead:</span>
                  {caution.alternatives.map((alt, i) => (
                    <span key={i} className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">
                      {alt}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Export Options */}
        <div className="bg-gray-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Share2 className="w-5 h-5 text-violet-400" />
              <span className="font-medium text-white">Export for Apps</span>
            </div>
            <button
              onClick={copyGraphId}
              className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-300"
            >
              {copied ? <CheckCircle className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
              Copy Graph ID
            </button>
          </div>

          <p className="text-sm text-gray-400 mb-4">
            Export your capability graph for use with 3rd party apps (hair try-on, makeup, glasses).
            One scan works everywhere.
          </p>

          <div className="grid grid-cols-3 gap-2">
            {(['arKit', 'mediaPipe', 'openCV'] as const).map(format => (
              <button
                key={format}
                onClick={() => handleExport(format)}
                disabled={exportFormat !== null}
                className={`py-3 px-2 rounded-lg border text-sm font-medium transition-all ${
                  exportFormat === format
                    ? 'bg-violet-500 border-violet-500 text-white'
                    : 'bg-gray-700/50 border-gray-600 text-gray-300 hover:bg-gray-700 hover:border-gray-500'
                } disabled:opacity-50`}
              >
                {exportFormat === format ? (
                  <RefreshCw className="w-4 h-4 mx-auto animate-spin" />
                ) : (
                  <div>
                    <Download className="w-4 h-4 mx-auto mb-1" />
                    <span className="block">
                      {format === 'arKit' && 'ARKit'}
                      {format === 'mediaPipe' && 'MediaPipe'}
                      {format === 'openCV' && 'OpenCV'}
                    </span>
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-gray-800/50 px-4 py-3 border-t border-gray-700">
        <p className="text-xs text-gray-500 text-center">
          Analysis based on facial geometry. Recommendations are suggestions, not rules.
        </p>
      </div>
    </div>
  )
}
