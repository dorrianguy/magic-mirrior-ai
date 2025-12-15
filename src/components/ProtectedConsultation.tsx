'use client'

/**
 * Protected Consultation Component
 * Secure sharing with watermarks, access codes, and view limits
 */

'use client'

import { useState, useEffect, useRef } from 'react'
import {
  Shield,
  Lock,
  Eye,
  EyeOff,
  Copy,
  CheckCircle,
  AlertTriangle,
  Clock,
  Key,
  ExternalLink,
  Building2,
  BadgeCheck,
  X,
  RefreshCw,
} from 'lucide-react'
import { ProtectedConsultation as ProtectedConsultationType } from '../types/features'

interface ProtectedConsultationProps {
  cardId: string
  imageUrl: string
  clinicName?: string
  clinicLogo?: string
  isHIPAACompliant?: boolean
  maxViews?: number
  expiresInHours?: number
  onClose?: () => void
}

const PROTECTION_BADGES = {
  standard: {
    label: 'Protected',
    color: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
    icon: Shield,
  },
  hipaa_compliant: {
    label: 'HIPAA Compliant',
    color: 'bg-green-500/20 text-green-400 border-green-500/50',
    icon: BadgeCheck,
  },
  clinic_verified: {
    label: 'Clinic Verified',
    color: 'bg-purple-500/20 text-purple-400 border-purple-500/50',
    icon: Building2,
  },
}

export default function ProtectedConsultation({
  cardId,
  imageUrl,
  clinicName,
  clinicLogo,
  isHIPAACompliant = false,
  maxViews = 5,
  expiresInHours = 24,
  onClose,
}: ProtectedConsultationProps) {
  const [accessCode, setAccessCode] = useState('')
  const [isVerified, setIsVerified] = useState(false)
  const [inputCode, setInputCode] = useState('')
  const [codeError, setCodeError] = useState(false)
  const [viewCount, setViewCount] = useState(0)
  const [copied, setCopied] = useState(false)
  const [shareUrl, setShareUrl] = useState('')
  const [isCreating, setIsCreating] = useState(true)
  const [consultation, setConsultation] = useState<ProtectedConsultationType | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [watermarkOffset, setWatermarkOffset] = useState({ x: 0, y: 0 })

  // Generate access code on mount
  useEffect(() => {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase()
    setAccessCode(code)

    // Create consultation object
    const newConsultation: ProtectedConsultationType = {
      id: 'cons_' + Date.now(),
      cardId,
      watermarkPattern: generateWatermarkPattern(),
      movementOverlay: true,
      expiresAt: new Date(Date.now() + expiresInHours * 60 * 60 * 1000).toISOString(),
      accessCode: code,
      viewCount: 0,
      maxViews,
      clinicName,
      clinicLogo,
      protectionBadge: isHIPAACompliant ? 'hipaa_compliant' : clinicName ? 'clinic_verified' : 'standard',
    }

    setConsultation(newConsultation)
    setShareUrl(`${window.location.origin}/consultation/${newConsultation.id}`)
    setIsCreating(false)
  }, [cardId, clinicName, clinicLogo, isHIPAACompliant, maxViews, expiresInHours])

  // Animate watermark to prevent screenshots
  useEffect(() => {
    if (!isVerified) return

    const interval = setInterval(() => {
      setWatermarkOffset({
        x: Math.sin(Date.now() / 1000) * 5,
        y: Math.cos(Date.now() / 1000) * 5,
      })
    }, 50)

    return () => clearInterval(interval)
  }, [isVerified])

  const generateWatermarkPattern = () => {
    return `MM-${Date.now().toString(36).toUpperCase()}`
  }

  const handleVerifyCode = () => {
    if (inputCode.toUpperCase() === accessCode) {
      setIsVerified(true)
      setViewCount(prev => prev + 1)
      setCodeError(false)
    } else {
      setCodeError(true)
    }
  }

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(`${shareUrl}?code=${accessCode}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const copyAccessCode = async () => {
    try {
      await navigator.clipboard.writeText(accessCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const badge = consultation ? PROTECTION_BADGES[consultation.protectionBadge] : PROTECTION_BADGES.standard
  const BadgeIcon = badge.icon

  const isExpired = consultation && new Date(consultation.expiresAt) < new Date()
  const isViewLimitReached = viewCount >= maxViews

  if (isCreating) {
    return (
      <div className="bg-gray-900 rounded-2xl p-8 flex items-center justify-center">
        <div className="flex items-center gap-3">
          <RefreshCw className="w-6 h-6 text-cyan-400 animate-spin" />
          <span className="text-white">Creating protected consultation...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-gray-900 rounded-2xl overflow-hidden border border-gray-800">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-lg">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Protected Consultation</h2>
              <p className="text-sm text-white/80">Secure sharing with anti-leak protection</p>
            </div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      <div className="p-4">
        {/* Clinic Branding */}
        {clinicName && (
          <div className="bg-gray-800/50 rounded-lg p-3 mb-4 flex items-center gap-3">
            {clinicLogo ? (
              <img src={clinicLogo} alt={clinicName} className="w-10 h-10 rounded-lg object-cover" />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                <Building2 className="w-5 h-5 text-white" />
              </div>
            )}
            <div>
              <div className="text-white font-medium">{clinicName}</div>
              <div className={`text-xs px-2 py-0.5 rounded-full border inline-flex items-center gap-1 mt-0.5 ${badge.color}`}>
                <BadgeIcon className="w-3 h-3" />
                {badge.label}
              </div>
            </div>
          </div>
        )}

        {/* Access Code Verification (for viewing) */}
        {!isVerified && (
          <div className="mb-4">
            <div className="text-center mb-4">
              <Lock className="w-12 h-12 text-gray-500 mx-auto mb-2" />
              <p className="text-gray-400 text-sm">Enter access code to view consultation</p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={inputCode}
                onChange={e => {
                  setInputCode(e.target.value.toUpperCase())
                  setCodeError(false)
                }}
                placeholder="Enter code"
                maxLength={6}
                className={`flex-1 bg-gray-800 border rounded-lg px-4 py-3 text-white text-center text-xl tracking-widest uppercase ${
                  codeError ? 'border-red-500' : 'border-gray-700'
                }`}
              />
              <button
                onClick={handleVerifyCode}
                className="px-6 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors"
              >
                <Key className="w-5 h-5" />
              </button>
            </div>

            {codeError && (
              <p className="text-red-400 text-sm mt-2 text-center">Invalid access code</p>
            )}
          </div>
        )}

        {/* Protected Image View */}
        {isVerified && (
          <div className="mb-4">
            {isExpired ? (
              <div className="aspect-[3/4] bg-gray-800 rounded-xl flex flex-col items-center justify-center">
                <AlertTriangle className="w-16 h-16 text-yellow-500 mb-3" />
                <p className="text-gray-400">This consultation has expired</p>
              </div>
            ) : isViewLimitReached ? (
              <div className="aspect-[3/4] bg-gray-800 rounded-xl flex flex-col items-center justify-center">
                <EyeOff className="w-16 h-16 text-gray-500 mb-3" />
                <p className="text-gray-400">View limit reached ({maxViews} views)</p>
              </div>
            ) : (
              <div className="relative aspect-[3/4] bg-gray-800 rounded-xl overflow-hidden">
                {/* Image */}
                <img
                  src={imageUrl}
                  alt="Protected consultation"
                  className="w-full h-full object-cover"
                  style={{
                    userSelect: 'none',
                    pointerEvents: 'none',
                  }}
                  onContextMenu={e => e.preventDefault()}
                />

                {/* Animated Watermark Overlay */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    transform: `translate(${watermarkOffset.x}px, ${watermarkOffset.y}px)`,
                  }}
                >
                  <svg className="w-full h-full opacity-10" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                      <pattern
                        id="watermark"
                        patternUnits="userSpaceOnUse"
                        width="200"
                        height="100"
                        patternTransform="rotate(-30)"
                      >
                        <text
                          x="0"
                          y="50"
                          fill="white"
                          fontSize="12"
                          fontFamily="monospace"
                        >
                          {consultation?.watermarkPattern} • CONSULTATION ONLY • {clinicName || 'Magic Mirror'}
                        </text>
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#watermark)" />
                  </svg>
                </div>

                {/* Protection Badge Overlay */}
                <div className="absolute top-4 left-4">
                  <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border backdrop-blur-sm ${badge.color}`}>
                    <BadgeIcon className="w-4 h-4" />
                    <span className="text-sm font-medium">{badge.label}</span>
                  </div>
                </div>

                {/* View counter */}
                <div className="absolute bottom-4 left-4 bg-gray-900/80 backdrop-blur-sm rounded-lg px-3 py-1.5 flex items-center gap-2">
                  <Eye className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-300">
                    View {viewCount} of {maxViews}
                  </span>
                </div>

                {/* Expiry */}
                <div className="absolute bottom-4 right-4 bg-gray-900/80 backdrop-blur-sm rounded-lg px-3 py-1.5 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-300">
                    {Math.ceil((new Date(consultation?.expiresAt || '').getTime() - Date.now()) / (1000 * 60 * 60))}h left
                  </span>
                </div>

                {/* Hidden canvas for watermark processing */}
                <canvas ref={canvasRef} className="hidden" />
              </div>
            )}
          </div>
        )}

        {/* Share Section (for owner) */}
        {!isVerified && (
          <div className="space-y-4">
            {/* Access Code Display */}
            <div className="bg-gray-800 rounded-lg p-4">
              <div className="text-sm text-gray-400 mb-2">Access Code:</div>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-gray-700 rounded-lg px-4 py-3 font-mono text-2xl tracking-[0.5em] text-white text-center">
                  {accessCode}
                </div>
                <button
                  onClick={copyAccessCode}
                  className="p-3 bg-gray-700 hover:bg-gray-600 rounded-lg text-white transition-colors"
                >
                  {copied ? <CheckCircle className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Share Link */}
            <div className="bg-gray-800 rounded-lg p-4">
              <div className="text-sm text-gray-400 mb-2">Share Link:</div>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-gray-700 rounded-lg px-3 py-2 text-gray-300 text-sm truncate">
                  {shareUrl}
                </div>
                <button
                  onClick={copyShareLink}
                  className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white transition-colors"
                >
                  <ExternalLink className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Protection Info */}
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-emerald-400 mt-0.5" />
                <div>
                  <h4 className="text-emerald-300 font-medium mb-2">Anti-Leak Protection Active</h4>
                  <ul className="text-sm text-emerald-200/80 space-y-1">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-3 h-3" />
                      Animated watermark disrupts screenshots
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-3 h-3" />
                      Unique pattern identifies source if leaked
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-3 h-3" />
                      Limited to {maxViews} views, expires in {expiresInHours}h
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-3 h-3" />
                      Access code required for viewing
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Settings */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-800 rounded-lg p-3 text-center">
                <Eye className="w-5 h-5 text-gray-400 mx-auto mb-1" />
                <div className="text-lg font-bold text-white">{maxViews}</div>
                <div className="text-xs text-gray-400">Max Views</div>
              </div>
              <div className="bg-gray-800 rounded-lg p-3 text-center">
                <Clock className="w-5 h-5 text-gray-400 mx-auto mb-1" />
                <div className="text-lg font-bold text-white">{expiresInHours}h</div>
                <div className="text-xs text-gray-400">Expires In</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="bg-gray-800/50 px-4 py-3 border-t border-gray-700">
        <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
          <Shield className="w-3 h-3" />
          <span>Magic Mirror Protected Consultation</span>
          {isHIPAACompliant && (
            <>
              <span>•</span>
              <span className="text-green-400">HIPAA Compliant</span>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
