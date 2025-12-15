'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Lock, Sparkles } from 'lucide-react'

const DEMO_CODE = 'investor2024'

interface DemoProtectionProps {
  children: React.ReactNode
}

export default function DemoProtection({ children }: DemoProtectionProps) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    // Check if code is in URL params
    const urlCode = searchParams.get('code')
    if (urlCode === DEMO_CODE) {
      setIsAuthorized(true)
      // Store in sessionStorage for navigation
      sessionStorage.setItem('demo_authorized', 'true')
    } else {
      // Check sessionStorage
      const stored = sessionStorage.getItem('demo_authorized')
      if (stored === 'true') {
        setIsAuthorized(true)
      }
    }
  }, [searchParams])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (code === DEMO_CODE) {
      setIsAuthorized(true)
      sessionStorage.setItem('demo_authorized', 'true')
      setError('')
    } else {
      setError('Invalid access code. Please check with your investor relations contact.')
    }
  }

  if (isAuthorized) {
    return <>{children}</>
  }

  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
            <Sparkles className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">Magic Mirror AI</h1>
          <p className="text-white/60">Investor Demo Access</p>
        </div>

        {/* Access Form */}
        <div className="glass-card p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/20 flex items-center justify-center">
              <Lock className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white">Protected Demo</h2>
              <p className="text-sm text-white/60">Enter access code to continue</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="code" className="block text-sm font-medium text-white/80 mb-2">
                Access Code
              </label>
              <input
                id="code"
                type="password"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter demo access code"
                className="input-field"
                autoFocus
              />
              {error && (
                <p className="mt-2 text-sm text-red-400">{error}</p>
              )}
            </div>

            <button type="submit" className="btn-primary w-full">
              Access Demo
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-white/10">
            <p className="text-sm text-white/50 text-center">
              For investor access, contact:{' '}
              <a
                href="mailto:investors@magicmirror.ai"
                className="text-cyan-400 hover:text-cyan-300 transition"
              >
                investors@magicmirror.ai
              </a>
            </p>
          </div>
        </div>

        {/* Info */}
        <div className="mt-8 text-center">
          <p className="text-sm text-white/40">
            This demo contains confidential business information
          </p>
        </div>
      </div>
    </div>
  )
}
