'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Camera,
  Upload,
  Stethoscope,
  Dumbbell,
  Building2,
  Compass,
  Check,
  Shield,
  Zap,
  Crown,
} from 'lucide-react'
import { useOnboarding, UserIntent } from '@/src/hooks/useOnboarding'

const TOTAL_STEPS = 4

export default function OnboardingPage() {
  const router = useRouter()
  const {
    state,
    loading,
    nextStep,
    prevStep,
    setUserIntent,
    setPhotoUploaded,
    completeOnboarding,
    skipOnboarding,
  } = useOnboarding()

  const [localStep, setLocalStep] = useState(0)
  const [selectedIntent, setSelectedIntent] = useState<UserIntent | null>(null)

  useEffect(() => {
    if (!loading && state.completed) {
      router.push('/dashboard')
    }
  }, [loading, state.completed, router])

  useEffect(() => {
    if (!loading) {
      setLocalStep(state.currentStep)
      setSelectedIntent(state.userIntent)
    }
  }, [loading, state.currentStep, state.userIntent])

  const handleNext = async () => {
    if (localStep === 1 && selectedIntent) {
      await setUserIntent(selectedIntent)
    }
    if (localStep < TOTAL_STEPS - 1) {
      setLocalStep(localStep + 1)
      await nextStep()
    } else {
      await completeOnboarding()
      router.push('/dashboard')
    }
  }

  const handleBack = async () => {
    if (localStep > 0) {
      setLocalStep(localStep - 1)
      await prevStep()
    }
  }

  const handleSkip = async () => {
    await skipOnboarding()
    router.push('/dashboard')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-cyan-500 border-t-transparent animate-spin" />
      </div>
    )
  }

  const intentOptions = [
    {
      id: 'cosmetic_procedures' as UserIntent,
      title: 'Considering Cosmetic Procedures',
      description: 'Visualize potential results before making decisions',
      icon: Stethoscope,
      gradient: 'from-purple-500 to-pink-500',
    },
    {
      id: 'fitness_goals' as UserIntent,
      title: 'Fitness Transformation Goals',
      description: 'See your future fitness progress and stay motivated',
      icon: Dumbbell,
      gradient: 'from-green-500 to-teal-500',
    },
    {
      id: 'clinic_use' as UserIntent,
      title: 'Professional Clinic Use',
      description: 'Show patients realistic outcome previews',
      icon: Building2,
      gradient: 'from-blue-500 to-indigo-500',
    },
    {
      id: 'exploring' as UserIntent,
      title: 'Just Exploring',
      description: 'Curious about what AI visualization can do',
      icon: Compass,
      gradient: 'from-orange-500 to-amber-500',
    },
  ]

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="p-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold gradient-text">Magic Mirror</span>
        </Link>
        <button
          onClick={handleSkip}
          className="text-white/60 hover:text-white text-sm transition"
        >
          Skip for now
        </button>
      </header>

      {/* Progress bar */}
      <div className="px-4 py-2">
        <div className="max-w-md mx-auto">
          <div className="flex items-center gap-2">
            {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
              <div
                key={i}
                className={`flex-1 h-1.5 rounded-full transition-all ${
                  i <= localStep
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500'
                    : 'bg-white/10'
                }`}
              />
            ))}
          </div>
          <p className="text-center text-white/40 text-sm mt-2">
            Step {localStep + 1} of {TOTAL_STEPS}
          </p>
        </div>
      </div>

      {/* Content */}
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-2xl">
          {/* Step 0: Welcome */}
          {localStep === 0 && (
            <div className="text-center animate-fadeIn">
              <div className="relative w-32 h-32 mx-auto mb-8">
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 animate-pulse opacity-50" />
                <div className="absolute inset-2 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
                  <Sparkles className="w-16 h-16 text-white" />
                </div>
                {/* Orbiting dots */}
                <div className="absolute inset-0 animate-spin" style={{ animationDuration: '8s' }}>
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-cyan-400" />
                </div>
                <div className="absolute inset-0 animate-spin" style={{ animationDuration: '12s', animationDirection: 'reverse' }}>
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-blue-400" />
                </div>
              </div>

              <h1 className="text-4xl font-bold text-white mb-4">
                Welcome to <span className="gradient-text">Magic Mirror</span>
              </h1>
              <p className="text-lg text-white/70 mb-8 max-w-md mx-auto">
                Your AI-powered transformation visualization platform. See your future self
                with realistic, science-based previews.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
                <div className="flex items-center gap-2 text-white/60">
                  <Shield className="w-5 h-5 text-green-400" />
                  <span>Privacy First</span>
                </div>
                <div className="flex items-center gap-2 text-white/60">
                  <Zap className="w-5 h-5 text-yellow-400" />
                  <span>Instant Results</span>
                </div>
                <div className="flex items-center gap-2 text-white/60">
                  <Crown className="w-5 h-5 text-purple-400" />
                  <span>Clinical Grade</span>
                </div>
              </div>
            </div>
          )}

          {/* Step 1: Intent Selection */}
          {localStep === 1 && (
            <div className="animate-fadeIn">
              <h2 className="text-3xl font-bold text-white text-center mb-4">
                What brings you here?
              </h2>
              <p className="text-white/60 text-center mb-8">
                Help us personalize your experience
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {intentOptions.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => setSelectedIntent(option.id)}
                    className={`glass-card p-6 text-left transition-all ${
                      selectedIntent === option.id
                        ? 'ring-2 ring-cyan-500 bg-cyan-500/10'
                        : 'hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${option.gradient} flex items-center justify-center flex-shrink-0`}>
                        <option.icon className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-white mb-1">{option.title}</h3>
                        <p className="text-sm text-white/60">{option.description}</p>
                      </div>
                      {selectedIntent === option.id && (
                        <Check className="w-5 h-5 text-cyan-400 flex-shrink-0" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Photo Upload (Optional) */}
          {localStep === 2 && (
            <div className="animate-fadeIn text-center">
              <h2 className="text-3xl font-bold text-white mb-4">
                Ready for your first look?
              </h2>
              <p className="text-white/60 mb-8 max-w-md mx-auto">
                Upload a photo to see a quick transformation preview. This is optional -
                you can always do this later.
              </p>

              <div className="glass-card p-8 max-w-md mx-auto mb-6">
                <div className="border-2 border-dashed border-white/20 rounded-xl p-8 hover:border-cyan-500/50 transition cursor-pointer">
                  <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4">
                    <Camera className="w-10 h-10 text-white/40" />
                  </div>
                  <p className="text-white/60 mb-4">
                    Drag & drop or click to upload
                  </p>
                  <div className="flex items-center justify-center gap-4">
                    <button className="btn-secondary flex items-center gap-2">
                      <Camera className="w-4 h-4" />
                      Take Photo
                    </button>
                    <button className="btn-secondary flex items-center gap-2">
                      <Upload className="w-4 h-4" />
                      Upload
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-4 text-sm text-white/50">
                  <Shield className="w-4 h-4" />
                  <span>Your photos are processed securely and never shared</span>
                </div>
              </div>

              <button
                onClick={handleNext}
                className="text-white/60 hover:text-white transition"
              >
                Skip this step
              </button>
            </div>
          )}

          {/* Step 3: Choose Your Path */}
          {localStep === 3 && (
            <div className="animate-fadeIn text-center">
              <h2 className="text-3xl font-bold text-white mb-4">
                You&apos;re all set!
              </h2>
              <p className="text-white/60 mb-8 max-w-md mx-auto">
                Start with 3 free transformations to explore what Magic Mirror can do.
                Upgrade anytime for unlimited access.
              </p>

              <div className="glass-card p-6 max-w-md mx-auto mb-8">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                    <Zap className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-left">
                    <h3 className="font-semibold text-white">Free Tier</h3>
                    <p className="text-sm text-white/60">3 transformations to start</p>
                  </div>
                </div>

                <ul className="space-y-2 text-left mb-4">
                  <li className="flex items-center gap-2 text-white/70">
                    <Check className="w-4 h-4 text-green-400" />
                    AI-powered transformations
                  </li>
                  <li className="flex items-center gap-2 text-white/70">
                    <Check className="w-4 h-4 text-green-400" />
                    Multiple lighting previews
                  </li>
                  <li className="flex items-center gap-2 text-white/70">
                    <Check className="w-4 h-4 text-green-400" />
                    Basic capability analysis
                  </li>
                </ul>

                <Link
                  href="/pricing"
                  className="text-cyan-400 hover:text-cyan-300 text-sm transition"
                >
                  View all plans →
                </Link>
              </div>

              <p className="text-white/40 text-sm">
                No credit card required to start
              </p>
            </div>
          )}
        </div>
      </main>

      {/* Footer navigation */}
      <footer className="p-4">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <button
            onClick={handleBack}
            disabled={localStep === 0}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
              localStep === 0
                ? 'text-white/20 cursor-not-allowed'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <button
            onClick={handleNext}
            disabled={localStep === 1 && !selectedIntent}
            className={`btn-primary flex items-center gap-2 ${
              localStep === 1 && !selectedIntent ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            {localStep === TOTAL_STEPS - 1 ? 'Get Started' : 'Continue'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </footer>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.4s ease-out;
        }
      `}</style>
    </div>
  )
}
