'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Loader2 } from 'lucide-react'
import PostureOverlay from '@/src/components/PostureOverlay'
import ExpressionMirror from '@/src/components/ExpressionMirror'
import { createClient } from '@/lib/supabase'
import type { PostureAnalysis, ExpressionType } from '@/src/types/features'

export default function PosturePage() {
  const params = useParams()
  const router = useRouter()
  const transformId = params.id as string

  const [loading, setLoading] = useState(true)
  const [card, setCard] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'posture' | 'expression'>('posture')

  useEffect(() => {
    async function loadCard() {
      try {
        const supabase = createClient()

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          router.push('/login')
          return
        }

        const { data, error } = await supabase
          .from('mirror_cards')
          .select('*')
          .eq('id', transformId)
          .eq('user_id', user.id)
          .single()

        if (error) throw error
        setCard(data)
      } catch (err: any) {
        console.error('Error loading card:', err)
        setError(err.message || 'Failed to load transformation')
      } finally {
        setLoading(false)
      }
    }

    loadCard()
  }, [transformId, router])

  const handleAnalysisComplete = async (analysis: PostureAnalysis) => {
    // Store posture analysis in transformation metadata
    try {
      const supabase = createClient()
      await supabase
        .from('mirror_cards')
        .update({
          transformation_summary: {
            ...card?.transformation_summary,
            posture_analysis: analysis
          }
        })
        .eq('id', transformId)
    } catch (err) {
      console.error('Error saving analysis:', err)
    }
  }

  const handleExpressionChange = async (expression: ExpressionType) => {
    // Store selected expression in transformation metadata
    try {
      const supabase = createClient()
      await supabase
        .from('mirror_cards')
        .update({
          transformation_summary: {
            ...card?.transformation_summary,
            current_expression: expression
          }
        })
        .eq('id', transformId)
    } catch (err) {
      console.error('Error saving expression:', err)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error}</p>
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

            {/* Tab switcher */}
            <div className="flex items-center gap-2 bg-white/5 rounded-lg p-1">
              <button
                onClick={() => setActiveTab('posture')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition ${
                  activeTab === 'posture'
                    ? 'bg-cyan-500 text-white'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                Posture Coach
              </button>
              <button
                onClick={() => setActiveTab('expression')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition ${
                  activeTab === 'expression'
                    ? 'bg-cyan-500 text-white'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                Expression Mirror
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'posture' ? (
          <PostureOverlay
            sourceImageUrl={card?.source_image_url}
            transformedImageUrl={card?.result_image_url}
            onAnalysisComplete={handleAnalysisComplete}
            isLiveMode={false}
          />
        ) : (
          <ExpressionMirror
            sourceImageUrl={card?.source_image_url}
            transformedImageUrl={card?.result_image_url}
            onExpressionChange={handleExpressionChange}
          />
        )}
      </main>
    </div>
  )
}
