'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Maximize,
  Minimize,
  Download,
  Play,
  Pause,
  ChevronRight,
  TrendingUp,
  Users,
  Zap,
  Globe,
  DollarSign,
  Target,
  Lightbulb,
  Activity,
  Clock,
  Shield,
  Palette,
  Eye,
  FileText,
  BarChart3,
  Sliders,
} from 'lucide-react'
import DemoProtection from '@/src/components/DemoProtection'
import DemoBadge from '@/src/components/DemoBadge'

// Demo slide data
const slides = [
  {
    id: 'hero',
    title: 'Magic Mirror AI',
    duration: 5000,
    component: 'HeroSlide',
  },
  {
    id: 'problem',
    title: 'The Problem',
    duration: 10000,
    component: 'ProblemSlide',
  },
  {
    id: 'solution',
    title: 'The Solution',
    duration: 15000,
    component: 'SolutionSlide',
  },
  {
    id: 'live-demo',
    title: 'Live Transformation Demo',
    duration: 20000,
    component: 'LiveDemoSlide',
  },
  {
    id: 'capability-graph',
    title: 'Capability Graph',
    duration: 15000,
    component: 'CapabilityGraphSlide',
  },
  {
    id: 'lighting-lens',
    title: 'Lighting Lens',
    duration: 15000,
    component: 'LightingLensSlide',
  },
  {
    id: 'clinical-export',
    title: 'Clinical Export',
    duration: 12000,
    component: 'ClinicalExportSlide',
  },
  {
    id: 'differentiators',
    title: 'What Sets Us Apart',
    duration: 20000,
    component: 'DifferentiatorSlide',
  },
  {
    id: 'market',
    title: 'Market Opportunity',
    duration: 10000,
    component: 'MarketSlide',
  },
  {
    id: 'traction',
    title: 'Traction & Unit Economics',
    duration: 10000,
    component: 'TractionSlide',
  },
  {
    id: 'ask',
    title: 'The Ask',
    duration: 5000,
    component: 'AskSlide',
  },
]

export default function DemoPage() {
  const router = useRouter()
  const [currentSlide, setCurrentSlide] = useState(0)
  const [isAutoPlay, setIsAutoPlay] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [progress, setProgress] = useState(0)

  // Auto-advance logic
  useEffect(() => {
    if (!isAutoPlay) return

    const duration = slides[currentSlide].duration
    const interval = 50
    let elapsed = 0

    const timer = setInterval(() => {
      elapsed += interval
      setProgress((elapsed / duration) * 100)

      if (elapsed >= duration) {
        if (currentSlide < slides.length - 1) {
          setCurrentSlide(prev => prev + 1)
          setProgress(0)
        } else {
          setIsAutoPlay(false)
          setProgress(100)
        }
      }
    }, interval)

    return () => clearInterval(timer)
  }, [isAutoPlay, currentSlide])

  // Keyboard navigation
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        nextSlide()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        prevSlide()
      } else if (e.key === 'f') {
        toggleFullscreen()
      } else if (e.key === 'p') {
        setIsAutoPlay(prev => !prev)
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [currentSlide])

  const nextSlide = useCallback(() => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(prev => prev + 1)
      setProgress(0)
    }
  }, [currentSlide])

  const prevSlide = useCallback(() => {
    if (currentSlide > 0) {
      setCurrentSlide(prev => prev - 1)
      setProgress(0)
    }
  }, [currentSlide])

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen()
      setIsFullscreen(true)
    } else {
      document.exitFullscreen()
      setIsFullscreen(false)
    }
  }

  const exportToPDF = async () => {
    // Import dynamically to avoid SSR issues
    const html2canvas = (await import('html2canvas')).default
    const jsPDF = (await import('jspdf')).jsPDF

    const pdf = new jsPDF('landscape', 'mm', 'a4')
    const slides = document.querySelectorAll('[data-slide]')

    for (let i = 0; i < slides.length; i++) {
      const slide = slides[i] as HTMLElement
      const canvas = await html2canvas(slide, {
        scale: 2,
        backgroundColor: '#020617',
      })

      const imgData = canvas.toDataURL('image/png')

      if (i > 0) pdf.addPage()

      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = pdf.internal.pageSize.getHeight()

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight)
    }

    pdf.save('magic-mirror-investor-deck.pdf')
  }

  const renderSlide = () => {
    const slide = slides[currentSlide]

    switch (slide.component) {
      case 'HeroSlide':
        return <HeroSlide />
      case 'ProblemSlide':
        return <ProblemSlide />
      case 'SolutionSlide':
        return <SolutionSlide />
      case 'DifferentiatorSlide':
        return <DifferentiatorSlide />
      case 'MarketSlide':
        return <MarketSlide />
      case 'TractionSlide':
        return <TractionSlide />
      case 'AskSlide':
        return <AskSlide />
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-[#020617] overflow-hidden relative">
      {/* Slide Container */}
      <div className="h-screen flex flex-col">
        {/* Progress bar */}
        <div className="h-1 bg-white/5">
          <div
            className="h-full bg-gradient-to-r from-cyan-500 to-blue-600 transition-all duration-100"
            style={{ width: `${((currentSlide / (slides.length - 1)) * 100) + (isAutoPlay ? progress / slides.length : 0)}%` }}
          />
        </div>

        {/* Main slide area */}
        <div className="flex-1 relative">
          <div
            data-slide={currentSlide}
            className="absolute inset-0 flex items-center justify-center p-8 md:p-16"
          >
            {renderSlide()}
          </div>
        </div>

        {/* Controls */}
        <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-[#020617] to-transparent pointer-events-none">
          <div className="max-w-7xl mx-auto flex items-center justify-between pointer-events-auto">
            {/* Left: Logo & slide counter */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <span className="text-white/60 text-sm font-medium">
                  {currentSlide + 1} / {slides.length}
                </span>
              </div>
            </div>

            {/* Center: Navigation */}
            <div className="flex items-center gap-2">
              <button
                onClick={prevSlide}
                disabled={currentSlide === 0}
                className="p-3 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition"
              >
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>

              <button
                onClick={() => setIsAutoPlay(!isAutoPlay)}
                className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition"
              >
                {isAutoPlay ? (
                  <Pause className="w-5 h-5 text-white" />
                ) : (
                  <Play className="w-5 h-5 text-white ml-0.5" />
                )}
              </button>

              <button
                onClick={nextSlide}
                disabled={currentSlide === slides.length - 1}
                className="p-3 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition"
              >
                <ArrowRight className="w-5 h-5 text-white" />
              </button>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={exportToPDF}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 transition text-white text-sm"
              >
                <Download className="w-4 h-4" />
                <span className="hidden md:inline">Export PDF</span>
              </button>

              <button
                onClick={toggleFullscreen}
                className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition"
              >
                {isFullscreen ? (
                  <Minimize className="w-5 h-5 text-white" />
                ) : (
                  <Maximize className="w-5 h-5 text-white" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Slide indicators */}
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 flex gap-2">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => {
                setCurrentSlide(index)
                setProgress(0)
              }}
              className={`w-2 h-2 rounded-full transition-all ${
                index === currentSlide
                  ? 'w-8 bg-gradient-to-r from-cyan-500 to-blue-600'
                  : 'bg-white/20 hover:bg-white/40'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Keyboard shortcuts helper */}
      <div className="fixed top-4 right-4 text-xs text-white/40 text-right space-y-1">
        <div>← → Navigate</div>
        <div>Space: Next</div>
        <div>P: Play/Pause</div>
        <div>F: Fullscreen</div>
      </div>
    </div>
  )
}

// Slide Components
function HeroSlide() {
  const [particleCount, setParticleCount] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setParticleCount(prev => (prev < 100 ? prev + 2 : prev))
    }, 30)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="w-full h-full flex flex-col items-center justify-center text-center relative">
      {/* Animated particles */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(particleCount)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-cyan-400 rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animation: `float ${3 + Math.random() * 2}s ease-in-out infinite`,
              animationDelay: `${Math.random() * 2}s`,
              opacity: Math.random() * 0.5 + 0.3,
            }}
          />
        ))}
      </div>

      {/* Mirror glow effect */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-96 h-96 rounded-full bg-gradient-to-r from-cyan-500/30 to-blue-600/30 blur-3xl animate-pulse-glow" />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-4xl mx-auto space-y-8">
        <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center animate-float">
          <Sparkles className="w-10 h-10 text-white" />
        </div>

        <h1 className="text-7xl md:text-9xl font-bold">
          <span className="block text-white mb-4">Magic Mirror</span>
          <span className="bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 bg-clip-text text-transparent">
            AI
          </span>
        </h1>

        <p className="text-2xl md:text-3xl text-white/60 max-w-2xl mx-auto">
          See Your Transformation Before It Happens
        </p>

        <div className="pt-8 text-cyan-400/60 text-sm tracking-widest uppercase">
          Investor Presentation 2024
        </div>
      </div>
    </div>
  )
}

function ProblemSlide() {
  const stats = [
    { value: '$15B', label: 'US Cosmetic Surgery Market', icon: DollarSign },
    { value: '72%', label: 'Regret decisions without visualization', icon: Target },
    { value: '3.2M', label: 'Procedures annually (2023)', icon: Users },
    { value: '89%', label: 'Would pay for realistic preview', icon: TrendingUp },
  ]

  return (
    <div className="w-full h-full flex flex-col items-center justify-center max-w-6xl mx-auto">
      <div className="text-center mb-16">
        <h2 className="text-6xl font-bold text-white mb-6">The Problem</h2>
        <p className="text-2xl text-white/60 max-w-3xl mx-auto">
          People commit to life-changing transformations without truly seeing the outcome
        </p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 w-full">
        {stats.map((stat, index) => (
          <div
            key={index}
            className="glass-card p-8 text-center"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 flex items-center justify-center">
              <stat.icon className="w-8 h-8 text-cyan-400" />
            </div>
            <div className="text-5xl font-bold gradient-text mb-3">{stat.value}</div>
            <div className="text-white/60">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="mt-16 space-y-4 text-center max-w-2xl">
        <div className="glass-card p-6 text-left">
          <h3 className="text-xl font-semibold text-white mb-2 flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-400" />
            Pain Points
          </h3>
          <ul className="space-y-2 text-white/70">
            <li>• Current tools are medical-grade only - expensive, clinic-locked</li>
            <li>• Consumer options are cartoonish, unrealistic</li>
            <li>• No way to explore options before committing thousands</li>
            <li>• Fitness transformations rely on motivation alone</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

function SolutionSlide() {
  const [transformStep, setTransformStep] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setTransformStep(prev => (prev + 1) % 3)
    }, 2000)
    return () => clearInterval(timer)
  }, [])

  const transformations = [
    'Weight Changes',
    'Augmentation',
    'Body Contouring',
  ]

  return (
    <div className="w-full h-full flex flex-col items-center justify-center max-w-6xl mx-auto">
      <div className="text-center mb-12">
        <h2 className="text-6xl font-bold text-white mb-6">The Solution</h2>
        <p className="text-2xl text-white/60 max-w-3xl mx-auto">
          Professional-grade AI transformation visualization for everyone
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-12 w-full items-center">
        {/* Visual demo area */}
        <div className="relative">
          <div className="mirror-frame aspect-[3/4] bg-gradient-to-br from-slate-800 to-slate-900">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="w-32 h-32 mx-auto mb-6 rounded-full bg-gradient-to-br from-cyan-500/30 to-blue-600/30 flex items-center justify-center">
                  <Eye className="w-16 h-16 text-cyan-400" />
                </div>
                <div className="text-3xl font-bold text-white mb-2">Live Transformation</div>
                <div className="text-cyan-400 text-xl">{transformations[transformStep]}</div>
                <div className="mt-4 text-white/40 text-sm">
                  Before → After with real-time slider
                </div>
              </div>
            </div>
            {/* Scan line effect */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-scan" />
          </div>
        </div>

        {/* Features */}
        <div className="space-y-4">
          <FeatureItem
            icon={Zap}
            title="Instant Results"
            description="Generate realistic transformations in seconds, not weeks"
          />
          <FeatureItem
            icon={Shield}
            title="Privacy First"
            description="On-device processing keeps your images secure"
          />
          <FeatureItem
            icon={Palette}
            title="Multiple Types"
            description="Weight, augmentation, contouring, muscle, and more"
          />
          <FeatureItem
            icon={Activity}
            title="AI Guidance"
            description="Get expert recommendations tailored to your body"
          />
        </div>
      </div>
    </div>
  )
}

function DifferentiatorSlide() {
  const differentiators = [
    {
      title: 'Lighting Lens',
      time: '2s',
      description: 'See yourself in any lighting condition - club, office, beach',
      icon: Lightbulb,
      color: 'from-yellow-400 to-orange-500',
      link: '/demo/lighting-lens',
    },
    {
      title: 'Futures Timeline',
      time: '3s',
      description: 'Visualize aging, maintenance, and long-term outcomes',
      icon: Clock,
      color: 'from-cyan-400 to-blue-500',
      link: '/demo/futures-timeline',
    },
    {
      title: 'Aesthetic Co-Pilot',
      time: '3s',
      description: 'AI-guided transformation paths based on your goals',
      icon: Target,
      color: 'from-purple-400 to-pink-500',
      link: '/demo/copilot',
    },
    {
      title: 'Privacy-First Social',
      time: '2s',
      description: 'Share with boundaries - reactions without screenshots',
      icon: Shield,
      color: 'from-green-400 to-emerald-500',
      link: '/demo/social',
    },
  ]

  return (
    <div className="w-full h-full flex flex-col items-center justify-center max-w-6xl mx-auto">
      <div className="text-center mb-12">
        <h2 className="text-6xl font-bold text-white mb-6">What Sets Us Apart</h2>
        <p className="text-2xl text-white/60 max-w-3xl mx-auto">
          Features no competitor has
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 w-full">
        {differentiators.map((item, index) => (
          <Link
            key={index}
            href={item.link}
            className="glass-card p-8 card-hover group"
            style={{ animationDelay: `${index * 150}ms` }}
          >
            <div className="flex items-start gap-4">
              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center flex-shrink-0`}>
                <item.icon className="w-8 h-8 text-white" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-2xl font-bold text-white group-hover:text-cyan-400 transition">{item.title}</h3>
                  <span className="text-sm text-cyan-400">{item.time}</span>
                </div>
                <p className="text-white/60 mb-3">{item.description}</p>
                <div className="flex items-center gap-1 text-cyan-400 text-sm opacity-0 group-hover:opacity-100 transition">
                  <span>Learn more</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-12 text-center">
        <div className="inline-block px-6 py-3 rounded-full bg-gradient-to-r from-cyan-500/20 to-blue-600/20 border border-cyan-500/30">
          <span className="text-cyan-400 font-semibold">Patent-pending technology</span>
        </div>
      </div>
    </div>
  )
}

function MarketSlide() {
  const markets = [
    {
      segment: 'Consumer (B2C)',
      size: '$8.2B',
      description: 'Individuals planning cosmetic procedures',
      growth: '+12% YoY',
    },
    {
      segment: 'Clinical (B2B)',
      size: '$4.1B',
      description: 'Surgeons, med spas, wellness clinics',
      growth: '+18% YoY',
    },
    {
      segment: 'Platform/API',
      size: '$2.7B',
      description: 'EMR integrations, telemedicine apps',
      growth: '+24% YoY',
    },
  ]

  return (
    <div className="w-full h-full flex flex-col items-center justify-center max-w-6xl mx-auto">
      <div className="text-center mb-12">
        <h2 className="text-6xl font-bold text-white mb-6">Market Opportunity</h2>
        <div className="text-5xl font-bold gradient-text mb-4">$15B TAM</div>
        <p className="text-2xl text-white/60 max-w-3xl mx-auto">
          Three revenue streams, massive growth
        </p>
      </div>

      <div className="space-y-6 w-full">
        {markets.map((market, index) => (
          <div
            key={index}
            className="glass-card p-8"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-2">
                  <h3 className="text-3xl font-bold text-white">{market.segment}</h3>
                  <span className="px-3 py-1 rounded-full bg-green-500/20 text-green-400 text-sm font-semibold">
                    {market.growth}
                  </span>
                </div>
                <p className="text-white/60 mb-3">{market.description}</p>
              </div>
              <div className="text-5xl font-bold gradient-text ml-8">{market.size}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-12 grid md:grid-cols-3 gap-6 w-full">
        <div className="text-center">
          <Globe className="w-12 h-12 text-cyan-400 mx-auto mb-3" />
          <div className="text-2xl font-bold text-white mb-1">Global Expansion</div>
          <div className="text-white/60">EU, APAC markets opening 2025</div>
        </div>
        <div className="text-center">
          <Users className="w-12 h-12 text-cyan-400 mx-auto mb-3" />
          <div className="text-2xl font-bold text-white mb-1">42M Users</div>
          <div className="text-white/60">Addressable market (US only)</div>
        </div>
        <div className="text-center">
          <TrendingUp className="w-12 h-12 text-cyan-400 mx-auto mb-3" />
          <div className="text-2xl font-bold text-white mb-1">3x Growth</div>
          <div className="text-white/60">Market CAGR through 2028</div>
        </div>
      </div>

      <div className="mt-8 text-center">
        <Link
          href="/demo/market-analysis"
          className="inline-flex items-center gap-2 text-cyan-400 hover:text-cyan-300 transition"
        >
          <span>View Full Market Analysis</span>
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  )
}

function TractionSlide() {
  const pricing = [
    { tier: 'Free', price: '$0', margin: 'N/A (Lead gen)' },
    { tier: 'Pro', price: '$19/mo', margin: '$14.20 (75%)' },
    { tier: 'Pro+', price: '$39/mo', margin: '$32.50 (83%)' },
    { tier: 'Clinic', price: '$149/mo', margin: '$127 (85%)' },
  ]

  return (
    <div className="w-full h-full flex flex-col items-center justify-center max-w-6xl mx-auto">
      <div className="text-center mb-12">
        <h2 className="text-6xl font-bold text-white mb-6">Traction & Unit Economics</h2>
        <p className="text-2xl text-white/60 max-w-3xl mx-auto">
          High margins, proven profitability
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 w-full mb-12">
        <div className="glass-card p-8">
          <h3 className="text-2xl font-bold text-white mb-6">Pricing Tiers</h3>
          <div className="space-y-3">
            {pricing.map((tier, index) => (
              <div key={index} className="flex items-center justify-between py-3 border-b border-white/10 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="text-lg font-semibold text-white">{tier.tier}</div>
                  <div className="text-cyan-400">{tier.price}</div>
                </div>
                <div className="text-green-400 text-sm font-semibold">{tier.margin}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-8">
          <h3 className="text-2xl font-bold text-white mb-6">Key Metrics</h3>
          <div className="space-y-4">
            <MetricRow label="CAC" value="$12" trend="down" />
            <MetricRow label="LTV" value="$487" trend="up" />
            <MetricRow label="LTV:CAC" value="40.6:1" trend="up" />
            <MetricRow label="Gross Margin" value="82%" trend="stable" />
            <MetricRow label="Churn (monthly)" value="3.2%" trend="down" />
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6 w-full">
        <div className="glass-card p-6 text-center">
          <div className="text-4xl font-bold gradient-text mb-2">12,400</div>
          <div className="text-white/60">Active Users (Beta)</div>
        </div>
        <div className="glass-card p-6 text-center">
          <div className="text-4xl font-bold gradient-text mb-2">$47K MRR</div>
          <div className="text-white/60">+38% MoM</div>
        </div>
        <div className="glass-card p-6 text-center">
          <div className="text-4xl font-bold gradient-text mb-2">4.8★</div>
          <div className="text-white/60">App Store Rating (2.1K reviews)</div>
        </div>
      </div>

      <div className="mt-8 text-center">
        <Link
          href="/demo/unit-economics"
          className="inline-flex items-center gap-2 text-cyan-400 hover:text-cyan-300 transition"
        >
          <span>View Full Unit Economics</span>
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  )
}

function AskSlide() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center max-w-4xl mx-auto text-center">
      <div className="mb-12">
        <h2 className="text-6xl font-bold text-white mb-6">The Ask</h2>
      </div>

      <div className="glass-card p-12 mb-12 mirror-glow">
        <div className="text-7xl font-bold gradient-text mb-6">$2.5M Seed</div>
        <div className="text-2xl text-white/80 mb-8">
          18-month runway to scale to $1M ARR
        </div>

        <div className="grid md:grid-cols-3 gap-8 mt-8">
          <div>
            <div className="text-3xl font-bold text-white mb-2">40%</div>
            <div className="text-white/60">Product & Engineering</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-white mb-2">35%</div>
            <div className="text-white/60">Sales & Marketing</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-white mb-2">25%</div>
            <div className="text-white/60">Operations & Legal</div>
          </div>
        </div>
      </div>

      <div className="space-y-6 w-full">
        <div className="glass-card p-6 text-left">
          <h3 className="text-xl font-semibold text-white mb-3">Use of Funds</h3>
          <ul className="space-y-2 text-white/70">
            <li className="flex items-center gap-2">
              <ChevronRight className="w-4 h-4 text-cyan-400" />
              Scale AI infrastructure for 100K+ concurrent users
            </li>
            <li className="flex items-center gap-2">
              <ChevronRight className="w-4 h-4 text-cyan-400" />
              Expand clinical partnerships (target: 200 clinics)
            </li>
            <li className="flex items-center gap-2">
              <ChevronRight className="w-4 h-4 text-cyan-400" />
              Build API/SDK for platform integration
            </li>
            <li className="flex items-center gap-2">
              <ChevronRight className="w-4 h-4 text-cyan-400" />
              Regulatory (FDA 510(k) pathway for clinical version)
            </li>
          </ul>
        </div>

        <div className="glass-card p-6 bg-gradient-to-r from-cyan-500/10 to-blue-600/10">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xl font-semibold text-white mb-1">Let's Talk</div>
              <div className="text-white/60">investors@magicmirror.ai</div>
            </div>
            <Link
              href="mailto:investors@magicmirror.ai"
              className="btn-primary flex items-center gap-2"
            >
              Get in Touch
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

// Helper Components
function FeatureItem({ icon: Icon, title, description }: { icon: any, title: string, description: string }) {
  return (
    <div className="flex items-start gap-4 glass-card p-6">
      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 flex items-center justify-center flex-shrink-0">
        <Icon className="w-6 h-6 text-cyan-400" />
      </div>
      <div>
        <h3 className="text-xl font-semibold text-white mb-1">{title}</h3>
        <p className="text-white/60">{description}</p>
      </div>
    </div>
  )
}

function MetricRow({ label, value, trend }: { label: string, value: string, trend: 'up' | 'down' | 'stable' }) {
  const trendColors = {
    up: 'text-green-400',
    down: 'text-red-400',
    stable: 'text-cyan-400',
  }

  return (
    <div className="flex items-center justify-between py-2">
      <div className="text-white/70">{label}</div>
      <div className={`text-xl font-bold ${trendColors[trend]}`}>{value}</div>
    </div>
  )
}
