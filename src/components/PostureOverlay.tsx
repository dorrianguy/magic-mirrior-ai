'use client'

/**
 * Posture Overlay Component
 * Live camera overlay showing spine, shoulder, head alignment with coaching cues
 */

'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import {
  User,
  Camera,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  CheckCircle,
  Target,
  Zap,
  Activity,
  ArrowUp,
  ArrowDown,
  RotateCcw,
} from 'lucide-react'
import {
  PostureAnalysis,
  PosturePoint,
} from '../types/features'

interface PostureOverlayProps {
  sourceImageUrl?: string
  transformedImageUrl?: string
  onAnalysisComplete?: (analysis: PostureAnalysis) => void
  isLiveMode?: boolean
}

const POSTURE_POINT_LABELS: Record<PosturePoint, string> = {
  head_tilt: 'Head Tilt',
  chin_alignment: 'Chin Alignment',
  shoulder_level: 'Shoulder Level',
  shoulder_rotation: 'Shoulder Rotation',
  spine_curve: 'Spine Curve',
  hip_alignment: 'Hip Alignment',
  weight_distribution: 'Weight Distribution',
}

const STATUS_COLORS = {
  optimal: { bg: 'bg-green-500', text: 'text-green-400', line: '#22c55e' },
  slight_adjustment: { bg: 'bg-yellow-500', text: 'text-yellow-400', line: '#eab308' },
  needs_correction: { bg: 'bg-red-500', text: 'text-red-400', line: '#ef4444' },
}

const POSTURE_SUGGESTIONS: Record<PosturePoint, Record<string, string>> = {
  head_tilt: {
    left: 'Tilt head slightly right',
    right: 'Tilt head slightly left',
    forward: 'Pull chin back gently',
    back: 'Bring head forward slightly',
  },
  chin_alignment: {
    down: 'Lift chin slightly',
    up: 'Lower chin to neutral',
    forward: 'Tuck chin gently',
  },
  shoulder_level: {
    left_high: 'Lower left shoulder',
    right_high: 'Lower right shoulder',
    both_raised: 'Relax shoulders down',
  },
  shoulder_rotation: {
    forward: 'Roll shoulders back',
    back: 'Bring shoulders slightly forward',
  },
  spine_curve: {
    curved: 'Straighten spine',
    too_straight: 'Allow natural curve',
    leaning: 'Center your spine',
  },
  hip_alignment: {
    tilted: 'Level your hips',
    rotated: 'Square your hips forward',
  },
  weight_distribution: {
    left: 'Shift weight to center',
    right: 'Shift weight to center',
    forward: 'Rock back to heels',
    back: 'Shift forward slightly',
  },
}

// Demo analysis data for visualization
const DEMO_ANALYSIS: PostureAnalysis = {
  overall: 'good',
  score: 78,
  points: [
    {
      point: 'head_tilt',
      status: 'optimal',
      currentAngle: 2,
      optimalAngle: 0,
      suggestion: 'Head alignment is excellent',
    },
    {
      point: 'chin_alignment',
      status: 'slight_adjustment',
      currentAngle: 8,
      optimalAngle: 0,
      suggestion: 'Lift chin slightly for better presence',
    },
    {
      point: 'shoulder_level',
      status: 'optimal',
      currentAngle: 1,
      optimalAngle: 0,
      suggestion: 'Shoulders are level',
    },
    {
      point: 'shoulder_rotation',
      status: 'needs_correction',
      currentAngle: 15,
      optimalAngle: 0,
      suggestion: 'Roll shoulders back gently',
    },
    {
      point: 'spine_curve',
      status: 'slight_adjustment',
      currentAngle: 5,
      optimalAngle: 0,
      suggestion: 'Engage core to straighten spine',
    },
    {
      point: 'hip_alignment',
      status: 'optimal',
      currentAngle: 0,
      optimalAngle: 0,
      suggestion: 'Hips are well aligned',
    },
    {
      point: 'weight_distribution',
      status: 'optimal',
      currentAngle: 0,
      optimalAngle: 0,
      suggestion: 'Weight is balanced',
    },
  ],
  overlayLines: [
    { startX: 50, startY: 10, endX: 50, endY: 15, color: '#22c55e', label: 'Head' },
    { startX: 50, startY: 15, endX: 50, endY: 20, color: '#eab308', label: 'Chin' },
    { startX: 35, startY: 25, endX: 65, endY: 25, color: '#22c55e', label: 'Shoulders' },
    { startX: 50, startY: 25, endX: 50, endY: 50, color: '#eab308', label: 'Spine' },
    { startX: 40, startY: 50, endX: 60, endY: 50, color: '#22c55e', label: 'Hips' },
  ],
}

export default function PostureOverlay({
  sourceImageUrl,
  transformedImageUrl,
  onAnalysisComplete,
  isLiveMode = false,
}: PostureOverlayProps) {
  const [analysis, setAnalysis] = useState<PostureAnalysis | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [showOverlay, setShowOverlay] = useState(true)
  const [showDetails, setShowDetails] = useState(false)
  const [selectedPosture, setSelectedPosture] = useState<'slouched' | 'neutral' | 'confident'>('neutral')
  const [cameraActive, setCameraActive] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Simulate posture analysis
  const analyzePosture = useCallback(async () => {
    setIsAnalyzing(true)

    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1500))

    // Use demo data for now
    setAnalysis(DEMO_ANALYSIS)
    onAnalysisComplete?.(DEMO_ANALYSIS)
    setIsAnalyzing(false)
  }, [onAnalysisComplete])

  // Start camera for live mode
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 },
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        setCameraActive(true)
      }
    } catch (err) {
      console.error('Camera access denied:', err)
    }
  }

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream
      stream.getTracks().forEach(track => track.stop())
      setCameraActive(false)
    }
  }

  // Analyze on image change
  useEffect(() => {
    if (sourceImageUrl && !isLiveMode) {
      analyzePosture()
    }
  }, [sourceImageUrl, isLiveMode, analyzePosture])

  // Live mode continuous analysis
  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isLiveMode && cameraActive) {
      interval = setInterval(analyzePosture, 2000)
    }
    return () => clearInterval(interval)
  }, [isLiveMode, cameraActive, analyzePosture])

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-400'
    if (score >= 60) return 'text-yellow-400'
    return 'text-red-400'
  }

  const getOverallBadge = (overall: PostureAnalysis['overall']) => {
    const badges = {
      excellent: { color: 'bg-green-500/20 text-green-400 border-green-500/50', icon: CheckCircle },
      good: { color: 'bg-blue-500/20 text-blue-400 border-blue-500/50', icon: Target },
      needs_attention: { color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50', icon: Activity },
      poor: { color: 'bg-red-500/20 text-red-400 border-red-500/50', icon: AlertTriangle },
    }
    const badge = badges[overall]
    const Icon = badge.icon
    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border ${badge.color}`}>
        <Icon className="w-4 h-4" />
        <span className="capitalize">{overall.replace('_', ' ')}</span>
      </span>
    )
  }

  return (
    <div className="bg-gray-900 rounded-2xl overflow-hidden border border-gray-800">
      {/* Header */}
      <div className="bg-gradient-to-r from-cyan-600 to-blue-600 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-lg">
              <User className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Posture Coach</h2>
              <p className="text-sm text-white/80">Real-time alignment feedback</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowOverlay(!showOverlay)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                showOverlay
                  ? 'bg-white/20 text-white'
                  : 'bg-white/10 text-white/70 hover:bg-white/15'
              }`}
            >
              {showOverlay ? 'Hide' : 'Show'} Overlay
            </button>

            {isLiveMode && (
              <button
                onClick={cameraActive ? stopCamera : startCamera}
                className={`p-2 rounded-lg transition-colors ${
                  cameraActive
                    ? 'bg-red-500/20 text-red-400'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Camera className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-4">
        {/* Image/Video Container with Overlay */}
        <div className="relative aspect-[3/4] bg-gray-800 rounded-xl overflow-hidden mb-4">
          {/* Video for live mode */}
          {isLiveMode && (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
            />
          )}

          {/* Image for static mode */}
          {!isLiveMode && sourceImageUrl && (
            <img
              src={sourceImageUrl}
              alt="Posture analysis"
              className="w-full h-full object-cover"
            />
          )}

          {/* Placeholder */}
          {!sourceImageUrl && !cameraActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500">
              <User className="w-16 h-16 mb-2 opacity-50" />
              <p className="text-sm">
                {isLiveMode ? 'Click camera to start' : 'Upload an image'}
              </p>
            </div>
          )}

          {/* Posture Overlay Lines */}
          {showOverlay && analysis && (
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              {analysis.overlayLines.map((line, index) => (
                <g key={index}>
                  <line
                    x1={`${line.startX}%`}
                    y1={`${line.startY}%`}
                    x2={`${line.endX}%`}
                    y2={`${line.endY}%`}
                    stroke={line.color}
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={`${line.startX}%`}
                    cy={`${line.startY}%`}
                    r="2"
                    fill={line.color}
                  />
                  <circle
                    cx={`${line.endX}%`}
                    cy={`${line.endY}%`}
                    r="2"
                    fill={line.color}
                  />
                </g>
              ))}
            </svg>
          )}

          {/* Canvas for future TensorFlow.js processing */}
          <canvas ref={canvasRef} className="hidden" />

          {/* Analyzing Indicator */}
          {isAnalyzing && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
              <div className="flex items-center gap-2 bg-gray-900/90 px-4 py-2 rounded-lg">
                <RefreshCw className="w-5 h-5 text-cyan-400 animate-spin" />
                <span className="text-white">Analyzing posture...</span>
              </div>
            </div>
          )}

          {/* Score Badge */}
          {analysis && !isAnalyzing && (
            <div className="absolute top-4 right-4 bg-gray-900/90 backdrop-blur-sm rounded-lg px-3 py-2 border border-gray-700">
              <div className="text-xs text-gray-400 mb-1">Posture Score</div>
              <div className={`text-2xl font-bold ${getScoreColor(analysis.score)}`}>
                {analysis.score}
                <span className="text-sm text-gray-500">/100</span>
              </div>
            </div>
          )}
        </div>

        {/* Posture Comparison Selector */}
        <div className="bg-gray-800 rounded-xl p-4 mb-4">
          <div className="text-sm text-gray-400 mb-3">See your transformation with different postures:</div>
          <div className="grid grid-cols-3 gap-2">
            {(['slouched', 'neutral', 'confident'] as const).map((posture) => (
              <button
                key={posture}
                onClick={() => setSelectedPosture(posture)}
                className={`p-3 rounded-lg transition-all ${
                  selectedPosture === posture
                    ? 'bg-cyan-500/20 border-2 border-cyan-500 text-cyan-400'
                    : 'bg-gray-700/50 border border-gray-600 text-gray-300 hover:bg-gray-700'
                }`}
              >
                <div className="flex flex-col items-center gap-1">
                  {posture === 'slouched' && <ArrowDown className="w-5 h-5" />}
                  {posture === 'neutral' && <RotateCcw className="w-5 h-5" />}
                  {posture === 'confident' && <ArrowUp className="w-5 h-5" />}
                  <span className="text-xs capitalize">{posture}</span>
                </div>
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-2 text-center">
            {selectedPosture === 'confident' && 'See how good posture elevates your look'}
            {selectedPosture === 'neutral' && 'Natural, relaxed posture'}
            {selectedPosture === 'slouched' && 'See how poor posture affects appearance'}
          </p>
        </div>

        {/* Analysis Summary */}
        {analysis && (
          <div className="space-y-4">
            {/* Overall Status */}
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Overall Assessment:</span>
              {getOverallBadge(analysis.overall)}
            </div>

            {/* Quick Suggestions */}
            <div className="bg-gradient-to-br from-cyan-500/10 to-blue-500/10 rounded-xl p-4 border border-cyan-500/20">
              <div className="flex items-center gap-2 mb-3">
                <Zap className="w-4 h-4 text-cyan-400" />
                <span className="text-sm font-medium text-cyan-400">Quick Fixes</span>
              </div>
              <div className="space-y-2">
                {analysis.points
                  .filter(p => p.status !== 'optimal')
                  .slice(0, 3)
                  .map((point, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-2 text-sm"
                    >
                      <div
                        className={`w-2 h-2 rounded-full mt-1.5 ${
                          STATUS_COLORS[point.status].bg
                        }`}
                      />
                      <span className="text-gray-300">{point.suggestion}</span>
                    </div>
                  ))}
                {analysis.points.filter(p => p.status !== 'optimal').length === 0 && (
                  <div className="flex items-center gap-2 text-green-400">
                    <CheckCircle className="w-4 h-4" />
                    <span>Perfect posture! Keep it up.</span>
                  </div>
                )}
              </div>
            </div>

            {/* Detailed Breakdown Toggle */}
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="w-full flex items-center justify-between p-3 bg-gray-800 rounded-lg hover:bg-gray-750 transition-colors"
            >
              <span className="text-gray-300 font-medium">Detailed Breakdown</span>
              {showDetails ? (
                <ChevronUp className="w-5 h-5 text-gray-400" />
              ) : (
                <ChevronDown className="w-5 h-5 text-gray-400" />
              )}
            </button>

            {/* Detailed Points */}
            {showDetails && (
              <div className="space-y-2 animate-fadeIn">
                {analysis.points.map((point, index) => (
                  <div
                    key={index}
                    className="bg-gray-800/50 rounded-lg p-3 border border-gray-700/50"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-gray-200">
                        {POSTURE_POINT_LABELS[point.point]}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          STATUS_COLORS[point.status].bg
                        } ${STATUS_COLORS[point.status].text}`}
                      >
                        {point.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">{point.suggestion}</span>
                      <span className="text-gray-500">
                        {Math.abs(point.currentAngle)}° off
                      </span>
                    </div>
                    {/* Progress bar showing deviation */}
                    <div className="mt-2 h-1 bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${STATUS_COLORS[point.status].bg} transition-all`}
                        style={{
                          width: `${Math.max(0, 100 - Math.abs(point.currentAngle) * 5)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Re-analyze Button */}
        {!isLiveMode && (
          <button
            onClick={analyzePosture}
            disabled={isAnalyzing}
            className="w-full mt-4 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <RefreshCw className={`w-5 h-5 ${isAnalyzing ? 'animate-spin' : ''}`} />
            {isAnalyzing ? 'Analyzing...' : 'Re-analyze Posture'}
          </button>
        )}
      </div>

      {/* Footer Disclaimer */}
      <div className="bg-gray-800/50 px-4 py-3 border-t border-gray-700">
        <p className="text-xs text-gray-500 text-center">
          Posture feedback is for self-awareness only. Consult a professional for medical concerns.
        </p>
      </div>

      <style jsx global>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  )
}
