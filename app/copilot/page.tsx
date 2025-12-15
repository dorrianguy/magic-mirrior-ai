'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Sparkles, Info } from 'lucide-react'
import { AestheticCoPilot } from '@/src/components'
import type { CoPilotSession } from '@/src/types/features'

// Mock data for demonstration
const MOCK_SESSION: CoPilotSession = {
  userId: 'demo-user',
  goals: [
    {
      id: 'goal-1',
      category: 'jawline',
      description: 'Softer, more defined jawline',
      userPriority: 5,
    },
    {
      id: 'goal-2',
      category: 'nose',
      description: 'More balanced nose profile',
      userPriority: 4,
    },
    {
      id: 'goal-3',
      category: 'face_shape',
      description: 'More oval face shape',
      userPriority: 3,
    },
  ],
  pathOptions: [
    // Jawline - Surgical
    {
      id: 'path-jaw-surgical',
      goalId: 'goal-1',
      pathType: 'surgical',
      name: 'Jaw Contouring Surgery',
      description: 'Surgical reshaping for permanent definition',
      previewImageUrl: '',
      effectivenessScore: 95,
      details: {
        procedureName: 'Mandibular Contouring',
        recoveryTime: '4-6 weeks',
        permanence: 'permanent',
      },
      aiExplanation:
        'Surgical contouring offers the most dramatic and lasting results by physically reshaping the bone structure. This is typically recommended when the desired change is significant.',
      pros: [
        'Permanent results',
        'Most dramatic transformation',
        'Can address underlying bone structure',
      ],
      cons: [
        'Invasive procedure with recovery time',
        'Higher cost',
        'Permanent - cannot easily reverse',
        'Surgical risks involved',
      ],
      costIndicator: 'very_high',
    },
    // Jawline - Styling
    {
      id: 'path-jaw-styling',
      goalId: 'goal-1',
      pathType: 'styling',
      name: 'Contouring & Hairstyling',
      description: 'Makeup and hair techniques to enhance jawline',
      previewImageUrl: '',
      effectivenessScore: 65,
      details: {
        stylingChanges: [
          'Contour makeup along jawline',
          'Shorter hairstyles that expose jawline',
          'Side-swept hair to create angular framing',
        ],
        productsNeeded: [
          'Contour palette (cool-toned)',
          'Angled brush',
          'Setting powder',
        ],
      },
      aiExplanation:
        'Strategic makeup and hairstyling can create the illusion of a more defined jawline through shadow and light. This is a daily approach that offers flexibility.',
      pros: [
        'Non-invasive and reversible',
        'Low cost',
        'Can adjust daily based on preference',
        'No recovery time',
      ],
      cons: [
        'Requires daily application',
        'Results are temporary',
        'Less dramatic than surgical options',
        'Skill required for best results',
      ],
      costIndicator: 'low',
    },
    // Jawline - Lifestyle
    {
      id: 'path-jaw-lifestyle',
      goalId: 'goal-1',
      pathType: 'lifestyle',
      name: 'Posture & Facial Exercises',
      description: 'Natural approaches through body alignment and toning',
      previewImageUrl: '',
      effectivenessScore: 55,
      details: {
        habitChanges: [
          'Chin tucks to improve forward head posture',
          'Jaw clenching exercises (with caution)',
          'Neck stretches and strengthening',
          'Improved head position in photos',
        ],
        timeToResults: '2-3 months with consistent practice',
      },
      aiExplanation:
        'Posture correction and facial muscle engagement can subtly enhance jawline definition over time. Best combined with other approaches for noticeable results.',
      pros: [
        'Free - no products needed',
        'Improves overall posture and presence',
        'Health benefits beyond aesthetics',
        'No risks or side effects',
      ],
      cons: [
        'Results are subtle',
        'Requires consistent daily effort',
        'Takes months to see changes',
        'May not work for structural issues',
      ],
      costIndicator: 'free',
    },
    // Nose - Surgical
    {
      id: 'path-nose-surgical',
      goalId: 'goal-2',
      pathType: 'non_surgical_procedure',
      name: 'Non-Surgical Rhinoplasty',
      description: 'Filler-based nose reshaping',
      previewImageUrl: '',
      effectivenessScore: 80,
      details: {
        procedureName: 'Dermal Filler Rhinoplasty',
        recoveryTime: '1-2 days',
        permanence: 'temporary',
      },
      aiExplanation:
        'Strategic filler placement can balance nose proportions and smooth bumps. Results last 9-12 months and are reversible if needed.',
      pros: [
        'Less invasive than surgery',
        'Immediate results',
        'Reversible with dissolving agent',
        'Minimal downtime',
      ],
      cons: [
        'Temporary - requires maintenance',
        'Cannot reduce nose size',
        'May migrate if not done properly',
        'Risk of vascular complications',
      ],
      costIndicator: 'medium',
    },
    // Nose - Styling
    {
      id: 'path-nose-styling',
      goalId: 'goal-2',
      pathType: 'styling',
      name: 'Nose Contouring Techniques',
      description: 'Makeup techniques to reshape appearance',
      previewImageUrl: '',
      effectivenessScore: 60,
      details: {
        stylingChanges: [
          'Highlight down center to slim',
          'Contour sides to narrow appearance',
          'Highlight tip to lift visually',
        ],
        productsNeeded: ['Contour stick', 'Highlighter', 'Small brush', 'Setting spray'],
      },
      aiExplanation:
        'Nose contouring uses light and shadow to alter perceived shape. Effective for photography and daily wear with practice.',
      pros: [
        'Completely non-invasive',
        'Inexpensive',
        'Can change daily',
        'No medical risks',
      ],
      cons: [
        'Requires makeup skills',
        'Daily application needed',
        'May not photograph well in all lighting',
        'Limited effectiveness for major changes',
      ],
      costIndicator: 'low',
    },
    // Nose - Lifestyle
    {
      id: 'path-nose-lifestyle',
      goalId: 'goal-2',
      pathType: 'lifestyle',
      name: 'Camera Angles & Posing',
      description: 'Optimal positioning to flatter nose shape',
      previewImageUrl: '',
      effectivenessScore: 50,
      details: {
        habitChanges: [
          'Slight angle (3/4 view) instead of straight-on',
          'Chin slightly down to balance proportions',
          'Camera at eye level or slightly above',
        ],
        timeToResults: 'Immediate',
      },
      aiExplanation:
        'Strategic camera angles can minimize or enhance facial features. Most effective in controlled photo situations.',
      pros: [
        'Free and instant',
        'Works immediately',
        'No products or procedures',
        'Useful for all photography',
      ],
      cons: [
        'Only affects how you look in photos',
        'No change to actual appearance',
        'Cannot control angles in all situations',
        'Limited to photographic contexts',
      ],
      costIndicator: 'free',
    },
  ],
  selectedPaths: [],
  comparisonLayout: '3up',
}

export default function CopilotPage() {
  const [session, setSession] = useState<CoPilotSession>(MOCK_SESSION)

  const handlePathSelect = (pathId: string) => {
    console.log('Path selected:', pathId)
    // Update selected paths
    setSession((prev) => ({
      ...prev,
      selectedPaths: prev.selectedPaths.includes(pathId)
        ? prev.selectedPaths.filter((id) => id !== pathId)
        : [...prev.selectedPaths, pathId],
    }))
  }

  const handleCompare = (pathIds: string[]) => {
    console.log('Comparing paths:', pathIds)
    // Navigate to comparison view or show modal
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
              <Sparkles className="w-6 h-6 text-purple-400" />
              <span className="text-xl font-bold gradient-text">Aesthetic Co-Pilot</span>
            </div>

            <div className="w-32" />
          </div>
        </div>
      </header>

      <main>
        {/* Info Banner */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="glass-card p-4 border-l-4 border-purple-500">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-purple-400 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="text-white font-medium mb-1">
                  Visual Framing Only - Not Medical Advice
                </h3>
                <p className="text-white/80 text-sm">
                  Magic Mirror shows you how different approaches might look visually. This is
                  educational exploration, not medical guidance. Always consult licensed
                  professionals for any procedures or treatments.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Component */}
        <AestheticCoPilot
          session={session}
          onPathSelect={handlePathSelect}
          onCompare={handleCompare}
        />
      </main>
    </div>
  )
}
