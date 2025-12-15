/**
 * Demo Data for Investor Presentations
 * Contains pre-loaded sample profiles, transformations, and metrics
 */

export interface DemoUser {
  id: string
  name: string
  email: string
  age: number
  gender: string
  height: number // inches
  weight: number // lbs
  goals: string[]
  subscriptionTier: string
  memberSince: string
}

export interface DemoTransformation {
  id: string
  userId: string
  type: 'weight-loss' | 'muscle-gain' | 'augmentation' | 'contouring' | 'facial'
  title: string
  description: string
  beforeImage: string
  afterImage: string
  progress: number
  createdAt: string
  parameters: {
    weightChange?: number
    muscleGain?: number
    targetArea?: string
    intensity?: number
  }
  lighting?: {
    environment: string
    temperature: number
  }
}

export interface DemoCapabilityGraphData {
  categories: {
    name: string
    current: number
    target: number
    color: string
  }[]
  overallScore: number
  trend: 'improving' | 'stable' | 'declining'
  insights: string[]
}

export interface DemoMetrics {
  users: {
    total: number
    active: number
    growth: string
  }
  revenue: {
    mrr: number
    arr: number
    growth: string
  }
  engagement: {
    avgSessionTime: string
    transformationsPerUser: number
    retentionRate: string
  }
  satisfaction: {
    nps: number
    rating: number
    reviews: number
  }
}

// Sample User Profile
export const demoUser: DemoUser = {
  id: 'demo-user-001',
  name: 'Sarah Chen',
  email: 'sarah.demo@magicmirror.ai',
  age: 32,
  gender: 'female',
  height: 66, // 5'6"
  weight: 165,
  goals: [
    'Lose 20 lbs',
    'Improve body confidence',
    'Plan potential augmentation',
    'Visualize aging timeline',
  ],
  subscriptionTier: 'Pro+',
  memberSince: '2024-08-15',
}

// Sample Transformations
export const demoTransformations: DemoTransformation[] = [
  {
    id: 'demo-transform-001',
    userId: 'demo-user-001',
    type: 'weight-loss',
    title: 'Weight Loss Journey - Target: 145 lbs',
    description: 'Realistic visualization of 20 lb weight loss with body composition changes',
    beforeImage: '/demo/before-weight-1.jpg',
    afterImage: '/demo/after-weight-1.jpg',
    progress: 65,
    createdAt: '2024-10-01',
    parameters: {
      weightChange: -20,
      intensity: 8,
    },
    lighting: {
      environment: 'natural-daylight',
      temperature: 5500,
    },
  },
  {
    id: 'demo-transform-002',
    userId: 'demo-user-001',
    type: 'augmentation',
    title: 'Breast Augmentation - Moderate Profile',
    description: 'Conservative augmentation with natural results, 350cc implants',
    beforeImage: '/demo/before-aug-1.jpg',
    afterImage: '/demo/after-aug-1.jpg',
    progress: 100,
    createdAt: '2024-09-15',
    parameters: {
      targetArea: 'breast',
      intensity: 6,
    },
    lighting: {
      environment: 'studio-soft',
      temperature: 4500,
    },
  },
  {
    id: 'demo-transform-003',
    userId: 'demo-user-001',
    type: 'contouring',
    title: 'Abdominal Contouring - Liposuction',
    description: 'Targeted fat reduction with muscle definition enhancement',
    beforeImage: '/demo/before-contour-1.jpg',
    afterImage: '/demo/after-contour-1.jpg',
    progress: 100,
    createdAt: '2024-11-05',
    parameters: {
      targetArea: 'abdomen',
      intensity: 7,
    },
    lighting: {
      environment: 'gym-fluorescent',
      temperature: 4000,
    },
  },
  {
    id: 'demo-transform-004',
    userId: 'demo-user-001',
    type: 'muscle-gain',
    title: 'Athletic Muscle Development',
    description: 'Natural muscle gain with 8 lbs lean mass increase',
    beforeImage: '/demo/before-muscle-1.jpg',
    afterImage: '/demo/after-muscle-1.jpg',
    progress: 45,
    createdAt: '2024-11-20',
    parameters: {
      muscleGain: 8,
      intensity: 7,
    },
    lighting: {
      environment: 'golden-hour',
      temperature: 3200,
    },
  },
]

// Capability Graph Data
export const demoCapabilityGraph: DemoCapabilityGraphData = {
  categories: [
    {
      name: 'Body Confidence',
      current: 65,
      target: 90,
      color: '#06B6D4', // cyan-500
    },
    {
      name: 'Physical Health',
      current: 72,
      target: 85,
      color: '#3B82F6', // blue-500
    },
    {
      name: 'Aesthetic Goals',
      current: 58,
      target: 95,
      color: '#8B5CF6', // purple-500
    },
    {
      name: 'Mental Wellness',
      current: 78,
      target: 88,
      color: '#10B981', // green-500
    },
    {
      name: 'Social Confidence',
      current: 70,
      target: 92,
      color: '#F59E0B', // amber-500
    },
    {
      name: 'Lifestyle Balance',
      current: 68,
      target: 80,
      color: '#EC4899', // pink-500
    },
  ],
  overallScore: 68.5,
  trend: 'improving',
  insights: [
    'Body confidence improving 12% over last 3 months',
    'Aesthetic goals alignment at 61% - on track for Q1 2025',
    'Mental wellness highest category - strong foundation',
    'Recommended: Focus on body confidence and aesthetic alignment',
    'Timeline projection: Target state achievable by June 2025',
  ],
}

// Fake Business Metrics (for investor demo)
export const demoMetrics: DemoMetrics = {
  users: {
    total: 12400,
    active: 8960,
    growth: '+38% MoM',
  },
  revenue: {
    mrr: 47000,
    arr: 564000,
    growth: '+42% MoM',
  },
  engagement: {
    avgSessionTime: '12m 34s',
    transformationsPerUser: 4.7,
    retentionRate: '96.8%',
  },
  satisfaction: {
    nps: 76,
    rating: 4.8,
    reviews: 2134,
  },
}

// Lighting Environment Presets
export const lightingPresets = [
  {
    id: 'natural-daylight',
    name: 'Natural Daylight',
    description: 'Outdoor, midday sun, neutral shadows',
    temperature: 5500,
    icon: '☀️',
  },
  {
    id: 'golden-hour',
    name: 'Golden Hour',
    description: 'Warm sunset/sunrise lighting',
    temperature: 3200,
    icon: '🌅',
  },
  {
    id: 'studio-soft',
    name: 'Studio Soft',
    description: 'Professional photography lighting',
    temperature: 4500,
    icon: '📸',
  },
  {
    id: 'gym-fluorescent',
    name: 'Gym Fluorescent',
    description: 'Bright, overhead fluorescent lights',
    temperature: 4000,
    icon: '🏋️',
  },
  {
    id: 'nightclub',
    name: 'Nightclub',
    description: 'Dim, colored accent lighting',
    temperature: 2800,
    icon: '🎉',
  },
  {
    id: 'office-fluorescent',
    name: 'Office Fluorescent',
    description: 'Cool white office lighting',
    temperature: 4100,
    icon: '💼',
  },
  {
    id: 'bathroom-vanity',
    name: 'Bathroom Vanity',
    description: 'Close-range warm lighting',
    temperature: 2700,
    icon: '🪞',
  },
  {
    id: 'overcast',
    name: 'Overcast Sky',
    description: 'Soft, diffused outdoor lighting',
    temperature: 6500,
    icon: '☁️',
  },
]

// Clinical Export Data
export const clinicalExportData = {
  patientId: 'demo-user-001',
  consultationDate: '2024-12-14',
  physician: 'Dr. Emily Rodriguez, MD',
  clinic: 'Elite Aesthetics Medical Group',
  procedures: [
    {
      name: 'Breast Augmentation',
      code: 'CPT-19324',
      notes: 'Moderate profile, 350cc silicone implants, submuscular placement',
      visualizationId: 'demo-transform-002',
      patientSatisfaction: 'High approval in lighting simulations',
    },
    {
      name: 'Abdominal Liposuction',
      code: 'CPT-15877',
      notes: 'Targeted fat removal, estimated 1200cc, HD definition',
      visualizationId: 'demo-transform-003',
      patientSatisfaction: 'Realistic expectations confirmed',
    },
  ],
  measurements: {
    height: '66 inches (5\'6")',
    weight: '165 lbs',
    bmi: 26.6,
    bodyFatPercentage: '32%',
  },
  timeline: {
    consultation: '2024-12-14',
    surgery: '2025-02-15 (estimated)',
    recovery: '6-8 weeks',
    finalResults: '6 months post-op',
  },
  notes: [
    'Patient highly engaged with visualization tools',
    'Realistic expectations set via Futures Timeline feature',
    'Lighting Lens helped address concerns about various social settings',
    'Strong candidate for combined procedures',
  ],
  riskFactors: [
    'BMI slightly elevated - recommend 10 lb loss pre-surgery',
    'Non-smoker - excellent healing profile',
    'No contraindications to anesthesia',
  ],
}

// Timeline Future States (for Futures Timeline feature)
export const futureStates = {
  '1-year': {
    description: 'Immediate post-recovery, optimal results',
    weightChange: -15,
    muscleChange: 2,
    skinElasticity: 95,
    notes: 'Peak transformation state with proper maintenance',
  },
  '5-year': {
    description: 'Natural aging, moderate maintenance',
    weightChange: -12,
    muscleChange: 1,
    skinElasticity: 88,
    notes: 'Slight tissue relaxation, touch-ups recommended',
  },
  '10-year': {
    description: 'Long-term aging, variable maintenance',
    weightChange: -8,
    muscleChange: -1,
    skinElasticity: 78,
    notes: 'Revision procedures likely needed for optimal results',
  },
}

// Co-Pilot Recommendations
export const coPilotRecommendations = [
  {
    id: 'rec-001',
    title: 'Start with Weight Loss',
    priority: 'high',
    reasoning:
      'Achieving target weight first will improve surgical outcomes and reduce complications.',
    timeline: '3-6 months',
    steps: [
      'Lose 15-20 lbs through sustainable diet changes',
      'Build core strength for better surgical recovery',
      'Reach stable weight for 3 months before surgery',
    ],
    impact: '+15% better surgical outcomes, lower complication risk',
  },
  {
    id: 'rec-002',
    title: 'Combine Procedures for Efficiency',
    priority: 'medium',
    reasoning:
      'Augmentation + contouring in single surgery reduces recovery time and costs.',
    timeline: 'Post weight loss',
    steps: [
      'Single surgical session for breast + abdominal work',
      'Combined recovery period (6-8 weeks)',
      'Lower overall cost vs. separate surgeries',
    ],
    impact: 'Save $3,000-5,000, reduce recovery time by 50%',
  },
  {
    id: 'rec-003',
    title: 'Maintenance Protocol',
    priority: 'medium',
    reasoning: 'Long-term success requires lifestyle changes, not just surgery.',
    timeline: 'Post-surgery ongoing',
    steps: [
      'Strength training 3x/week to maintain muscle tone',
      'Nutrition plan to prevent weight regain',
      'Annual check-ins with surgeon',
    ],
    impact: 'Results sustained 10+ years in 87% of compliant patients',
  },
]

// Social Proof / Testimonials (for demo)
export const demoTestimonials = [
  {
    name: 'Jessica M.',
    age: 28,
    procedure: 'Rhinoplasty',
    rating: 5,
    text: 'The Lighting Lens feature saved me! I could see how my nose would look in different settings. My surgeon was amazed by how prepared I was.',
    before: '/demo/testimonial-1-before.jpg',
    after: '/demo/testimonial-1-after.jpg',
    verified: true,
  },
  {
    name: 'Marcus T.',
    age: 35,
    procedure: 'Body Sculpting',
    rating: 5,
    text: 'Lost 40 lbs and used Magic Mirror to visualize every step. The Futures Timeline kept me motivated when I wanted to quit.',
    before: '/demo/testimonial-2-before.jpg',
    after: '/demo/testimonial-2-after.jpg',
    verified: true,
  },
  {
    name: 'Dr. Patricia Kim',
    age: 45,
    role: 'Plastic Surgeon',
    rating: 5,
    text: 'My patients come in SO much more informed now. Magic Mirror has cut consultation time in half and boosted satisfaction rates.',
    clinic: 'Pacific Coast Aesthetics',
    verified: true,
  },
]

export default {
  demoUser,
  demoTransformations,
  demoCapabilityGraph,
  demoMetrics,
  lightingPresets,
  clinicalExportData,
  futureStates,
  coPilotRecommendations,
  demoTestimonials,
}
