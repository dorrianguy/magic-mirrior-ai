// Magic Mirror AI - Advanced Feature Types
// ==========================================

// ==========================================
// LIGHTING LENS SYSTEM
// ==========================================

export type LightingPreset =
  | 'bathroom_mirror'    // Harsh overhead, typical home bathroom
  | 'daylight_outdoor'   // Natural sunlight, even illumination
  | 'office_fluorescent' // Cool, flat office lighting
  | 'evening_warm'       // Golden hour / warm indoor
  | 'studio_soft'        // Professional soft box lighting
  | 'nightclub_dramatic' // Colored, high contrast
  | 'video_call'         // Laptop screen + ring light simulation

export interface LightingConfig {
  preset: LightingPreset
  name: string
  description: string
  colorTemperature: number  // Kelvin (2700-6500)
  intensity: number         // 0-100
  direction: 'above' | 'front' | 'side' | 'below' | 'ambient'
  shadows: 'harsh' | 'soft' | 'minimal'
  highlights: 'strong' | 'moderate' | 'subtle'
}

export const LIGHTING_PRESETS: Record<LightingPreset, LightingConfig> = {
  bathroom_mirror: {
    preset: 'bathroom_mirror',
    name: 'Bathroom Mirror',
    description: 'Harsh overhead lighting typical of home bathrooms',
    colorTemperature: 4000,
    intensity: 85,
    direction: 'above',
    shadows: 'harsh',
    highlights: 'strong'
  },
  daylight_outdoor: {
    preset: 'daylight_outdoor',
    name: 'Natural Daylight',
    description: 'Even outdoor sunlight, most accurate color',
    colorTemperature: 5500,
    intensity: 100,
    direction: 'ambient',
    shadows: 'soft',
    highlights: 'moderate'
  },
  office_fluorescent: {
    preset: 'office_fluorescent',
    name: 'Office Lighting',
    description: 'Cool fluorescent lighting typical of workplaces',
    colorTemperature: 4500,
    intensity: 70,
    direction: 'above',
    shadows: 'minimal',
    highlights: 'subtle'
  },
  evening_warm: {
    preset: 'evening_warm',
    name: 'Evening / Warm',
    description: 'Golden hour or warm indoor lighting',
    colorTemperature: 2700,
    intensity: 60,
    direction: 'side',
    shadows: 'soft',
    highlights: 'moderate'
  },
  studio_soft: {
    preset: 'studio_soft',
    name: 'Studio Soft Box',
    description: 'Professional photography lighting',
    colorTemperature: 5000,
    intensity: 90,
    direction: 'front',
    shadows: 'soft',
    highlights: 'subtle'
  },
  nightclub_dramatic: {
    preset: 'nightclub_dramatic',
    name: 'Night Out',
    description: 'Dramatic club/event lighting',
    colorTemperature: 3500,
    intensity: 50,
    direction: 'side',
    shadows: 'harsh',
    highlights: 'strong'
  },
  video_call: {
    preset: 'video_call',
    name: 'Video Call',
    description: 'Typical webcam + screen lighting',
    colorTemperature: 6000,
    intensity: 75,
    direction: 'front',
    shadows: 'minimal',
    highlights: 'moderate'
  }
}

// ==========================================
// AESTHETIC FUTURES TIMELINE
// ==========================================

export type TimelineScenario =
  | 'baseline'
  | 'aging_natural'
  | 'aging_with_procedure'
  | 'weight_change'
  | 'lifestyle_optimized'

export interface FutureBranch {
  id: string
  name: string
  description: string
  parentBranchId: string | null
  createdAt: string

  // Branch configuration
  scenarios: TimelineScenario[]
  yearsAhead: number  // 1, 3, 5, 10

  // Applied modifications
  modifications: {
    procedures: string[]      // surgical/non-surgical
    lifestyle: string[]       // posture, fitness, etc.
    styling: string[]         // hair, clothing, accessories
  }

  // Generated previews
  previews: {
    imageUrl: string
    lightingPreset: LightingPreset
    expression: ExpressionType
  }[]

  // AI analysis
  aiNotes: string
  confidenceScore: number  // 0-100, how reliable the prediction
}

export interface FuturesTimeline {
  userId: string
  baselineImageUrl: string
  baselineDate: string

  branches: FutureBranch[]

  // Comparison settings
  activeBranches: string[]  // IDs of branches to compare side-by-side
  comparisonMode: 'split' | 'slider' | 'carousel'
}

// ==========================================
// EMBODIED ALIGNMENT COACH
// ==========================================

export type PosturePoint =
  | 'head_tilt'
  | 'chin_alignment'
  | 'shoulder_level'
  | 'shoulder_rotation'
  | 'spine_curve'
  | 'hip_alignment'
  | 'weight_distribution'

export interface PostureAnalysis {
  overall: 'excellent' | 'good' | 'needs_attention' | 'poor'
  score: number  // 0-100

  points: {
    point: PosturePoint
    status: 'optimal' | 'slight_adjustment' | 'needs_correction'
    currentAngle: number
    optimalAngle: number
    suggestion: string  // e.g., "Lift chin slightly", "Relax shoulders"
  }[]

  // Visual overlay data
  overlayLines: {
    startX: number
    startY: number
    endX: number
    endY: number
    color: string  // green=good, yellow=adjust, red=fix
    label: string
  }[]
}

export type ExpressionType =
  | 'neutral'
  | 'soft_smile'
  | 'full_smile'
  | 'speaking'
  | 'laughing'
  | 'serious'
  | 'relaxed'

export interface ExpressionMirror {
  currentExpression: ExpressionType
  targetExpression: ExpressionType

  // For speaking/laughing, we need video loop
  isAnimated: boolean
  animationFrames?: string[]  // Base64 frames for short loop

  // How the transformation looks with this expression
  transformationPreview: string  // URL
}

// ==========================================
// AESTHETIC CO-PILOT
// ==========================================

export type GoalCategory =
  | 'face_shape'
  | 'nose'
  | 'eyes'
  | 'jawline'
  | 'lips'
  | 'body_contour'
  | 'skin_texture'

export type PathType =
  | 'surgical'
  | 'non_surgical_procedure'  // fillers, botox, etc.
  | 'styling'                  // hair, makeup, accessories
  | 'lifestyle'                // posture, expression, fitness

export interface AestheticGoal {
  id: string
  category: GoalCategory
  description: string  // e.g., "softer jawline", "less harsh under-eye"
  userPriority: number  // 1-5
}

export interface PathOption {
  id: string
  goalId: string
  pathType: PathType

  name: string
  description: string

  // Visual preview
  previewImageUrl: string
  effectivenessScore: number  // 0-100, how well it achieves the goal

  // Details vary by path type
  details: {
    // For surgical
    procedureName?: string
    recoveryTime?: string
    permanence?: 'permanent' | 'semi_permanent' | 'temporary'

    // For styling
    stylingChanges?: string[]
    productsNeeded?: string[]

    // For lifestyle
    habitChanges?: string[]
    timeToResults?: string
  }

  // AI explanation (visual framing, no medical advice)
  aiExplanation: string

  // Comparison metadata
  pros: string[]
  cons: string[]
  costIndicator: 'free' | 'low' | 'medium' | 'high' | 'very_high'
}

export interface CoPilotSession {
  userId: string
  goals: AestheticGoal[]
  pathOptions: PathOption[]

  // User's current comparison view
  selectedPaths: string[]  // Path IDs being compared
  comparisonLayout: '2up' | '3up' | 'carousel'
}

// ==========================================
// SOCIAL WITH BOUNDARIES
// ==========================================

export interface TrustedContact {
  id: string
  name: string
  relationship: 'friend' | 'family' | 'partner' | 'professional'
  inviteCode: string
  status: 'pending' | 'active'
  addedAt: string
}

export interface ReactionRequest {
  id: string
  userId: string

  // What they're sharing
  transformationId: string
  imageUrls: string[]
  context: string  // User's note about what they're considering

  // Who can react
  trustedContacts: string[]  // Contact IDs
  expiresAt: string

  // Collected reactions
  reactions: {
    contactId: string
    emoji: string
    sentiment: 'positive' | 'neutral' | 'cautious' | 'negative'
    rawFeedback?: string  // Private, not shown to user directly
    timestamp: string
  }[]

  // AI-mediated summary (what user sees)
  aiSummary: {
    overallSentiment: string
    keyThemes: string[]  // e.g., "looks natural", "subtle change"
    concernsRaised: string[]  // Softened version of any concerns
    generatedAt: string
  } | null

  status: 'collecting' | 'summarized' | 'expired'
}

export interface ProtectedConsultation {
  id: string
  cardId: string

  // Protection features
  watermarkPattern: string  // Unique visual pattern
  movementOverlay: boolean  // Subtle animation that disrupts screenshots
  expiresAt: string

  // Access
  accessCode: string
  viewCount: number
  maxViews: number

  // Clinic info
  clinicName?: string
  clinicLogo?: string

  // Badge for marketing
  protectionBadge: 'standard' | 'hipaa_compliant' | 'clinic_verified'
}

// ==========================================
// AESTHETIC CAPABILITY GRAPH
// ==========================================

export interface FaceGeometry {
  // Key measurements and ratios
  faceShape: 'oval' | 'round' | 'square' | 'heart' | 'oblong' | 'diamond'
  faceWidth: number
  faceLength: number
  jawlineAngle: number
  cheekboneProminence: number
  foreheadHeight: number
  chinProjection: number

  // Symmetry analysis
  symmetryScore: number
  asymmetryAreas: string[]
}

export interface CapabilityGraph {
  userId: string
  faceGeometry: FaceGeometry

  // What works well
  flattering: {
    // Camera angles
    bestAngles: {
      pitch: number  // up/down
      yaw: number    // left/right
      description: string
    }[]

    // Colors
    harmonizingColors: {
      category: 'warm' | 'cool' | 'neutral'
      hexCodes: string[]
      useCase: string  // "clothing", "makeup", "accessories"
    }[]

    // Glasses
    glassesStyles: {
      shape: string
      fits: boolean
      reason: string
    }[]

    // Hair
    hairStyles: {
      length: 'short' | 'medium' | 'long'
      style: string
      compatibility: number  // 0-100
      reason: string
    }[]

    // Makeup emphasis
    makeupFocus: {
      feature: string
      technique: string
      reason: string
    }[]
  }

  // What to avoid or be careful with
  cautions: {
    feature: string
    reason: string
    alternatives: string[]
  }[]

  // For 3rd party integrations
  exportFormats: {
    arKit: object      // Apple ARKit compatible
    mediaPipe: object  // Google MediaPipe format
    openCV: object     // Standard CV format
  }
}

// ==========================================
// INTEGRATION API TYPES
// ==========================================

export interface CapabilityGraphAPIRequest {
  userId: string
  imageBase64?: string
  imageUrl?: string
  includeFormats: ('arKit' | 'mediaPipe' | 'openCV')[]
}

export interface CapabilityGraphAPIResponse {
  success: boolean
  graph: CapabilityGraph

  // For 3rd party apps
  integrationToken: string  // Short-lived token for this user's data
  webhookUrl?: string       // Where to send updates when graph changes
}
