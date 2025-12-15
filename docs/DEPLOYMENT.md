# Magic Mirror AI - Production Deployment Guide

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Supabase Configuration](#supabase-configuration)
4. [Stripe Configuration](#stripe-configuration)
5. [Google Cloud Setup](#google-cloud-setup)
6. [Vercel Deployment](#vercel-deployment)
7. [Stripe Go-Live Checklist](#stripe-go-live-checklist)
8. [Google Search Console Setup](#google-search-console-setup)
9. [Monitoring & Analytics](#monitoring--analytics)
10. [Post-Launch Checklist](#post-launch-checklist)
11. [Rollback Procedures](#rollback-procedures)
12. [Troubleshooting](#troubleshooting)

---

## Prerequisites

Before deploying Magic Mirror AI to production, ensure you have:

- [x] Node.js 18+ installed
- [x] Git repository access
- [x] Vercel account (Pro recommended for production features)
- [x] Supabase account (Pro tier recommended)
- [x] Stripe account (verified and approved)
- [x] Google Cloud Platform account with billing enabled
- [x] Domain name configured and DNS access
- [x] SSL certificate (handled automatically by Vercel)

---

## Environment Setup

### Required Environment Variables

Create a `.env.local` file with the following variables. **NEVER commit this file to version control.**

```bash
# ==========================================
# SUPABASE (Required)
# ==========================================
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# ==========================================
# STRIPE (Required for payments)
# ==========================================
# Production keys (replace test keys)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_xxx
STRIPE_SECRET_KEY=sk_live_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx

# Stripe Product Price IDs (from Stripe Dashboard)
NEXT_PUBLIC_STRIPE_PRO_PRICE_ID=price_xxx
NEXT_PUBLIC_STRIPE_PRO_PLUS_PRICE_ID=price_xxx
NEXT_PUBLIC_STRIPE_CLINIC_PRICE_ID=price_xxx

# ==========================================
# GOOGLE AI (Required for transformations)
# ==========================================
# Gemini API Key
NEXT_PUBLIC_GEMINI_API_KEY=your-gemini-api-key

# Vertex AI for Imagen 3
GOOGLE_CLOUD_PROJECT_ID=your-gcp-project-id
GOOGLE_CLOUD_LOCATION=us-central1
GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json

# ==========================================
# ANTHROPIC (Required for AI features)
# ==========================================
ANTHROPIC_API_KEY=sk-ant-xxx

# ==========================================
# APP CONFIGURATION
# ==========================================
NEXT_PUBLIC_APP_URL=https://magic-mirror-ai.com
NODE_ENV=production

# ==========================================
# ANALYTICS & MONITORING (Recommended)
# ==========================================
# Sentry for error tracking
NEXT_PUBLIC_SENTRY_DSN=https://xxx@sentry.io/xxx
SENTRY_AUTH_TOKEN=your-sentry-auth-token

# PostHog for analytics (optional)
NEXT_PUBLIC_POSTHOG_KEY=phc_xxx
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com

# ==========================================
# FEATURE FLAGS (Optional)
# ==========================================
NEXT_PUBLIC_ENABLE_VOICE=true
NEXT_PUBLIC_ENABLE_360_CAPTURE=true
NEXT_PUBLIC_ENABLE_CLINIC_EXPORT=true
NEXT_PUBLIC_ENABLE_LIVE_AR=true
```

### Environment Variable Validation

Before deployment, validate all environment variables:

```bash
# Run validation script
npm run validate:env

# Or manually check critical vars
node -e "
const required = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'STRIPE_SECRET_KEY',
  'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY',
  'NEXT_PUBLIC_GEMINI_API_KEY',
  'ANTHROPIC_API_KEY'
];
required.forEach(key => {
  if (!process.env[key]) console.error('Missing:', key);
});
"
```

---

## Supabase Configuration

### 1. Create Supabase Project

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Click "New Project"
3. Configure:
   - **Project Name**: magic-mirror-ai-prod
   - **Database Password**: Generate strong password (save in password manager)
   - **Region**: Choose closest to your users (e.g., us-east-1)
   - **Pricing Plan**: Pro (recommended for production)

### 2. Database Schema Setup

Run the following SQL migrations in Supabase SQL Editor:

```sql
-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- User Profiles Table
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  avatar_url TEXT,
  body_type TEXT,
  body_shape TEXT,
  preferred_style TEXT,
  measurement_unit TEXT DEFAULT 'imperial',
  privacy_mode BOOLEAN DEFAULT true,
  save_to_cloud BOOLEAN DEFAULT true,
  voice_enabled BOOLEAN DEFAULT false,
  auto_speak BOOLEAN DEFAULT false,
  subscription_tier TEXT DEFAULT 'free',
  stripe_customer_id TEXT UNIQUE,
  transformations_today INTEGER DEFAULT 0,
  last_transformation_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Subscriptions Table
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE,
  stripe_subscription_id TEXT UNIQUE NOT NULL,
  stripe_price_id TEXT NOT NULL,
  plan TEXT NOT NULL,
  status TEXT NOT NULL,
  current_period_start TIMESTAMP WITH TIME ZONE,
  current_period_end TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Transformations Table
CREATE TABLE transformations (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE,
  card_id TEXT,
  type TEXT NOT NULL,
  params JSONB NOT NULL,
  intensity DECIMAL(3,2) DEFAULT 0.7,
  status TEXT DEFAULT 'pending',
  result_image_url TEXT,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Mirror Cards Table (optional, for saved transformations)
CREATE TABLE mirror_cards (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE,
  title TEXT,
  transformation_ids TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_transformations_user_id ON transformations(user_id);
CREATE INDEX idx_transformations_created_at ON transformations(created_at DESC);
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_stripe_id ON subscriptions(stripe_subscription_id);

-- Row Level Security (RLS) Policies
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transformations ENABLE ROW LEVEL SECURITY;
ALTER TABLE mirror_cards ENABLE ROW LEVEL SECURITY;

-- User Profiles Policies
CREATE POLICY "Users can view own profile"
  ON user_profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  USING (auth.uid() = id);

-- Subscriptions Policies
CREATE POLICY "Users can view own subscriptions"
  ON subscriptions FOR SELECT
  USING (auth.uid() = user_id);

-- Transformations Policies
CREATE POLICY "Users can view own transformations"
  ON transformations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own transformations"
  ON transformations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Mirror Cards Policies
CREATE POLICY "Users can manage own mirror cards"
  ON mirror_cards FOR ALL
  USING (auth.uid() = user_id);
```

### 3. Storage Buckets

Create storage buckets for images:

1. Go to **Storage** in Supabase Dashboard
2. Create bucket: `images`
   - Public: Yes
   - File size limit: 10MB
   - Allowed MIME types: `image/jpeg, image/png, image/webp`
3. Set bucket policies:

```sql
-- Storage policies for images bucket
CREATE POLICY "Users can upload own images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'images' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can view own images"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'images' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can delete own images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'images' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );
```

### 4. Authentication Configuration

1. Go to **Authentication** > **Settings**
2. Configure:
   - **Site URL**: `https://magic-mirror-ai.com`
   - **Redirect URLs**: Add `https://magic-mirror-ai.com/auth/callback`
3. Enable providers:
   - Email/Password (required)
   - Google OAuth (recommended)
   - Apple OAuth (recommended for iOS users)

### 5. API Keys

1. Go to **Settings** > **API**
2. Copy the following to your `.env.local`:
   - **Project URL**: `NEXT_PUBLIC_SUPABASE_URL`
   - **anon/public key**: `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key**: `SUPABASE_SERVICE_ROLE_KEY` (keep secure!)

---

## Stripe Configuration

### 1. Account Setup

1. **Activate Your Account**:
   - Go to [Stripe Dashboard](https://dashboard.stripe.com)
   - Complete business verification
   - Add bank account details
   - Verify tax information

2. **Enable Live Mode**:
   - Toggle from "Test mode" to "Live mode" in dashboard
   - Confirm your account is fully activated

### 2. Create Products & Prices

Create three subscription products:

#### Pro Plan
```
Product Name: Magic Mirror AI Pro
Description: Professional body transformation visualization
Billing: Recurring monthly
Price: $29/month
Price ID: Copy this ID → NEXT_PUBLIC_STRIPE_PRO_PRICE_ID
```

#### Pro Plus Plan
```
Product Name: Magic Mirror AI Pro Plus
Description: Advanced features with unlimited transformations
Billing: Recurring monthly
Price: $79/month
Price ID: Copy this ID → NEXT_PUBLIC_STRIPE_PRO_PLUS_PRICE_ID
```

#### Clinic Plan
```
Product Name: Magic Mirror AI Clinic
Description: Enterprise solution for medical professionals
Billing: Recurring monthly
Price: $299/month
Price ID: Copy this ID → NEXT_PUBLIC_STRIPE_CLINIC_PRICE_ID
```

### 3. Configure Webhook Endpoint

**CRITICAL**: Webhooks must be configured for subscription management.

1. Go to **Developers** > **Webhooks**
2. Click **Add endpoint**
3. Configure:
   - **Endpoint URL**: `https://magic-mirror-ai.com/api/webhook`
   - **Description**: Production webhook for Magic Mirror AI
   - **Events to send**:
     - `checkout.session.completed`
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `invoice.payment_succeeded`
     - `invoice.payment_failed`
4. **Signing secret**: Copy to `STRIPE_WEBHOOK_SECRET`

### 4. API Keys

1. Go to **Developers** > **API keys**
2. Copy **Live mode** keys:
   - **Publishable key**: `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
   - **Secret key**: `STRIPE_SECRET_KEY` (keep secure!)

### 5. Tax Configuration (if applicable)

1. Go to **Settings** > **Tax**
2. Enable Stripe Tax for automatic tax calculation
3. Configure tax registration in your jurisdictions

---

## Google Cloud Setup

### 1. Create GCP Project

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create new project: "magic-mirror-ai-prod"
3. Enable billing for the project

### 2. Enable Required APIs

```bash
# Enable Vertex AI API for Imagen 3
gcloud services enable aiplatform.googleapis.com

# Enable Gemini API
gcloud services enable generativelanguage.googleapis.com
```

Or via Console:
1. Go to **APIs & Services** > **Library**
2. Enable:
   - Vertex AI API
   - Generative Language API

### 3. Create Service Account

```bash
# Create service account
gcloud iam service-accounts create magic-mirror-ai \
  --display-name="Magic Mirror AI Production"

# Grant necessary permissions
gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
  --member="serviceAccount:magic-mirror-ai@YOUR_PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/aiplatform.user"

# Create and download key
gcloud iam service-accounts keys create ~/magic-mirror-ai-key.json \
  --iam-account=magic-mirror-ai@YOUR_PROJECT_ID.iam.gserviceaccount.com
```

### 4. Get API Keys

**Gemini API**:
1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create API key
3. Copy to `NEXT_PUBLIC_GEMINI_API_KEY`

**Vertex AI**:
- Service account key created above
- Set `GOOGLE_CLOUD_PROJECT_ID` to your GCP project ID
- Set `GOOGLE_CLOUD_LOCATION` to `us-central1` (or preferred region)

### 5. Configure Imagen 3 Access

1. Go to **Vertex AI** > **Generative AI Studio**
2. Request access to Imagen 3 (if not already granted)
3. Wait for approval (usually instant for verified accounts)
4. Test access:

```bash
curl -X POST \
  -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  -H "Content-Type: application/json" \
  https://us-central1-aiplatform.googleapis.com/v1/projects/YOUR_PROJECT_ID/locations/us-central1/publishers/google/models/imagegeneration:predict \
  -d '{
    "instances": [{
      "prompt": "test image"
    }]
  }'
```

---

## Vercel Deployment

### 1. Install Vercel CLI

```bash
npm install -g vercel
```

### 2. Link Project to Vercel

```bash
# Login to Vercel
vercel login

# Link project
vercel link

# Choose:
# - Scope: Your team or personal account
# - Link to existing project or create new
# - Project name: magic-mirror-ai
```

### 3. Configure Environment Variables

Add all production environment variables to Vercel:

```bash
# Option 1: Via CLI
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
vercel env add SUPABASE_SERVICE_ROLE_KEY
vercel env add STRIPE_SECRET_KEY
vercel env add NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
# ... add all other variables

# Option 2: Via Dashboard
# Go to Project Settings > Environment Variables
# Add each variable with Production, Preview, Development scopes
```

**Important**: Set appropriate scopes:
- **Production**: Live environment variables
- **Preview**: Can use test/staging variables
- **Development**: Local development variables

### 4. Build Configuration

Create or verify `vercel.json`:

```json
{
  "buildCommand": "npm run build",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "framework": "nextjs",
  "regions": ["iad1"],
  "env": {
    "NEXT_PUBLIC_APP_URL": "https://magic-mirror-ai.com"
  },
  "build": {
    "env": {
      "NEXT_TELEMETRY_DISABLED": "1"
    }
  },
  "functions": {
    "app/api/**/*.ts": {
      "maxDuration": 60,
      "memory": 1024
    }
  },
  "headers": [
    {
      "source": "/api/(.*)",
      "headers": [
        {
          "key": "Access-Control-Allow-Credentials",
          "value": "true"
        },
        {
          "key": "Access-Control-Allow-Origin",
          "value": "https://magic-mirror-ai.com"
        },
        {
          "key": "Access-Control-Allow-Methods",
          "value": "GET,OPTIONS,PATCH,DELETE,POST,PUT"
        },
        {
          "key": "Access-Control-Allow-Headers",
          "value": "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization"
        }
      ]
    }
  ]
}
```

### 5. Deploy to Production

```bash
# Deploy to production
vercel --prod

# Or via Git integration:
git push origin main
# Vercel will automatically deploy
```

### 6. Custom Domain Setup

1. **Add Domain in Vercel**:
   - Go to Project Settings > Domains
   - Add `magic-mirror-ai.com` and `www.magic-mirror-ai.com`

2. **Configure DNS**:
   - Add A record: `76.76.21.21` (Vercel IP)
   - Add CNAME for www: `cname.vercel-dns.com`
   - Or use Vercel nameservers for easier management

3. **SSL Certificate**:
   - Vercel automatically provisions SSL
   - Usually takes 1-2 minutes
   - Verify HTTPS is working

### 7. Edge Function Considerations

Magic Mirror AI uses Next.js API routes. Consider these limits:

- **Execution Time**: Max 60s on Pro plan (configured in vercel.json)
- **Memory**: 1024MB recommended for image processing
- **Regions**: Deploy to region closest to users (default: iad1)

### 8. Verify Deployment

```bash
# Check deployment status
vercel ls

# View logs
vercel logs

# Run production checks
curl https://magic-mirror-ai.com/api/health
```

---

## Stripe Go-Live Checklist

### Pre-Launch (Test Mode)

- [x] All products created with correct pricing
- [x] Webhook endpoint tested with test events
- [x] Checkout flow tested end-to-end
- [x] Subscription management tested
- [x] Webhook signature verification working
- [x] Error handling tested (failed payments, etc.)

### Go-Live Steps

#### 1. Switch to Live Mode API Keys

```bash
# Update environment variables in Vercel
vercel env add NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY production
# Enter: pk_live_xxx

vercel env add STRIPE_SECRET_KEY production
# Enter: sk_live_xxx
```

#### 2. Update Product/Price IDs

1. Copy **Live mode** price IDs from Stripe Dashboard
2. Update environment variables:

```bash
vercel env add NEXT_PUBLIC_STRIPE_PRO_PRICE_ID production
vercel env add NEXT_PUBLIC_STRIPE_PRO_PLUS_PRICE_ID production
vercel env add NEXT_PUBLIC_STRIPE_CLINIC_PRICE_ID production
```

#### 3. Configure Live Webhook

1. Create new webhook endpoint in **Live mode**
2. URL: `https://magic-mirror-ai.com/api/webhook`
3. Copy new webhook secret:

```bash
vercel env add STRIPE_WEBHOOK_SECRET production
# Enter: whsec_live_xxx
```

#### 4. Redeploy

```bash
vercel --prod
```

#### 5. Test Live Checkout

**DO NOT test with real payment methods during initial testing!**

1. Use Stripe's test cards in live mode (requires special setup)
2. Or make a $0.50 test purchase and refund immediately
3. Verify webhook events are received and processed correctly

### Post-Launch

- [ ] Monitor Stripe Dashboard for first real transactions
- [ ] Check webhook delivery success rate (should be >99%)
- [ ] Set up failed payment email notifications
- [ ] Configure dunning settings for failed renewals
- [ ] Enable Stripe Radar for fraud prevention

### Tax Configuration

If charging customers in multiple regions:

1. Go to **Settings** > **Tax settings**
2. Enable **Stripe Tax**
3. Add tax registrations for your jurisdictions
4. Test tax calculation on checkout

### Important Notes

- **PCI Compliance**: Using Stripe Checkout means Stripe handles PCI compliance
- **SCA Compliance**: Stripe automatically handles Strong Customer Authentication for European customers
- **Dispute Monitoring**: Set up email notifications for disputes
- **Refund Policy**: Document refund policy clearly on pricing page

---

## Google Search Console Setup

### 1. Verify Domain Ownership

**Method 1: DNS Verification (Recommended)**

1. Go to [Google Search Console](https://search.google.com/search-console)
2. Add property: `magic-mirror-ai.com`
3. Choose verification method: **DNS record**
4. Add TXT record to your DNS:
   ```
   Type: TXT
   Host: @
   Value: google-site-verification=xxxxxxxxxxxxx
   ```
5. Click **Verify**

**Method 2: HTML Tag (Alternative)**

Add to your `app/layout.tsx`:

```tsx
export const metadata = {
  verification: {
    google: 'your-verification-code',
  },
}
```

### 2. Submit Sitemap

**Generate Sitemap**

Create `app/sitemap.ts`:

```typescript
import { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://magic-mirror-ai.com'

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/pricing`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/features`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.3,
    },
  ]
}
```

**Submit to Search Console**

1. Go to **Sitemaps** in Search Console
2. Add sitemap URL: `https://magic-mirror-ai.com/sitemap.xml`
3. Click **Submit**

### 3. Create robots.txt

Create `app/robots.ts`:

```typescript
import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/dashboard/', '/admin/'],
    },
    sitemap: 'https://magic-mirror-ai.com/sitemap.xml',
  }
}
```

### 4. Request Indexing for Key Pages

1. Go to **URL Inspection** in Search Console
2. Enter URL: `https://magic-mirror-ai.com`
3. Click **Request Indexing**
4. Repeat for important pages:
   - `/pricing`
   - `/features`
   - `/about`

### 5. Monitor Search Performance

After 48-72 hours:
- Check **Performance** report for impressions and clicks
- Review **Coverage** report for indexing issues
- Fix any **Mobile Usability** issues
- Monitor **Core Web Vitals**

---

## Monitoring & Analytics

### 1. Sentry Error Tracking

**Setup**:

```bash
npm install @sentry/nextjs
npx @sentry/wizard -i nextjs
```

**Configure** (`sentry.client.config.ts`):

```typescript
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 0.1,
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
});
```

**Add to Vercel**:

```bash
vercel env add NEXT_PUBLIC_SENTRY_DSN production
vercel env add SENTRY_AUTH_TOKEN production
```

### 2. Vercel Analytics

**Enable in Vercel Dashboard**:
1. Go to Project Settings > Analytics
2. Enable **Vercel Analytics**
3. Enable **Vercel Speed Insights**

**Add to app**:

```typescript
// app/layout.tsx
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
```

### 3. Custom Health Check Endpoint

Create `app/api/health/route.ts`:

```typescript
import { NextResponse } from 'next/server';

export async function GET() {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    checks: {
      supabase: await checkSupabase(),
      stripe: await checkStripe(),
      gemini: await checkGemini(),
    }
  };

  const allHealthy = Object.values(health.checks).every(check => check === 'ok');

  return NextResponse.json(health, {
    status: allHealthy ? 200 : 503
  });
}

async function checkSupabase() {
  try {
    // Simple connectivity check
    const response = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/', {
      headers: { 'apikey': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! }
    });
    return response.ok ? 'ok' : 'degraded';
  } catch {
    return 'down';
  }
}

async function checkStripe() {
  // Implement Stripe health check
  return 'ok';
}

async function checkGemini() {
  // Implement Gemini health check
  return 'ok';
}
```

### 4. Dashboard Metrics

Monitor these key metrics:

**Vercel Dashboard**:
- Response time (target: <200ms)
- Error rate (target: <0.1%)
- Bandwidth usage
- Function invocation count
- Build success rate

**Sentry Dashboard**:
- Error volume trends
- Crash-free session rate (target: >99.9%)
- Performance metrics
- User feedback

**Stripe Dashboard**:
- MRR (Monthly Recurring Revenue)
- Churn rate (target: <5%)
- Failed payment rate (target: <2%)
- Conversion rate

**Supabase Dashboard**:
- Database size
- Active connections
- Query performance
- Storage usage

### 5. Uptime Monitoring

Use external uptime monitoring (e.g., UptimeRobot, Pingdom):

1. Monitor endpoint: `https://magic-mirror-ai.com/api/health`
2. Check frequency: Every 5 minutes
3. Alert channels: Email, Slack, SMS
4. Set up alerts for:
   - HTTP status ≠ 200
   - Response time > 5s
   - Consecutive failures > 2

---

## Post-Launch Checklist

### Immediate (Within 24 hours)

- [ ] **SSL Certificate**: Verify HTTPS is working correctly
  ```bash
  curl -I https://magic-mirror-ai.com
  # Should return: HTTP/2 200
  ```

- [ ] **Environment Variables**: All production env vars set in Vercel
  ```bash
  vercel env ls
  ```

- [ ] **Stripe Webhooks**: Connected and receiving events
  - Check Stripe Dashboard > Developers > Webhooks
  - Verify "Succeeded" delivery status

- [ ] **Error Tracking**: Sentry receiving events
  - Trigger a test error
  - Verify it appears in Sentry dashboard

- [ ] **Database Backups**: Automated daily backups enabled (Supabase Pro)
  - Go to Supabase Dashboard > Database > Backups
  - Verify Point-in-Time Recovery is enabled

- [ ] **API Rate Limits**: Verify rate limiting is working
  ```bash
  # Test rate limit
  for i in {1..100}; do curl https://magic-mirror-ai.com/api/v1/transformations; done
  ```

### Week 1

- [ ] **Search Console**: Domain verified and sitemap submitted
  - Check indexing status in Google Search Console

- [ ] **Analytics**: Traffic data flowing
  - Verify Vercel Analytics showing data
  - Check conversion funnel

- [ ] **Performance**: Core Web Vitals in green
  - LCP < 2.5s
  - FID < 100ms
  - CLS < 0.1

- [ ] **Security Scan**: Run security audit
  ```bash
  npm audit --production
  # Fix any critical vulnerabilities
  ```

- [ ] **Load Testing**: Verify app handles expected traffic
  ```bash
  # Example with Artillery
  artillery quick --count 100 --num 10 https://magic-mirror-ai.com
  ```

### Week 2

- [ ] **Monitoring Alerts**: Test all alert channels
  - Trigger test errors
  - Verify notifications received

- [ ] **Backup Restore**: Test database backup restore
  - Perform test restore in staging environment

- [ ] **Documentation**: Update all docs with production URLs
  - Replace staging URLs
  - Update API documentation

- [ ] **Customer Support**: Support channels ready
  - Test contact forms
  - Verify email notifications working

### Month 1

- [ ] **Cost Optimization**: Review infrastructure costs
  - Optimize Vercel function usage
  - Review Supabase storage
  - Check Google Cloud billing

- [ ] **Performance Optimization**: Analyze and optimize
  - Review slow API endpoints
  - Optimize database queries
  - Implement caching where needed

- [ ] **User Feedback**: Collect and analyze feedback
  - Review support tickets
  - Analyze user behavior
  - Plan improvements

---

## Rollback Procedures

### Emergency Rollback

If critical issues are detected after deployment:

```bash
# 1. Identify last known good deployment
vercel ls

# 2. Promote previous deployment to production
vercel promote <deployment-url>

# 3. Or rollback via dashboard
# Go to Deployments > Select previous deployment > Promote to Production
```

### Gradual Rollback

For less critical issues:

1. **Fix Forward**: Deploy a hotfix
   ```bash
   git revert <commit-hash>
   git push origin main
   ```

2. **Feature Flag**: Disable problematic feature
   ```bash
   vercel env add NEXT_PUBLIC_ENABLE_FEATURE false production
   vercel --prod
   ```

### Database Rollback

**NEVER** directly rollback database changes. Instead:

1. **Create migration to undo changes**:
   ```sql
   -- Example: Undo a column addition
   ALTER TABLE table_name DROP COLUMN column_name;
   ```

2. **Test in staging first**

3. **Apply to production**

4. **Restore from backup if necessary**:
   - Go to Supabase Dashboard > Database > Backups
   - Select backup point before issue
   - Restore to new database
   - Update connection strings

### Stripe Rollback

**Cannot rollback Stripe configuration directly**. Instead:

1. **Revert webhook endpoint** to previous version
2. **Pause new subscriptions** if billing logic is broken:
   - Archive products temporarily in Stripe Dashboard
3. **Issue refunds** if charges were incorrect
4. **Fix and redeploy** quickly

---

## Troubleshooting

### Common Issues

#### 1. 500 Internal Server Error

**Symptoms**: API routes returning 500 errors

**Diagnosis**:
```bash
# Check Vercel logs
vercel logs --follow

# Check Sentry for error details
```

**Common Causes**:
- Missing environment variables
- Database connection issues
- API key issues

**Solution**:
```bash
# Verify all env vars are set
vercel env ls

# Test database connection
curl https://magic-mirror-ai.com/api/health
```

#### 2. Stripe Webhooks Not Received

**Symptoms**: Subscriptions not updating in database

**Diagnosis**:
- Check Stripe Dashboard > Developers > Webhooks
- Look for failed deliveries

**Common Causes**:
- Incorrect webhook URL
- Webhook signature verification failing
- API route not handling events

**Solution**:
```bash
# Test webhook locally with Stripe CLI
stripe listen --forward-to localhost:3000/api/webhook
stripe trigger checkout.session.completed

# Verify STRIPE_WEBHOOK_SECRET is correct
vercel env pull
cat .env.local | grep STRIPE_WEBHOOK_SECRET
```

#### 3. Supabase Connection Timeout

**Symptoms**: Database queries timing out

**Diagnosis**:
```bash
# Check Supabase status
curl https://status.supabase.com/api/v2/status.json

# Check connection pool
# In Supabase Dashboard > Database > Connection Pooling
```

**Common Causes**:
- Too many concurrent connections
- Slow queries
- Missing indexes

**Solution**:
- Enable connection pooling in Supabase
- Add database indexes for common queries
- Optimize slow queries

#### 4. Image Upload Failures

**Symptoms**: Users unable to upload images

**Diagnosis**:
```bash
# Check storage logs in Supabase
# Dashboard > Storage > Logs

# Verify storage policies
```

**Common Causes**:
- File size exceeds limit
- Invalid MIME type
- RLS policy blocking upload
- Storage quota exceeded

**Solution**:
- Increase file size limit in API route
- Update RLS policies
- Upgrade Supabase plan if quota exceeded

#### 5. Google Imagen API Errors

**Symptoms**: Transformations failing

**Diagnosis**:
```bash
# Check error message in transformation record
# Or Sentry logs

# Test API access
gcloud auth application-default print-access-token
```

**Common Causes**:
- API quota exceeded
- Invalid service account credentials
- Insufficient permissions

**Solution**:
- Check quota in GCP Console
- Verify service account key is valid
- Re-grant IAM permissions

### Performance Issues

#### Slow API Response Times

1. **Identify slow endpoints**:
   - Check Vercel Analytics
   - Review Sentry performance monitoring

2. **Optimize queries**:
   ```sql
   -- Add indexes for common queries
   CREATE INDEX idx_field ON table(field);

   -- Analyze query performance
   EXPLAIN ANALYZE SELECT ...;
   ```

3. **Implement caching**:
   ```typescript
   // Use Vercel Edge Cache
   export const revalidate = 3600; // 1 hour
   ```

4. **Optimize images**:
   - Use Next.js Image component
   - Implement lazy loading
   - Compress images

#### High Memory Usage

1. **Increase function memory** in `vercel.json`:
   ```json
   {
     "functions": {
       "app/api/transform/route.ts": {
         "memory": 3008
       }
     }
   }
   ```

2. **Optimize image processing**:
   - Process images in chunks
   - Stream large files
   - Use worker threads for CPU-intensive tasks

### Getting Help

1. **Documentation**:
   - [Vercel Docs](https://vercel.com/docs)
   - [Supabase Docs](https://supabase.com/docs)
   - [Stripe Docs](https://stripe.com/docs)
   - [Next.js Docs](https://nextjs.org/docs)

2. **Support Channels**:
   - Vercel Support (Pro plan)
   - Supabase Support (support@supabase.io)
   - Stripe Support (24/7 for live mode issues)

3. **Community**:
   - [Vercel Discord](https://vercel.com/discord)
   - [Supabase Discord](https://discord.supabase.com)
   - [Next.js Discord](https://nextjs.org/discord)

---

## Security Best Practices

### 1. Environment Variables

- **NEVER** commit `.env.local` to version control
- Use Vercel's encrypted environment variables
- Rotate API keys quarterly
- Use different keys for development, staging, production

### 2. API Route Security

```typescript
// Verify authentication on all protected routes
const { data: { user } } = await supabase.auth.getUser();
if (!user) {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

// Validate input
if (!input || typeof input !== 'string') {
  return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
}

// Rate limiting (implement with Upstash or similar)
const rateLimitResult = await rateLimit.limit(user.id);
if (!rateLimitResult.success) {
  return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
}
```

### 3. CORS Configuration

Restrict API access to your domain only:

```typescript
// middleware.ts
export function middleware(request: NextRequest) {
  const origin = request.headers.get('origin');
  const allowedOrigins = ['https://magic-mirror-ai.com'];

  if (origin && !allowedOrigins.includes(origin)) {
    return new NextResponse(null, { status: 403 });
  }
}
```

### 4. Content Security Policy

Add CSP headers to prevent XSS:

```typescript
// next.config.js
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline'; ..."
  }
];
```

---

**Deployment Guide Version**: 1.0.0
**Last Updated**: 2025-12-14
**Maintained By**: Magic Mirror AI Team
