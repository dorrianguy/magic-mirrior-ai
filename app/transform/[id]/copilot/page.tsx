'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { AestheticCoPilot } from '@/src/components/AestheticCoPilot'
import { createClient } from '@/lib/supabase'
import type { CoPilotSession, AestheticGoal, PathOption } from '@/src/types/features'

export default function CoPilotPage() {
  const params = useParams()
  const router = useRouter()
  const transformId = params.id as string

  const [loading, setLoading] = useState(true)
  const [card, setCard] = useState<any>(null)
  const [session, setSession] = useState<CoPilotSession | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadData() {
      try {
        const supabase = createClient()

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          router.push('/login')
          return
        }

        const { data: cardData, error: cardError } = await supabase
          .from('mirror_cards')
          .select('*')
          .eq('id', transformId)
          .eq('user_id', user.id)
          .single()

        if (cardError) throw cardError
        setCard(cardData)

        // Initialize or load co-pilot session
        const savedSession = cardData?.transformation_summary?.copilot_session
        if (savedSession) {
          setSession(savedSession)
        } else {
          // Create demo session with sample goals and paths
          const demoGoal: AestheticGoal = {
            id: 'goal_1',
            category: 'face_shape',
            description: 'Softer, more defined jawline',
            userPriority: 4
          }

          const demoPaths: PathOption[] = [
            {
              id: 'path_surgical_1',
              goalId: 'goal_1',
              pathType: 'surgical',
              name: 'Jawline Contouring Surgery',
              description: 'Surgical procedure to reshape and define the jawline',
              previewImageUrl: cardData.result_image_url || cardData.source_image_url || '',
              effectivenessScore: 95,
              details: {
                procedureName: 'Jawline Contouring',
                recoveryTime: '2-3 weeks',
                permanence: 'permanent'
              },
              aiExplanation: 'Surgical jawline contouring provides the most dramatic and permanent results by reshaping the bone structure.',
              pros: [
                'Permanent results',
                'Most dramatic change',
                'Can address underlying bone structure'
              ],
              cons: [
                'Requires surgery and anesthesia',
                'Longer recovery time',
                'Higher cost',
                'Potential surgical risks'
              ],
              costIndicator: 'very_high'
            },
            {
              id: 'path_styling_1',
              goalId: 'goal_1',
              pathType: 'styling',
              name: 'Contouring Makeup',
              description: 'Strategic makeup application to create the illusion of a defined jawline',
              previewImageUrl: cardData.result_image_url || cardData.source_image_url || '',
              effectivenessScore: 65,
              details: {
                stylingChanges: [
                  'Contour along jawline with darker shade',
                  'Highlight on chin and jaw edge',
                  'Blend towards neck'
                ],
                productsNeeded: [
                  'Contour palette',
                  'Highlighter',
                  'Beauty blender'
                ]
              },
              aiExplanation: 'Makeup contouring is a non-invasive way to create the visual appearance of a more defined jawline through shading and highlighting.',
              pros: [
                'No recovery time',
                'Very affordable',
                'Reversible daily',
                'Can adjust intensity'
              ],
              cons: [
                'Temporary (washes off)',
                'Requires daily application',
                'Results vary with skill',
                'Limited effectiveness'
              ],
              costIndicator: 'low'
            },
            {
              id: 'path_lifestyle_1',
              goalId: 'goal_1',
              pathType: 'lifestyle',
              name: 'Posture & Facial Exercises',
              description: 'Improve jawline definition through posture correction and targeted exercises',
              previewImageUrl: cardData.result_image_url || cardData.source_image_url || '',
              effectivenessScore: 70,
              details: {
                habitChanges: [
                  'Practice chin-up posture throughout day',
                  'Jaw clenching exercises (2 min daily)',
                  'Neck stretches to reduce forward head posture',
                  'Maintain healthy body weight'
                ],
                timeToResults: '2-3 months with consistent practice'
              },
              aiExplanation: 'Lifestyle changes address posture and muscle tone, which can significantly affect how your jawline appears without any procedures.',
              pros: [
                'Free or very low cost',
                'Health benefits beyond appearance',
                'No risks or side effects',
                'Improves overall posture'
              ],
              cons: [
                'Requires consistent effort',
                'Gradual results',
                'Limited by bone structure',
                'Requires discipline'
              ],
              costIndicator: 'free'
            }
          ]

          const newSession: CoPilotSession = {
            userId: user.id,
            goals: [demoGoal],
            pathOptions: demoPaths,
            selectedPaths: [],
            comparisonLayout: '3up'
          }

          setSession(newSession)
        }
      } catch (err: any) {
        console.error('Error loading data:', err)
        setError(err.message || 'Failed to load transformation')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [transformId, router])

  const handlePathSelect = async (pathId: string) => {
    if (!session) return

    const isSelected = session.selectedPaths.includes(pathId)
    const updatedSession = {
      ...session,
      selectedPaths: isSelected
        ? session.selectedPaths.filter(id => id !== pathId)
        : [...session.selectedPaths, pathId]
    }

    setSession(updatedSession)

    // Save to database
    try {
      const supabase = createClient()
      await supabase
        .from('mirror_cards')
        .update({
          transformation_summary: {
            ...card?.transformation_summary,
            copilot_session: updatedSession
          }
        })
        .eq('id', transformId)
    } catch (err) {
      console.error('Error saving session:', err)
    }
  }

  const handleCompare = async (pathIds: string[]) => {
    console.log('Comparing paths:', pathIds)
    // Future: Navigate to comparison view or show modal
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
      </div>
    )
  }

  if (error || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error || 'Session not available'}</p>
          <Link href="/dashboard" className="text-cyan-400 hover:text-cyan-300">
            Return to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <AestheticCoPilot
        session={session}
        onPathSelect={handlePathSelect}
        onCompare={handleCompare}
      />
    </div>
  )
}
