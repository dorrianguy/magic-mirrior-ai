'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Loader2 } from 'lucide-react'
import FuturesTimeline from '@/src/components/FuturesTimeline'
import { createClient } from '@/lib/supabase'
import type { FuturesTimeline as FuturesTimelineType, FutureBranch } from '@/src/types/features'

export default function FuturesPage() {
  const params = useParams()
  const router = useRouter()
  const transformId = params.id as string

  const [loading, setLoading] = useState(true)
  const [card, setCard] = useState<any>(null)
  const [timeline, setTimeline] = useState<FuturesTimelineType | null>(null)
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

        // Initialize or load futures timeline
        const savedTimeline = cardData?.transformation_summary?.futures_timeline
        if (savedTimeline) {
          setTimeline(savedTimeline)
        } else {
          // Create initial timeline
          const newTimeline: FuturesTimelineType = {
            userId: user.id,
            baselineImageUrl: cardData.result_image_url || cardData.source_image_url || '',
            baselineDate: cardData.created_at,
            branches: [],
            activeBranches: [],
            comparisonMode: 'split'
          }
          setTimeline(newTimeline)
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

  const handleUpdateTimeline = async (updatedTimeline: FuturesTimelineType) => {
    setTimeline(updatedTimeline)

    try {
      const supabase = createClient()
      await supabase
        .from('mirror_cards')
        .update({
          transformation_summary: {
            ...card?.transformation_summary,
            futures_timeline: updatedTimeline
          }
        })
        .eq('id', transformId)
    } catch (err) {
      console.error('Error saving timeline:', err)
    }
  }

  const handleCreateBranch = async (branchData: Partial<FutureBranch>) => {
    if (!timeline) return

    const newBranch: FutureBranch = {
      id: `branch_${Date.now()}`,
      name: branchData.name || 'New Branch',
      description: branchData.description || '',
      parentBranchId: branchData.parentBranchId || null,
      createdAt: new Date().toISOString(),
      scenarios: branchData.scenarios || ['baseline'],
      yearsAhead: branchData.yearsAhead || 5,
      modifications: branchData.modifications || { procedures: [], lifestyle: [], styling: [] },
      previews: [],
      aiNotes: 'Branch created. AI analysis will be generated when previews are ready.',
      confidenceScore: 0
    }

    const updatedTimeline = {
      ...timeline,
      branches: [...timeline.branches, newBranch]
    }

    handleUpdateTimeline(updatedTimeline)
  }

  const handleDeleteBranch = async (branchId: string) => {
    if (!timeline) return

    const updatedTimeline = {
      ...timeline,
      branches: timeline.branches.filter(b => b.id !== branchId),
      activeBranches: timeline.activeBranches.filter(id => id !== branchId)
    }

    handleUpdateTimeline(updatedTimeline)
  }

  const handleToggleComparison = async (branchId: string) => {
    if (!timeline) return

    const isActive = timeline.activeBranches.includes(branchId)
    const updatedTimeline = {
      ...timeline,
      activeBranches: isActive
        ? timeline.activeBranches.filter(id => id !== branchId)
        : [...timeline.activeBranches, branchId]
    }

    handleUpdateTimeline(updatedTimeline)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
      </div>
    )
  }

  if (error || !timeline) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error || 'Timeline not available'}</p>
          <Link href="/dashboard" className="text-cyan-400 hover:text-cyan-300">
            Return to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-card border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link
              href={`/dashboard`}
              className="flex items-center gap-2 text-white/70 hover:text-white transition"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Dashboard</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <FuturesTimeline
          timeline={timeline}
          onUpdateTimeline={handleUpdateTimeline}
          onCreateBranch={handleCreateBranch}
          onDeleteBranch={handleDeleteBranch}
          onToggleComparison={handleToggleComparison}
        />
      </main>
    </div>
  )
}
