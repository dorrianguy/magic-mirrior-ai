'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Sparkles,
  Camera,
  Plus,
  Clock,
  Trash2,
  Share2,
  Download,
  Heart,
  Settings,
  LogOut,
  User,
  ChevronRight,
  Zap,
  Shield,
  MessageCircle,
  TrendingUp,
  Activity,
  BarChart3,
  Lightbulb,
  Bot,
  Image as ImageIcon,
} from 'lucide-react'
import { createClient, UserProfile, MirrorCard } from '@/lib/supabase'

interface UsageStats {
  transformsThisMonth: number
  transformsAllTime: number
  mostUsedFeature: string
}

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [cards, setCards] = useState<MirrorCard[]>([])
  const [usageStats, setUsageStats] = useState<UsageStats>({
    transformsThisMonth: 0,
    transformsAllTime: 0,
    mostUsedFeature: 'None yet',
  })
  const [showAgentChat, setShowAgentChat] = useState(false)

  useEffect(() => {
    const loadDashboardData = async () => {
      const supabase = createClient()

      // Check authentication
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        router.push('/login')
        return
      }

      setUser(user)

      // Fetch user profile
      const { data: profileData } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (profileData) {
        setProfile(profileData)
      }

      // Fetch recent mirror cards (limit to 6 most recent)
      const { data: cardsData } = await supabase
        .from('mirror_cards')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(6)

      if (cardsData) {
        setCards(cardsData)

        // Calculate usage stats
        const stats = calculateUsageStats(cardsData)
        setUsageStats(stats)
      }

      setLoading(false)
    }

    loadDashboardData()
  }, [router])

  const calculateUsageStats = (cards: MirrorCard[]): UsageStats => {
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    // Count transforms this month
    const transformsThisMonth = cards.filter(card =>
      new Date(card.created_at) >= startOfMonth
    ).length

    // Get most used transformation type
    const typeCounts: Record<string, number> = {}
    cards.forEach(card => {
      const summary = card.transformation_summary as any
      const type = summary?.type || 'Unknown'
      typeCounts[type] = (typeCounts[type] || 0) + 1
    })

    const mostUsedFeature = Object.entries(typeCounts).length > 0
      ? Object.entries(typeCounts).sort((a, b) => b[1] - a[1])[0][0]
      : 'None yet'

    return {
      transformsThisMonth,
      transformsAllTime: cards.length,
      mostUsedFeature,
    }
  }

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  const handleDeleteCard = async (cardId: string) => {
    const supabase = createClient()
    await supabase.from('mirror_cards').delete().eq('id', cardId)
    setCards(cards.filter(c => c.id !== cardId))
  }

  const handleToggleFavorite = async (cardId: string, currentFavorite: boolean) => {
    const supabase = createClient()
    await supabase
      .from('mirror_cards')
      .update({ favorite: !currentFavorite })
      .eq('id', cardId)

    setCards(cards.map(c =>
      c.id === cardId ? { ...c, favorite: !currentFavorite } : c
    ))
  }

  const getPlanBadgeColor = (tier: string) => {
    switch (tier) {
      case 'clinic':
        return 'bg-gradient-to-r from-purple-500 to-pink-500'
      case 'pro':
        return 'bg-gradient-to-r from-cyan-500 to-blue-500'
      case 'basic':
        return 'bg-gradient-to-r from-green-500 to-teal-500'
      default:
        return 'bg-gradient-to-r from-slate-500 to-slate-600'
    }
  }

  const getPlanLimit = (tier: string) => {
    switch (tier) {
      case 'clinic':
        return 'Unlimited'
      case 'pro':
        return 'Unlimited'
      case 'basic':
        return '50/month'
      default:
        return '5 total'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-cyan-500 border-t-transparent animate-spin" />
      </div>
    )
  }

  const quickActions = [
    {
      id: 'transform',
      name: 'New Transformation',
      description: 'Create a new body transformation',
      icon: ImageIcon,
      href: '/transform',
      gradient: 'from-cyan-500 to-blue-500',
    },
    {
      id: 'capability',
      name: 'Capability Graph',
      description: 'View your transformation capabilities',
      icon: BarChart3,
      href: '/features/capability-graph',
      gradient: 'from-purple-500 to-pink-500',
    },
    {
      id: 'lighting',
      name: 'Lighting Lens',
      description: 'Analyze lighting and harmony',
      icon: Lightbulb,
      href: '/features/lighting',
      gradient: 'from-yellow-500 to-orange-500',
    },
    {
      id: 'copilot',
      name: 'Co-Pilot',
      description: 'AI-guided transformation assistance',
      icon: Bot,
      href: '/features/copilot',
      gradient: 'from-green-500 to-teal-500',
    },
  ]

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-card border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/dashboard" className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold gradient-text">Magic Mirror</span>
            </Link>

            <div className="flex items-center gap-4">
              {/* Plan badge */}
              {profile && (
                <div className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg ${getPlanBadgeColor(profile.subscription_tier)} text-white text-sm font-semibold`}>
                  {profile.subscription_tier.toUpperCase()}
                </div>
              )}

              {/* Usage indicator */}
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 text-sm">
                <Zap className="w-4 h-4 text-cyan-400" />
                <span className="text-white/70">
                  {profile?.subscription_tier === 'free'
                    ? `${profile.transformations_today || 0}/5 transforms used`
                    : getPlanLimit(profile?.subscription_tier || 'free')
                  }
                </span>
              </div>

              {/* Agent chat toggle */}
              <button
                onClick={() => setShowAgentChat(!showAgentChat)}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition text-white/70 hover:text-white"
              >
                <MessageCircle className="w-5 h-5" />
              </button>

              {/* Settings */}
              <Link
                href="/settings"
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition text-white/70 hover:text-white"
              >
                <Settings className="w-5 h-5" />
              </Link>

              {/* User menu */}
              <div className="relative group">
                <button className="flex items-center gap-2 p-2 rounded-lg bg-white/5 hover:bg-white/10 transition">
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt="Avatar"
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
                      <User className="w-4 h-4 text-white" />
                    </div>
                  )}
                </button>

                <div className="absolute right-0 top-full mt-2 w-48 glass-card p-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                  <div className="px-3 py-2 border-b border-white/10 mb-2">
                    <p className="text-sm text-white font-medium truncate">
                      {profile?.name || user?.email}
                    </p>
                    <p className="text-xs text-white/50 capitalize">
                      {profile?.subscription_tier || 'Free'} Plan
                    </p>
                  </div>
                  <Link
                    href="/settings"
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-white/70 hover:bg-white/5 hover:text-white transition"
                  >
                    <Settings className="w-4 h-4" />
                    Settings
                  </Link>
                  <button
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-white/70 hover:bg-white/5 hover:text-white transition"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            Welcome back{profile?.name ? `, ${profile.name}` : ''}
          </h1>
          <p className="text-white/60">What transformation would you like to visualize today?</p>
        </div>

        {/* Usage Stats Widget */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                <Activity className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{usageStats.transformsThisMonth}</p>
                <p className="text-sm text-white/60">This Month</p>
              </div>
            </div>
          </div>

          <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{usageStats.transformsAllTime}</p>
                <p className="text-sm text-white/60">Total Transforms</p>
              </div>
            </div>
          </div>

          <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <p className="text-lg font-bold text-white truncate">{usageStats.mostUsedFeature}</p>
                <p className="text-sm text-white/60">Most Used</p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions Grid */}
        <div className="mb-12">
          <h2 className="text-xl font-bold text-white mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {quickActions.map((action) => (
              <Link
                key={action.id}
                href={action.href}
                className="glass-card p-6 card-hover group"
              >
                <div className="flex flex-col items-center text-center gap-3">
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${action.gradient} flex items-center justify-center`}>
                    <action.icon className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white group-hover:text-cyan-400 transition mb-1">
                      {action.name}
                    </h3>
                    <p className="text-xs text-white/60">{action.description}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-white/40 opacity-0 group-hover:opacity-100 transition" />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Transformations */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-white">Recent Transformations</h2>
            {cards.length > 6 && (
              <Link
                href="/gallery"
                className="text-sm text-cyan-400 hover:text-cyan-300 transition flex items-center gap-1"
              >
                View All
                <ChevronRight className="w-4 h-4" />
              </Link>
            )}
          </div>

          {cards.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {cards.map((card) => (
                <div key={card.id} className="glass-card overflow-hidden card-hover group">
                  {/* Image */}
                  <div className="relative aspect-[4/3] bg-gradient-to-br from-slate-800 to-slate-900">
                    {card.thumbnail_url || card.result_image_url ? (
                      <img
                        src={card.thumbnail_url || card.result_image_url || ''}
                        alt="Transformation"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Camera className="w-12 h-12 text-white/20" />
                      </div>
                    )}

                    {/* Overlay on hover */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-4">
                      <button
                        onClick={() => {/* TODO: Implement share */}}
                        className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition text-white"
                      >
                        <Share2 className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => {/* TODO: Implement download */}}
                        className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition text-white"
                      >
                        <Download className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleDeleteCard(card.id)}
                        className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition text-white"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Favorite badge */}
                    <button
                      onClick={() => handleToggleFavorite(card.id, card.favorite)}
                      className="absolute top-3 right-3 z-10"
                    >
                      <Heart
                        className={`w-5 h-5 ${
                          card.favorite
                            ? 'text-red-400 fill-red-400'
                            : 'text-white/60 hover:text-red-400'
                        } transition`}
                      />
                    </button>
                  </div>

                  {/* Info */}
                  <div className="p-4">
                    <h3 className="font-medium text-white mb-1">
                      {(card.transformation_summary as any)?.type || 'Transformation'}
                    </h3>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-white/60">
                        {card.symmetry_score ? `Symmetry: ${card.symmetry_score}%` : 'Processing...'}
                      </span>
                      <span className="text-white/40 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(card.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Add new card - only show if less than 6 cards */}
              {cards.length < 6 && (
                <Link
                  href="/transform"
                  className="glass-card min-h-[300px] flex flex-col items-center justify-center gap-4 text-white/40 hover:text-cyan-400 hover:border-cyan-500/30 transition cursor-pointer"
                >
                  <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center">
                    <Plus className="w-8 h-8" />
                  </div>
                  <span className="font-medium">New Transformation</span>
                </Link>
              )}
            </div>
          ) : (
            <div className="glass-card p-12 text-center">
              <Camera className="w-16 h-16 text-white/20 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No transformations yet</h3>
              <p className="text-white/60 mb-6">
                Start your first transformation to see your future self
              </p>
              <Link href="/transform" className="btn-primary inline-flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Create Transformation
              </Link>
            </div>
          )}
        </div>

        {/* Upgrade banner - only show if not on Clinic plan */}
        {profile && profile.subscription_tier !== 'clinic' && (
          <div className="glass-card p-6 mirror-glow">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="flex-1">
                <h3 className="text-xl font-bold text-white mb-2">
                  {profile.subscription_tier === 'free' && 'Unlock Unlimited Transformations'}
                  {profile.subscription_tier === 'basic' && 'Upgrade to Pro for More Features'}
                  {profile.subscription_tier === 'pro' && 'Go Clinic for Professional Tools'}
                </h3>
                <p className="text-white/60 mb-4">
                  {profile.subscription_tier === 'free' &&
                    'Upgrade to Pro for unlimited transformations, clinic exports, and priority processing.'
                  }
                  {profile.subscription_tier === 'basic' &&
                    'Get unlimited transformations, advanced features, and priority support.'
                  }
                  {profile.subscription_tier === 'pro' &&
                    'Access professional clinic tools, white-label options, and dedicated support.'
                  }
                </p>
                <div className="flex items-center gap-4 text-sm text-white/60">
                  <span className="flex items-center gap-1">
                    <Zap className="w-4 h-4 text-cyan-400" />
                    Unlimited transforms
                  </span>
                  <span className="flex items-center gap-1">
                    <Download className="w-4 h-4 text-cyan-400" />
                    PDF exports
                  </span>
                  <span className="flex items-center gap-1">
                    <Shield className="w-4 h-4 text-cyan-400" />
                    Priority support
                  </span>
                </div>
              </div>
              <Link href="/pricing" className="btn-primary whitespace-nowrap">
                {profile.subscription_tier === 'free' && 'Upgrade to Pro'}
                {profile.subscription_tier === 'basic' && 'Upgrade to Pro'}
                {profile.subscription_tier === 'pro' && 'Go Clinic'}
              </Link>
            </div>
          </div>
        )}
      </main>

      {/* Floating agent chat */}
      {showAgentChat && (
        <div className="fixed bottom-4 right-4 w-96 glass-card shadow-2xl z-50">
          <div className="flex items-center justify-between p-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h4 className="font-medium text-white">Mirror Guide</h4>
                <p className="text-xs text-green-400">Online</p>
              </div>
            </div>
            <button
              onClick={() => setShowAgentChat(false)}
              className="text-white/40 hover:text-white transition"
            >
              ✕
            </button>
          </div>

          <div className="h-80 p-4 overflow-y-auto">
            <div className="flex gap-3 mb-4">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div className="glass-card p-3 max-w-[80%]">
                <p className="text-sm text-white">
                  Hi! I&apos;m your Mirror Guide. I can help you choose the right transformation,
                  answer questions about procedures, or guide you through the process. What would
                  you like to explore today?
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-white/10">
            <div className="relative">
              <input
                type="text"
                placeholder="Ask me anything..."
                className="input-field pr-12"
              />
              <button className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-white">
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
