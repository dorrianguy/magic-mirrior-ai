'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Loader2 } from 'lucide-react'
import CapabilityGraphViewer from '@/src/components/CapabilityGraphViewer'
import { createClient } from '@/lib/supabase'

export default function CapabilityGraphPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function checkAuth() {
      try {
        const supabase = createClient()

        const { data: { user: userData } } = await supabase.auth.getUser()
        if (!userData) {
          router.push('/login')
          return
        }

        setUser(userData)
      } catch (err: any) {
        console.error('Error checking auth:', err)
        setError(err.message || 'Failed to authenticate')
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [router])

  const handleExport = async (format: 'arKit' | 'mediaPipe' | 'openCV') => {
    console.log(`Exporting capability graph as ${format}`)
    // Export logic is handled in the component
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
              href="/dashboard"
              className="flex items-center gap-2 text-white/70 hover:text-white transition"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Dashboard</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Info banner */}
        <div className="mb-6 glass-card p-4 border-l-4 border-violet-500">
          <h3 className="text-white font-medium mb-2">Your Aesthetic Capability Graph</h3>
          <p className="text-white/80 text-sm">
            This is your unique visual identity profile. It contains insights about what flatters
            your features, optimal camera angles, harmonizing colors, and more. Export it to use
            with 3rd party apps like hair try-on, makeup simulators, or glasses finders.
          </p>
        </div>

        <CapabilityGraphViewer
          userId={user?.id || ''}
          onExport={handleExport}
        />

        {/* How to use section */}
        <div className="mt-8 glass-card p-6">
          <h3 className="text-xl font-bold text-white mb-4">How to Use Your Capability Graph</h3>

          <div className="space-y-4">
            <div>
              <h4 className="text-white font-medium mb-2">For Personal Style</h4>
              <p className="text-white/70 text-sm">
                Use the color recommendations when shopping for clothes, choosing makeup palettes,
                or selecting accessories. The glasses and hairstyle suggestions are personalized to
                your face shape.
              </p>
            </div>

            <div>
              <h4 className="text-white font-medium mb-2">For Better Photos</h4>
              <p className="text-white/70 text-sm">
                The best angles guide shows exactly how to position your head for the most flattering
                photos. Practice these angles to always look your best on camera.
              </p>
            </div>

            <div>
              <h4 className="text-white font-medium mb-2">For App Integration</h4>
              <p className="text-white/70 text-sm">
                Export your graph in ARKit, MediaPipe, or OpenCV formats to use with compatible apps.
                This way you scan your face once, and every app has accurate data about your features.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
