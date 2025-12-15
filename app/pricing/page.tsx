'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Sparkles,
  Check,
  X,
  ArrowRight,
  Zap,
  Shield,
  Clock,
  Download,
  Users,
  MessageCircle,
  Star,
} from 'lucide-react'
import { loadStripe } from '@stripe/stripe-js'
import { createClient } from '@/lib/supabase'

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!)

const plans = [
  {
    name: 'Free',
    price: 0,
    interval: 'forever',
    description: 'Try Magic Mirror before you commit',
    features: [
      { name: '5 transformations total', included: true },
      { name: 'Basic transformation types', included: true },
      { name: 'Low resolution output', included: true },
      { name: 'Watermarked exports', included: true },
      { name: 'Community support', included: true },
      { name: 'Multi-view capture', included: false },
      { name: 'AI agent guidance', included: false },
      { name: 'Clinic export (PDF)', included: false },
      { name: 'Priority processing', included: false },
    ],
    cta: 'Try 5 Free',
    ctaLink: '/signup',
    popular: false,
  },
  {
    name: 'Pro',
    price: 19,
    interval: 'month',
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID,
    description: 'For individuals serious about visualization',
    features: [
      { name: '300 transformations/month', included: true },
      { name: 'All transformation types', included: true },
      { name: 'Full HD resolution', included: true },
      { name: 'No watermarks', included: true },
      { name: 'Email support', included: true },
      { name: 'Multi-view capture', included: true },
      { name: 'AI agent guidance', included: true },
      { name: 'Clinic export (PDF)', included: false },
      { name: 'Priority processing', included: false },
    ],
    cta: 'Get Pro',
    popular: true,
    overage: '$0.05/transform after limit',
  },
  {
    name: 'Pro+',
    price: 39,
    interval: 'month',
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRO_PLUS_PRICE_ID,
    description: 'For power users who need more',
    features: [
      { name: '1,000 transformations/month', included: true },
      { name: 'All transformation types', included: true },
      { name: 'Full HD resolution', included: true },
      { name: 'No watermarks', included: true },
      { name: 'Priority support', included: true },
      { name: 'Multi-view capture', included: true },
      { name: 'AI agent guidance (advanced)', included: true },
      { name: 'Clinic export (PDF)', included: true },
      { name: 'Priority processing', included: true },
    ],
    cta: 'Get Pro+',
    popular: false,
    overage: '$0.04/transform after limit',
  },
  {
    name: 'Clinic',
    price: 149,
    interval: 'month',
    priceId: process.env.NEXT_PUBLIC_STRIPE_CLINIC_PRICE_ID,
    description: 'For medical professionals and clinics',
    features: [
      { name: '2,000 transforms/month × 5 users', included: true },
      { name: 'HIPAA-compliant storage', included: true },
      { name: 'White-label exports', included: true },
      { name: 'Custom branding', included: true },
      { name: 'API access', included: true },
      { name: 'Team accounts (5 users)', included: true },
      { name: 'Dedicated account manager', included: true },
      { name: 'Custom integrations', included: true },
      { name: 'SLA guarantee', included: true },
    ],
    cta: 'Contact Sales',
    ctaLink: '/contact',
    popular: false,
    overage: '$0.03/transform after limit',
  },
]

const testimonials = [
  {
    quote: 'Magic Mirror helped me visualize my goals and stay motivated throughout my weight loss journey.',
    author: 'Sarah M.',
    role: 'Lost 45 lbs',
    rating: 5,
  },
  {
    quote: 'As a plastic surgeon, this tool has revolutionized how I communicate with patients about expected outcomes.',
    author: 'Dr. James Chen',
    role: 'Board Certified Plastic Surgeon',
    rating: 5,
  },
  {
    quote: 'The AI guidance was incredibly helpful in choosing the right transformation approach for my body type.',
    author: 'Michelle K.',
    role: 'Fitness Enthusiast',
    rating: 5,
  },
]

const faqs = [
  {
    question: 'How accurate are the transformations?',
    answer: 'Our AI generates highly realistic previews based on medical-grade body modeling. While results are simulations, they provide an excellent representation of potential outcomes.',
  },
  {
    question: 'Is my data safe?',
    answer: 'Absolutely. We use bank-level encryption, and with our privacy mode, your images are processed entirely on-device without ever being uploaded to our servers.',
  },
  {
    question: 'Can I cancel anytime?',
    answer: 'Yes! You can cancel your subscription at any time with no cancellation fees. Your access will continue until the end of your billing period.',
  },
  {
    question: 'What transformation types are available?',
    answer: 'We support weight changes, breast augmentation/reduction, glute enhancement, body contouring, muscle enhancement, and tattoo previews.',
  },
]

export default function PricingPage() {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)
  const [billingInterval, setBillingInterval] = useState<'month' | 'year'>('month')

  const handleCheckout = async (priceId: string | undefined, planName: string) => {
    if (!priceId) return

    setLoading(planName)

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        router.push('/login?redirect=/pricing')
        return
      }

      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId,
          successUrl: `${window.location.origin}/dashboard?checkout=success`,
          cancelUrl: `${window.location.origin}/pricing`,
        }),
      })

      const { url } = await response.json()

      if (url) {
        window.location.href = url
      }
    } catch (error) {
      console.error('Checkout error:', error)
    } finally {
      setLoading(null)
    }
  }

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

      {/* Hero */}
      <section className="pt-32 pb-16 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Simple, Transparent <span className="gradient-text">Pricing</span>
          </h1>
          <p className="text-xl text-white/60 mb-8">
            Choose the plan that fits your transformation journey
          </p>

          {/* Billing toggle */}
          <div className="inline-flex items-center gap-4 p-1 rounded-xl bg-white/5">
            <button
              onClick={() => setBillingInterval('month')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                billingInterval === 'month'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingInterval('year')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
                billingInterval === 'year'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Yearly
              <span className="px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 text-xs">
                Save 20%
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Pricing cards */}
      <section className="pb-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`glass-card p-8 relative ${
                  plan.popular ? 'ring-2 ring-cyan-500 scale-105' : ''
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <span className="px-4 py-1 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-medium">
                      Most Popular
                    </span>
                  </div>
                )}

                <div className="text-center mb-6">
                  <h3 className="text-xl font-bold text-white mb-2">{plan.name}</h3>
                  <p className="text-white/60 text-sm mb-4">{plan.description}</p>
                  <div className="flex items-baseline justify-center gap-1">
                    <span className="text-4xl font-bold text-white">
                      ${billingInterval === 'year' && plan.price > 0
                        ? Math.round(plan.price * 0.8)
                        : plan.price}
                    </span>
                    {plan.price > 0 && (
                      <span className="text-white/60">/{billingInterval}</span>
                    )}
                  </div>
                  {plan.overage && (
                    <p className="text-xs text-cyan-400/80 mt-2">{plan.overage}</p>
                  )}
                </div>

                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-center gap-3">
                      {feature.included ? (
                        <Check className="w-5 h-5 text-cyan-400 flex-shrink-0" />
                      ) : (
                        <X className="w-5 h-5 text-white/20 flex-shrink-0" />
                      )}
                      <span className={feature.included ? 'text-white/80' : 'text-white/40'}>
                        {feature.name}
                      </span>
                    </li>
                  ))}
                </ul>

                {plan.ctaLink ? (
                  <Link
                    href={plan.ctaLink}
                    className={`block w-full text-center py-3 rounded-xl font-semibold transition ${
                      plan.popular
                        ? 'btn-primary'
                        : 'bg-white/10 hover:bg-white/20 text-white'
                    }`}
                  >
                    {plan.cta}
                  </Link>
                ) : (
                  <button
                    onClick={() => handleCheckout(plan.priceId, plan.name)}
                    disabled={loading === plan.name}
                    className={`w-full py-3 rounded-xl font-semibold transition flex items-center justify-center gap-2 ${
                      plan.popular
                        ? 'btn-primary'
                        : 'bg-white/10 hover:bg-white/20 text-white'
                    }`}
                  >
                    {loading === plan.name ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        {plan.cta}
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features comparison */}
      <section className="py-20 px-4 bg-white/[0.02]">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white text-center mb-12">
            Why Go <span className="gradient-text">Pro?</span>
          </h2>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="feature-card">
              <Zap className="w-8 h-8 text-cyan-400 mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">More Transformations</h3>
              <p className="text-white/60">
                Up to 1,000 transforms/month on Pro+. Need more? Pay-as-you-go overage.
              </p>
            </div>
            <div className="feature-card">
              <Shield className="w-8 h-8 text-cyan-400 mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">Privacy First</h3>
              <p className="text-white/60">
                On-device processing keeps your photos private and secure.
              </p>
            </div>
            <div className="feature-card">
              <MessageCircle className="w-8 h-8 text-cyan-400 mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">AI Guidance</h3>
              <p className="text-white/60">
                Get personalized recommendations from our AI agents.
              </p>
            </div>
            <div className="feature-card">
              <Download className="w-8 h-8 text-cyan-400 mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">Clinic Exports</h3>
              <p className="text-white/60">
                Generate professional PDF packages for healthcare consultations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-white text-center mb-12">
            Loved by <span className="gradient-text">Thousands</span>
          </h2>

          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((testimonial, index) => (
              <div key={index} className="glass-card p-6">
                <div className="flex gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <p className="text-white/80 mb-4">&quot;{testimonial.quote}&quot;</p>
                <div>
                  <p className="font-medium text-white">{testimonial.author}</p>
                  <p className="text-sm text-white/60">{testimonial.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 px-4 bg-white/[0.02]">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-white text-center mb-12">
            Frequently Asked <span className="gradient-text">Questions</span>
          </h2>

          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <div key={index} className="glass-card p-6">
                <h3 className="font-semibold text-white mb-2">{faq.question}</h3>
                <p className="text-white/60">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="glass-card p-12 mirror-glow">
            <h2 className="text-3xl font-bold text-white mb-4">
              Ready to See Your <span className="gradient-text">Future Self?</span>
            </h2>
            <p className="text-white/60 mb-8">
              Start your free trial today. No credit card required.
            </p>
            <Link href="/signup" className="btn-primary inline-flex items-center gap-2 text-lg">
              Get Started Free
              <ArrowRight className="w-5 h-5" />
            </Link>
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
