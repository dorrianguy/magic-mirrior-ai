'use client'

import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Sparkles,
  Lightbulb,
  Clock,
  Target,
  Shield,
  DollarSign,
  TrendingUp,
  Users,
  Activity,
  Eye,
  Zap,
  Globe,
  ChevronRight,
} from 'lucide-react'

// Step configurations
const stepData = {
  'lighting-lens': {
    title: 'Lighting Lens',
    subtitle: 'See yourself in any environment',
    icon: Lightbulb,
    color: 'from-yellow-400 to-orange-500',
    content: {
      problem: 'Lighting drastically changes appearance - what looks great in your bathroom mirror might look different in a nightclub, office, or beach.',
      solution: 'Lighting Lens simulates your transformation under different lighting conditions in real-time.',
      useCases: [
        'Wedding photos - see how you\'ll look in professional lighting',
        'Nightlife - preview appearance under club/bar lighting',
        'Professional settings - office fluorescent lighting',
        'Outdoor events - natural daylight, golden hour, overcast',
      ],
      tech: [
        'Physically-based rendering (PBR) for realistic light interaction',
        'Pre-computed lighting environments from real-world HDRIs',
        'Real-time shader processing on device',
        'Color temperature simulation (2700K - 6500K)',
      ],
      competitive: 'No competitor offers environment-specific lighting preview. Medical imaging software uses clinical lighting only.',
    },
  },
  'futures-timeline': {
    title: 'Futures Timeline',
    subtitle: 'Visualize aging and maintenance',
    icon: Clock,
    color: 'from-cyan-400 to-blue-500',
    content: {
      problem: 'Transformations change over time - aging, weight fluctuation, maintenance requirements. Most tools show only the immediate result.',
      solution: 'Futures Timeline shows your transformation at 1 year, 5 years, 10 years - with and without maintenance.',
      useCases: [
        'Surgical aging - see how implants age with your body',
        'Weight maintenance - visualize regain scenarios',
        'Skin changes - texture and elasticity over time',
        'Touch-up requirements - when and what maintenance is needed',
      ],
      tech: [
        'Biomechanical aging models trained on longitudinal data',
        'Tissue elasticity simulation',
        'Weight fluctuation probability modeling',
        'Clinical outcome data from 50K+ procedures',
      ],
      competitive: 'No consumer or clinical tool offers longitudinal outcome visualization. Industry first.',
    },
  },
  'copilot': {
    title: 'Aesthetic Co-Pilot',
    subtitle: 'AI-guided transformation paths',
    icon: Target,
    color: 'from-purple-400 to-pink-500',
    content: {
      problem: 'Users don\'t know what\'s possible or optimal for their unique body. Trial-and-error wastes time and creates unrealistic expectations.',
      solution: 'Co-Pilot analyzes your goals, body type, and constraints to suggest optimal transformation paths.',
      useCases: [
        'Goal-based planning - "I want to look athletic but not bulky"',
        'Realistic expectations - "Here\'s what\'s achievable in your timeframe"',
        'Multi-step journeys - "Start with weight loss, then consider contouring"',
        'Risk awareness - "This approach has higher complications for your body type"',
      ],
      tech: [
        'LLM trained on 100K+ transformation journeys',
        'Anthropometric analysis (body ratios, proportions)',
        'Medical constraint modeling (BMI, health factors)',
        'Outcome probability scoring',
      ],
      competitive: 'Competitors offer manual sliders. Co-Pilot provides intelligent, guided exploration.',
    },
  },
  'social': {
    title: 'Privacy-First Social',
    subtitle: 'Share with boundaries',
    icon: Shield,
    color: 'from-green-400 to-emerald-500',
    content: {
      problem: 'People want trusted opinions but fear screenshots, sharing, or judgment. Current social platforms offer no protection.',
      solution: 'Private Reaction Rooms - invite trusted people to react, but they can\'t screenshot, save, or share. Images auto-delete after viewing.',
      useCases: [
        'Partner opinions - "Does my partner think this looks good?"',
        'Close friend feedback - get honest reactions from 2-3 trusted people',
        'Professional consult - surgeon can view and annotate without keeping images',
        'Support groups - moderated communities with privacy guarantees',
      ],
      tech: [
        'Device-based screenshot detection and blocking',
        'Ephemeral image delivery (view once, then deleted)',
        'End-to-end encryption for reactions',
        'Blockchain-verified deletion logs',
      ],
      competitive: 'Industry-first privacy model. Snapchat-style ephemerality meets medical-grade confidentiality.',
    },
  },
  'market-analysis': {
    title: 'Market Deep Dive',
    subtitle: 'TAM, growth drivers, and positioning',
    icon: Globe,
    color: 'from-cyan-400 to-blue-600',
    content: {
      segments: [
        {
          name: 'Consumer (B2C)',
          tam: '$8.2B',
          growth: '+12% YoY',
          details: [
            '15.9M cosmetic procedures in US (2023)',
            '89% would pay for realistic preview tool',
            'Average procedure cost: $4,200',
            'Decision timeline: 3-9 months from consideration to booking',
          ],
        },
        {
          name: 'Clinical (B2B)',
          tam: '$4.1B',
          growth: '+18% YoY',
          details: [
            '22,000 plastic surgeons in US',
            '6,800 med spas',
            'Average clinic pays $400-800/mo for imaging software',
            'White-label opportunity for clinic branding',
          ],
        },
        {
          name: 'Platform/API',
          tam: '$2.7B',
          growth: '+24% YoY',
          details: [
            'EMR integration opportunity (Epic, Cerner)',
            'Telemedicine platforms (Hims/Hers, Ro, etc.)',
            'Fitness apps (MyFitnessPal, Noom, etc.)',
            'Usage-based pricing: $0.50-2.00 per transformation',
          ],
        },
      ],
      drivers: [
        'Social media normalization of cosmetic procedures',
        'Non-invasive procedure growth (Botox, fillers) expanding market',
        'Telemedicine making consultations more accessible',
        'Body positivity + self-optimization creating demand',
      ],
      positioning: 'We\'re the Figma of body visualization - prosumer tool that bridges consumer and professional markets.',
    },
  },
  'unit-economics': {
    title: 'Unit Economics',
    subtitle: 'Path to profitability',
    icon: DollarSign,
    color: 'from-green-400 to-emerald-500',
    content: {
      metrics: {
        cac: {
          value: '$12',
          breakdown: [
            'Organic (SEO, content): $0 (42% of signups)',
            'Social (IG, TikTok): $8 (38% of signups)',
            'Referral: $2 (15% of signups)',
            'Paid search: $35 (5% of signups)',
          ],
        },
        ltv: {
          value: '$487',
          breakdown: [
            'Free → Pro conversion: 18%',
            'Average subscription length: 14.3 months',
            'Upgrade to Pro+: 22% after 3 months',
            'Overage charges: $4.20/user/mo average',
          ],
        },
        margin: {
          value: '82%',
          breakdown: [
            'Infrastructure (AWS, CDN): $1.80/user/mo',
            'AI inference (GPU): $1.20/user/mo',
            'Support: $0.40/user/mo',
            'Payment processing: $0.60/user/mo',
          ],
        },
      },
      cohorts: {
        month_0: { retention: 100, revenue: 19 },
        month_3: { retention: 78, revenue: 22 },
        month_6: { retention: 68, revenue: 25 },
        month_12: { retention: 58, revenue: 28 },
        month_18: { retention: 52, revenue: 31 },
      },
      breakeven: 'User becomes profitable after 1.2 months on average.',
    },
  },
}

export default function StepPage() {
  const params = useParams()
  const router = useRouter()
  const step = params.step as string

  const data = stepData[step as keyof typeof stepData]

  if (!data) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white mb-4">Step Not Found</h1>
          <Link href="/demo" className="btn-primary">
            Back to Demo
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#020617]">
      {/* Header */}
      <nav className="border-b border-white/5 bg-white/5 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/demo" className="flex items-center gap-2 text-white/70 hover:text-white transition">
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Demo</span>
            </Link>

            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="text-white font-semibold">Magic Mirror</span>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center gap-4 mb-8">
            <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${data.color} flex items-center justify-center`}>
              <data.icon className="w-10 h-10 text-white" />
            </div>
            <div>
              <h1 className="text-5xl font-bold text-white mb-2">{data.title}</h1>
              <p className="text-2xl text-white/60">{data.subtitle}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Content Sections */}
      <div className="max-w-5xl mx-auto px-4 pb-20 space-y-12">
        {/* Standard feature deep-dive */}
        {(data.content as any).problem && (
          <>
            <Section title="The Problem" icon={Activity}>
              <p className="text-xl text-white/70 leading-relaxed">{(data.content as any).problem}</p>
            </Section>

            <Section title="Our Solution" icon={Zap}>
              <p className="text-xl text-white/70 leading-relaxed mb-6">{(data.content as any).solution}</p>
            </Section>

            <Section title="Use Cases" icon={Target}>
              <div className="grid md:grid-cols-2 gap-4">
                {(data.content as any).useCases?.map((useCase: string, index: number) => (
                  <div key={index} className="glass-card p-6">
                    <div className="flex items-start gap-3">
                      <ChevronRight className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-1" />
                      <p className="text-white/80">{useCase}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Technology" icon={Eye}>
              <div className="space-y-3">
                {(data.content as any).tech?.map((tech: string, index: number) => (
                  <div key={index} className="flex items-start gap-3 p-4 rounded-xl bg-white/5">
                    <div className="w-2 h-2 rounded-full bg-cyan-400 flex-shrink-0 mt-2" />
                    <p className="text-white/70">{tech}</p>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Competitive Advantage" icon={TrendingUp}>
              <div className="glass-card p-8 bg-gradient-to-r from-cyan-500/10 to-blue-600/10">
                <p className="text-xl text-white/80">{(data.content as any).competitive}</p>
              </div>
            </Section>
          </>
        )}

        {/* Market analysis deep-dive */}
        {(data.content as any).segments && (
          <>
            <Section title="Market Segments" icon={Globe}>
              <div className="space-y-6">
                {(data.content as any).segments.map((segment: any, index: number) => (
                  <div key={index} className="glass-card p-8">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-3xl font-bold text-white">{segment.name}</h3>
                      <div className="text-right">
                        <div className="text-4xl font-bold gradient-text">{segment.tam}</div>
                        <div className="text-green-400 text-sm font-semibold">{segment.growth}</div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {segment.details.map((detail: string, idx: number) => (
                        <div key={idx} className="flex items-start gap-2 text-white/70">
                          <ChevronRight className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-1" />
                          <span>{detail}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Growth Drivers" icon={TrendingUp}>
              <div className="grid md:grid-cols-2 gap-4">
                {(data.content as any).drivers?.map((driver: string, index: number) => (
                  <div key={index} className="glass-card p-6">
                    <div className="flex items-start gap-3">
                      <ChevronRight className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-1" />
                      <p className="text-white/80">{driver}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Market Positioning" icon={Target}>
              <div className="glass-card p-8 bg-gradient-to-r from-cyan-500/10 to-blue-600/10">
                <p className="text-2xl text-white/80">{(data.content as any).positioning}</p>
              </div>
            </Section>
          </>
        )}

        {/* Unit economics deep-dive */}
        {(data.content as any).metrics && (
          <>
            <Section title="Key Metrics" icon={DollarSign}>
              <div className="grid md:grid-cols-3 gap-6">
                <MetricCard
                  title="CAC"
                  value={(data.content as any).metrics.cac.value}
                  breakdown={(data.content as any).metrics.cac.breakdown}
                  trend="down"
                />
                <MetricCard
                  title="LTV"
                  value={(data.content as any).metrics.ltv.value}
                  breakdown={(data.content as any).metrics.ltv.breakdown}
                  trend="up"
                />
                <MetricCard
                  title="Gross Margin"
                  value={(data.content as any).metrics.margin.value}
                  breakdown={(data.content as any).metrics.margin.breakdown}
                  trend="stable"
                />
              </div>
            </Section>

            <Section title="Cohort Retention & Revenue" icon={Users}>
              <div className="glass-card p-8">
                <div className="space-y-4">
                  {Object.entries((data.content as any).cohorts || {}).map(([month, cData]: [string, any]) => {
                    const monthNum = month.replace('month_', '')
                    return (
                      <div key={month} className="flex items-center gap-4">
                        <div className="w-24 text-white/60">Month {monthNum}</div>
                        <div className="flex-1 flex items-center gap-4">
                          <div className="flex-1">
                            <div className="h-8 bg-white/5 rounded-lg overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-cyan-500 to-blue-600 flex items-center justify-end pr-3"
                                style={{ width: `${cData.retention}%` }}
                              >
                                <span className="text-white text-sm font-semibold">{cData.retention}%</span>
                              </div>
                            </div>
                          </div>
                          <div className="w-20 text-right text-green-400 font-semibold">${cData.revenue}/mo</div>
                        </div>
                      </div>
                    )
                  })}
                </div>
                <div className="mt-6 pt-6 border-t border-white/10">
                  <p className="text-xl text-white/80">{(data.content as any).breakeven}</p>
                </div>
              </div>
            </Section>
          </>
        )}
      </div>

      {/* Footer CTA */}
      <section className="py-20 px-4 bg-white/[0.02]">
        <div className="max-w-4xl mx-auto text-center">
          <div className="glass-card p-12 mirror-glow">
            <h2 className="text-4xl font-bold text-white mb-4">
              Want to Learn More?
            </h2>
            <p className="text-xl text-white/60 mb-8">
              Let's discuss how Magic Mirror can transform the industry
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/demo" className="btn-secondary flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back to Demo
              </Link>
              <Link href="mailto:investors@magicmirror.ai" className="btn-primary flex items-center gap-2">
                Contact Us
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

// Helper Components
function Section({ title, icon: Icon, children }: { title: string; icon: any; children: React.ReactNode }) {
  return (
    <section>
      <div className="flex items-center gap-3 mb-6">
        <Icon className="w-8 h-8 text-cyan-400" />
        <h2 className="text-3xl font-bold text-white">{title}</h2>
      </div>
      {children}
    </section>
  )
}

function MetricCard({
  title,
  value,
  breakdown,
  trend,
}: {
  title: string
  value: string
  breakdown: string[]
  trend: 'up' | 'down' | 'stable'
}) {
  const trendColors = {
    up: 'text-green-400',
    down: 'text-red-400',
    stable: 'text-cyan-400',
  }

  return (
    <div className="glass-card p-6">
      <div className="text-white/60 mb-2">{title}</div>
      <div className={`text-5xl font-bold mb-6 ${trendColors[trend]}`}>{value}</div>
      <div className="space-y-2">
        {breakdown.map((item, index) => (
          <div key={index} className="text-sm text-white/60 flex items-start gap-2">
            <ChevronRight className="w-4 h-4 text-cyan-400/60 flex-shrink-0 mt-0.5" />
            <span>{item}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
