'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Loader2, Users, Shield } from 'lucide-react'
import PrivateReactionRoom from '@/src/components/PrivateReactionRoom'
import ProtectedConsultation from '@/src/components/ProtectedConsultation'
import { createClient } from '@/lib/supabase'

export default function SharePage() {
  const params = useParams()
  const router = useRouter()
  const transformId = params.id as string

  const [loading, setLoading] = useState(true)
  const [card, setCard] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [activeMode, setActiveMode] = useState<'reactions' | 'consultation'>('reactions')
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    async function loadCard() {
      try {
        const supabase = createClient()

        const { data: { user: userData } } = await supabase.auth.getUser()
        if (!userData) {
          router.push('/login')
          return
        }

        setUser(userData)

        const { data, error } = await supabase
          .from('mirror_cards')
          .select('*')
          .eq('id', transformId)
          .eq('user_id', userData.id)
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

  const imageUrls = [
    card?.source_image_url,
    card?.result_image_url
  ].filter(Boolean)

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

            {/* Mode switcher */}
            <div className="flex items-center gap-2 bg-white/5 rounded-lg p-1">
              <button
                onClick={() => setActiveMode('reactions')}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition ${
                  activeMode === 'reactions'
                    ? 'bg-cyan-500 text-white'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                <Users className="w-4 h-4" />
                <span className="hidden sm:inline">Reaction Room</span>
              </button>
              <button
                onClick={() => setActiveMode('consultation')}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition ${
                  activeMode === 'consultation'
                    ? 'bg-cyan-500 text-white'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                <Shield className="w-4 h-4" />
                <span className="hidden sm:inline">Protected Share</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Info banner */}
        <div className="mb-6 glass-card p-4 border-l-4 border-cyan-500">
          <p className="text-white/80 text-sm">
            {activeMode === 'reactions' ? (
              <>
                Share your transformation with trusted contacts and get AI-mediated feedback.
                Your privacy is protected and feedback is summarized constructively.
              </>
            ) : (
              <>
                Share with clinics using anti-leak protection: watermarks, view limits, and access codes.
                Perfect for professional consultations while maintaining your privacy.
              </>
            )}
          </p>
        </div>

        {activeMode === 'reactions' ? (
          <PrivateReactionRoom
            userId={user?.id || ''}
            transformationId={transformId}
            imageUrls={imageUrls}
          />
        ) : (
          <ProtectedConsultation
            cardId={transformId}
            imageUrl={card?.result_image_url || card?.source_image_url || ''}
            clinicName={undefined}
            clinicLogo={undefined}
            isHIPAACompliant={false}
            maxViews={5}
            expiresInHours={24}
          />
        )}
      </main>
    </div>
  )
}
