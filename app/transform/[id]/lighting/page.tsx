'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Loader2 } from 'lucide-react'
import LightingLens from '@/src/components/LightingLens'
import { createClient } from '@/lib/supabase'
import type { LightingPreset, LightingConfig } from '@/src/types/features'

export default function LightingPage() {
  const params = useParams()
  const router = useRouter()
  const transformId = params.id as string

  const [loading, setLoading] = useState(true)
  const [card, setCard] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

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

  const handleLightingChange = async (preset: LightingPreset, config: LightingConfig) => {
    // Store selected lighting preset in transformation metadata
    try {
      const supabase = createClient()
      await supabase
        .from('mirror_cards')
        .update({
          transformation_summary: {
            ...card?.transformation_summary,
            lighting_preset: preset,
            lighting_config: config
          }
        })
        .eq('id', transformId)
    } catch (err) {
      console.error('Error saving lighting preference:', err)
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
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <LightingLens
          baseImageUrl={card?.result_image_url || card?.source_image_url}
          onLightingChange={handleLightingChange}
        />
      </main>
    </div>
  )
}
