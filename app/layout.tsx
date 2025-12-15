import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Magic Mirror AI - Body Transformation Visualization',
  description: 'Professional AI-powered body transformation visualization for surgical planning, fitness goals, and aesthetic consultations.',
  keywords: ['body transformation', 'AI visualization', 'surgical planning', 'cosmetic surgery', 'fitness goals'],
  authors: [{ name: 'Magic Mirror AI' }],
  openGraph: {
    title: 'Magic Mirror AI',
    description: 'See your transformation before it happens',
    type: 'website',
    locale: 'en_US',
    siteName: 'Magic Mirror AI',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Magic Mirror AI',
    description: 'See your transformation before it happens',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="icon" href="/favicon.ico" />
        <meta name="theme-color" content="#0c0a1d" />
      </head>
      <body className={`${inter.className} antialiased min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950`}>
        {/* Background effects */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          {/* Gradient orbs */}
          <div className="absolute top-1/4 -left-32 w-96 h-96 bg-cyan-500/20 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute top-3/4 left-1/3 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />

          {/* Grid pattern */}
          <div
            className="absolute inset-0 opacity-[0.02]"
            style={{
              backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
                               linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
              backgroundSize: '50px 50px',
            }}
          />
        </div>

        {/* Main content */}
        <main className="relative z-10">
          {children}
        </main>

        {/* Toast container will be added here */}
      </body>
    </html>
  )
}
