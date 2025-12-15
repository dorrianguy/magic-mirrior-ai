'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  Sparkles,
  Camera,
  Sliders,
  Share2,
  Shield,
  Zap,
  ArrowRight,
  Play,
  Check,
  Star,
  Users,
  Award,
  ChevronRight,
} from 'lucide-react'

/**
 * Features/Marketing Page
 * Full marketing page with features, stats, transformation types, and CTA
 */

const features = [
  {
    icon: Camera,
    title: 'Multi-View Capture',
    description: 'Capture front, side, and back views for comprehensive 360° transformation visualization.',
  },
  {
    icon: Sliders,
    title: 'Precise Controls',
    description: 'Fine-tune every aspect with realism controls, intensity sliders, and zone-specific adjustments.',
  },
  {
    icon: Sparkles,
    title: 'AI-Powered Results',
    description: 'State-of-the-art AI generates photorealistic transformations in seconds.',
  },
  {
    icon: Share2,
    title: 'Clinic Export',
    description: 'Generate professional PDF consultation packages to share with your healthcare provider.',
  },
  {
    icon: Shield,
    title: 'Privacy First',
    description: 'On-device processing keeps your photos private. Nothing leaves your device without consent.',
  },
  {
    icon: Zap,
    title: 'Real-Time Preview',
    description: 'See transformations update live as you adjust parameters with our AR preview mode.',
  },
]

const transformationTypes = [
  { name: 'Weight Changes', description: 'Visualize weight loss or gain' },
  { name: 'Breast Augmentation', description: 'Size and shape adjustments' },
  { name: 'Glute Enhancement', description: 'BBL and lifting visualization' },
  { name: 'Body Contouring', description: 'Liposuction and sculpting' },
  { name: 'Muscle Enhancement', description: 'Athletic body visualization' },
  { name: 'Tattoo Preview', description: 'See tattoos before commitment' },
]

const stats = [
  { value: '50K+', label: 'Transformations' },
  { value: '4.9', label: 'App Rating', icon: Star },
  { value: '500+', label: 'Clinic Partners' },
  { value: '99.9%', label: 'Uptime' },
]

export default function FeaturesPage() {
  const [isVideoPlaying, setIsVideoPlaying] = useState(false)

  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass-card border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold gradient-text">Magic Mirror</span>
            </Link>

            <div className="hidden md:flex items-center gap-8">
              <Link href="#features" className="text-white/70 hover:text-white transition">Features</Link>
              <Link href="#transformations" className="text-white/70 hover:text-white transition">Transformations</Link>
              <Link href="/pricing" className="text-white/70 hover:text-white transition">Pricing</Link>
              <Link href="#faq" className="text-white/70 hover:text-white transition">FAQ</Link>
            </div>

            <div className="flex items-center gap-4">
              <Link href="/login" className="text-white/70 hover:text-white transition">
                Sign In
              </Link>
              <Link href="/signup" className="btn-primary text-sm py-2 px-4">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cyan-500/10 border border-cyan-500/20 mb-8">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span className="text-sm text-cyan-400">AI-Powered Body Visualization</span>
            </div>

            <h1 className="text-5xl md:text-7xl font-bold mb-6">
              <span className="gradient-text">See Your</span>
              <br />
              <span className="text-white">Transformation</span>
            </h1>

            <p className="text-xl text-white/60 mb-8 max-w-2xl mx-auto">
              Professional-grade body transformation visualization for surgical planning,
              fitness goals, and aesthetic consultations. Powered by AI.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
              <Link href="/signup" className="btn-primary flex items-center gap-2 text-lg">
                Start Free Trial
                <ArrowRight className="w-5 h-5" />
              </Link>
              <button
                onClick={() => setIsVideoPlaying(true)}
                className="btn-secondary flex items-center gap-2 text-lg"
              >
                <Play className="w-5 h-5" />
                Watch Demo
              </button>
            </div>

            {/* Social proof */}
            <div className="flex items-center justify-center gap-8 text-sm text-white/40">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span>10,000+ users</span>
              </div>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4" />
                <span>HIPAA Compliant</span>
              </div>
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                ))}
                <span className="ml-1">4.9/5</span>
              </div>
            </div>
          </div>

          {/* Hero Image/Demo */}
          <div className="mt-16 relative">
            <div className="mirror-frame max-w-5xl mx-auto aspect-video bg-gradient-to-br from-slate-800/50 to-slate-900/50 flex items-center justify-center">
              <div className="text-center">
                <div className="w-20 h-20 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-4 cursor-pointer hover:bg-white/20 transition">
                  <Play className="w-10 h-10 text-white" />
                </div>
                <p className="text-white/60">Click to see Magic Mirror in action</p>
              </div>

              {/* Floating UI elements */}
              <div className="absolute -right-4 top-1/4 glass-card p-4 animate-float">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500" />
                  <div>
                    <div className="text-sm font-medium text-white">Weight Loss</div>
                    <div className="text-xs text-white/60">-25 lbs preview</div>
                  </div>
                </div>
              </div>

              <div className="absolute -left-4 bottom-1/4 glass-card p-4 animate-float" style={{ animationDelay: '0.5s' }}>
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-green-400" />
                  <span className="text-sm text-white">Realistic results</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 border-y border-white/5">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-4xl font-bold gradient-text mb-2 flex items-center justify-center gap-2">
                  {stat.icon && <stat.icon className="w-8 h-8 text-yellow-400 fill-yellow-400" />}
                  {stat.value}
                </div>
                <div className="text-white/60">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">
              Powerful Features for <span className="gradient-text">Every Need</span>
            </h2>
            <p className="text-white/60 max-w-2xl mx-auto">
              From personal fitness goals to professional surgical consultations,
              Magic Mirror provides the tools you need.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <div key={index} className="feature-card">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-cyan-400" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">{feature.title}</h3>
                <p className="text-white/60">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Transformation Types Section */}
      <section id="transformations" className="py-24 px-4 bg-white/[0.02]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">
              <span className="gradient-text">Transformation</span> Types
            </h2>
            <p className="text-white/60 max-w-2xl mx-auto">
              Visualize a wide range of body modifications with medical-grade accuracy.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {transformationTypes.map((type, index) => (
              <div
                key={index}
                className="glass-card p-6 flex items-center gap-4 card-hover cursor-pointer group"
              >
                <div className="w-3 h-3 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 group-hover:scale-150 transition" />
                <div>
                  <h3 className="font-semibold text-white group-hover:text-cyan-400 transition">
                    {type.name}
                  </h3>
                  <p className="text-sm text-white/60">{type.description}</p>
                </div>
                <ChevronRight className="w-5 h-5 text-white/40 ml-auto group-hover:text-cyan-400 group-hover:translate-x-1 transition" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="glass-card p-12 mirror-glow">
            <h2 className="text-4xl font-bold text-white mb-4">
              Ready to See Your <span className="gradient-text">Future Self?</span>
            </h2>
            <p className="text-white/60 mb-8 max-w-xl mx-auto">
              Join thousands of users who have visualized their transformations before committing.
              Start your free trial today.
            </p>
            <Link href="/signup" className="btn-primary inline-flex items-center gap-2 text-lg">
              Start Free Trial
              <ArrowRight className="w-5 h-5" />
            </Link>
            <p className="text-sm text-white/40 mt-4">No credit card required • Cancel anytime</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold gradient-text">Magic Mirror</span>
            </div>

            <div className="flex items-center gap-8 text-sm text-white/60">
              <Link href="/privacy" className="hover:text-white transition">Privacy</Link>
              <Link href="/terms" className="hover:text-white transition">Terms</Link>
              <Link href="/contact" className="hover:text-white transition">Contact</Link>
              <Link href="/blog" className="hover:text-white transition">Blog</Link>
            </div>

            <div className="text-sm text-white/40">
              © 2024 Magic Mirror AI. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
