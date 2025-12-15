-- Magic Mirror AI - Complete Database Schema
-- ==========================================
-- Run this in Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- USER PROFILES TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  name TEXT,
  avatar_url TEXT,

  -- Body profile
  body_type TEXT CHECK (body_type IN ('ectomorph', 'mesomorph', 'endomorph', 'combination')),
  body_shape TEXT CHECK (body_shape IN ('hourglass', 'pear', 'apple', 'rectangle', 'inverted-triangle')),
  preferred_style TEXT CHECK (preferred_style IN ('athletic', 'curvy', 'slim', 'natural')),

  -- Settings
  measurement_unit TEXT DEFAULT 'imperial' CHECK (measurement_unit IN ('imperial', 'metric')),
  privacy_mode BOOLEAN DEFAULT TRUE,
  save_to_cloud BOOLEAN DEFAULT FALSE,
  voice_enabled BOOLEAN DEFAULT TRUE,
  auto_speak BOOLEAN DEFAULT FALSE,

  -- Subscription
  subscription_tier TEXT DEFAULT 'free' CHECK (subscription_tier IN ('free', 'pro', 'pro_plus', 'clinic')),
  stripe_customer_id TEXT UNIQUE,

  -- Usage tracking
  session_count INTEGER DEFAULT 0,
  transformations_total INTEGER DEFAULT 0,        -- Lifetime total (for free tier hard cap)
  transformations_this_month INTEGER DEFAULT 0,   -- Monthly usage for paid tiers
  last_transformation_date DATE,
  usage_reset_date DATE DEFAULT CURRENT_DATE,     -- When monthly usage resets

  -- Wellness
  flagged_for_wellness BOOLEAN DEFAULT FALSE,
  last_wellness_check TIMESTAMPTZ,
  wellness_score INTEGER DEFAULT 100,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- BODY MEASUREMENTS TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.body_measurements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Basic measurements
  height_inches DECIMAL,
  weight_lbs DECIMAL,

  -- Body measurements
  shoulder_width_inches DECIMAL,
  chest_inches DECIMAL,
  waist_inches DECIMAL,
  hip_inches DECIMAL,
  thigh_inches DECIMAL,
  calf_inches DECIMAL,
  arm_inches DECIMAL,
  neck_inches DECIMAL,

  -- Calculated values
  body_fat_percent DECIMAL,
  waist_to_hip_ratio DECIMAL,
  bmi DECIMAL,

  -- Goal tracking
  is_goal BOOLEAN DEFAULT FALSE,
  goal_name TEXT,

  -- Timestamps
  measured_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- MIRROR CARDS TABLE (Saved Transformations)
-- ==========================================
CREATE TABLE IF NOT EXISTS public.mirror_cards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Images
  source_image_url TEXT,
  result_image_url TEXT,
  thumbnail_url TEXT,

  -- Multi-view images (360 capture)
  front_image_url TEXT,
  left_image_url TEXT,
  right_image_url TEXT,
  back_image_url TEXT,

  -- Legacy face metrics (from original app)
  symmetry_score INTEGER,
  emotion_balance TEXT,
  light_harmony INTEGER,

  -- Transformation summary
  transformation_summary JSONB DEFAULT '{}',
  before_measurements JSONB,
  after_measurements JSONB,

  -- User input
  notes TEXT,
  tags TEXT[],

  -- Sharing
  favorite BOOLEAN DEFAULT FALSE,
  shared BOOLEAN DEFAULT FALSE,
  share_token TEXT UNIQUE,
  share_expires_at TIMESTAMPTZ,

  -- Clinic export
  exported_to_pdf BOOLEAN DEFAULT FALSE,
  consultation_link TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- TRANSFORMATIONS TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.transformations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  card_id UUID REFERENCES public.mirror_cards(id) ON DELETE CASCADE,

  -- Transformation type
  type TEXT NOT NULL CHECK (type IN (
    'weight_change',
    'breast_augmentation',
    'breast_reduction',
    'glute_enhancement',
    'glute_reduction',
    'liposuction',
    'muscle_enhancement',
    'tattoo_removal',
    'tattoo_addition',
    'body_zone_adjustment',
    'inspiration_match',
    'face_symmetry',
    'face_contour'
  )),

  -- Parameters (varies by type)
  params JSONB NOT NULL DEFAULT '{}',

  -- Intensity (0-100)
  intensity INTEGER DEFAULT 50 CHECK (intensity >= 0 AND intensity <= 100),

  -- Target region
  target_region TEXT,

  -- Order in transformation stack
  order_index INTEGER DEFAULT 0,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- CONVERSATION HISTORY TABLE (AI Agents)
-- ==========================================
CREATE TABLE IF NOT EXISTS public.conversation_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id UUID NOT NULL,

  -- Message content
  role TEXT NOT NULL CHECK (role IN ('user', 'agent', 'system')),
  agent_type TEXT CHECK (agent_type IN (
    'mirror_guide',
    'style_advisor',
    'transformation_coach',
    'wellness_companion',
    'measurement_analyst',
    'comparison_expert',
    'consultation_assistant'
  )),
  content TEXT NOT NULL,

  -- Associated action (if any)
  action JSONB,

  -- Voice data
  was_voice_input BOOLEAN DEFAULT FALSE,
  voice_confidence DECIMAL,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- CONSENT RECORDS TABLE (Legal Compliance)
-- ==========================================
CREATE TABLE IF NOT EXISTS public.consent_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Consent type
  consent_type TEXT NOT NULL CHECK (consent_type IN (
    'terms_of_service',
    'privacy_policy',
    'medical_disclaimer',
    'image_processing',
    'data_storage',
    'marketing_emails',
    'age_verification'
  )),

  -- Version tracking
  version TEXT NOT NULL,

  -- Consent details
  consented_at TIMESTAMPTZ DEFAULT NOW(),
  ip_address INET,
  user_agent TEXT,

  -- Withdrawal
  withdrawn_at TIMESTAMPTZ,
  withdrawal_reason TEXT
);

-- ==========================================
-- INSPIRATION PRESETS TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.inspiration_presets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Preset info
  name TEXT NOT NULL,
  category TEXT CHECK (category IN ('celebrity', 'fitness', 'athletic', 'custom', 'body_type')),
  description TEXT,

  -- Image
  thumbnail_url TEXT,
  reference_image_url TEXT,

  -- Body proportions
  proportions JSONB NOT NULL DEFAULT '{}',

  -- Visibility
  is_public BOOLEAN DEFAULT TRUE,
  is_featured BOOLEAN DEFAULT FALSE,

  -- Creator
  created_by UUID REFERENCES auth.users(id),

  -- Stats
  use_count INTEGER DEFAULT 0,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- SUBSCRIPTIONS TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Stripe data
  stripe_subscription_id TEXT UNIQUE NOT NULL,
  stripe_price_id TEXT,

  -- Plan info
  plan TEXT NOT NULL CHECK (plan IN ('pro', 'pro_plus', 'clinic')),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'canceled', 'past_due', 'trialing', 'paused')),

  -- Billing period
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,

  -- Usage limits (based on plan)
  transformations_limit INTEGER NOT NULL DEFAULT 300,  -- Pro: 300, Pro+: 1000, Clinic: 2000/user
  overage_rate DECIMAL(4,2) DEFAULT 0.05,              -- Pro: $0.05, Pro+: $0.04, Clinic: $0.03
  storage_limit_mb INTEGER DEFAULT 5000,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- CLINIC EXPORTS TABLE (B2B Feature)
-- ==========================================
CREATE TABLE IF NOT EXISTS public.clinic_exports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  card_id UUID NOT NULL REFERENCES public.mirror_cards(id) ON DELETE CASCADE,

  -- Export details
  export_type TEXT CHECK (export_type IN ('pdf', 'link', 'email')),
  pdf_url TEXT,
  share_link TEXT UNIQUE,

  -- Recipient info
  clinic_name TEXT,
  provider_email TEXT,
  patient_name TEXT,

  -- Security
  access_code TEXT,
  expires_at TIMESTAMPTZ,
  access_count INTEGER DEFAULT 0,
  max_access_count INTEGER DEFAULT 10,

  -- JWS proof (tamper-evidence)
  jws_signature TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_accessed_at TIMESTAMPTZ
);

-- ==========================================
-- INDEXES
-- ==========================================
CREATE INDEX IF NOT EXISTS idx_user_profiles_subscription ON public.user_profiles(subscription_tier);
CREATE INDEX IF NOT EXISTS idx_body_measurements_user ON public.body_measurements(user_id, measured_at DESC);
CREATE INDEX IF NOT EXISTS idx_mirror_cards_user ON public.mirror_cards(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mirror_cards_shared ON public.mirror_cards(share_token) WHERE shared = TRUE;
CREATE INDEX IF NOT EXISTS idx_transformations_card ON public.transformations(card_id);
CREATE INDEX IF NOT EXISTS idx_conversation_session ON public.conversation_history(session_id, created_at);
CREATE INDEX IF NOT EXISTS idx_consent_user_type ON public.consent_records(user_id, consent_type);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_clinic_exports_link ON public.clinic_exports(share_link);

-- ==========================================
-- ROW LEVEL SECURITY (RLS)
-- ==========================================
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.body_measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mirror_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transformations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inspiration_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinic_exports ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- RLS POLICIES
-- ==========================================

-- User Profiles
CREATE POLICY "Users can view own profile" ON public.user_profiles
  FOR SELECT TO authenticated USING (id = auth.uid());

CREATE POLICY "Users can update own profile" ON public.user_profiles
  FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY "Users can insert own profile" ON public.user_profiles
  FOR INSERT TO authenticated WITH CHECK (id = auth.uid());

-- Body Measurements
CREATE POLICY "Users can manage own measurements" ON public.body_measurements
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Mirror Cards
CREATE POLICY "Users can manage own cards" ON public.mirror_cards
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Public can view shared cards" ON public.mirror_cards
  FOR SELECT TO anon USING (shared = TRUE AND (share_expires_at IS NULL OR share_expires_at > NOW()));

-- Transformations
CREATE POLICY "Users can manage own transformations" ON public.transformations
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Conversation History
CREATE POLICY "Users can manage own conversations" ON public.conversation_history
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Consent Records (insert-only for users, no delete)
CREATE POLICY "Users can view own consents" ON public.consent_records
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY "Users can insert own consents" ON public.consent_records
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- Inspiration Presets
CREATE POLICY "Anyone can view public presets" ON public.inspiration_presets
  FOR SELECT TO authenticated, anon USING (is_public = TRUE);

CREATE POLICY "Users can create custom presets" ON public.inspiration_presets
  FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());

CREATE POLICY "Users can manage own presets" ON public.inspiration_presets
  FOR UPDATE TO authenticated USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());

CREATE POLICY "Users can delete own presets" ON public.inspiration_presets
  FOR DELETE TO authenticated USING (created_by = auth.uid());

-- Subscriptions
CREATE POLICY "Users can view own subscriptions" ON public.subscriptions
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- Clinic Exports
CREATE POLICY "Users can manage own exports" ON public.clinic_exports
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Anyone with link can view export" ON public.clinic_exports
  FOR SELECT TO anon USING (expires_at > NOW() AND access_count < max_access_count);

-- ==========================================
-- FUNCTIONS & TRIGGERS
-- ==========================================

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (id, email, name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger
CREATE TRIGGER update_user_profiles_updated_at
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_mirror_cards_updated_at
  BEFORE UPDATE ON public.mirror_cards
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Reset monthly transformation count (run via cron on 1st of month)
CREATE OR REPLACE FUNCTION public.reset_monthly_transformations()
RETURNS void AS $$
BEGIN
  UPDATE public.user_profiles
  SET transformations_this_month = 0,
      usage_reset_date = CURRENT_DATE
  WHERE usage_reset_date < DATE_TRUNC('month', CURRENT_DATE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Check if user can transform (returns remaining count or -1 if blocked)
CREATE OR REPLACE FUNCTION public.check_transformation_limit(user_uuid UUID)
RETURNS JSON AS $$
DECLARE
  user_tier TEXT;
  total_used INTEGER;
  monthly_used INTEGER;
  monthly_limit INTEGER;
  can_transform BOOLEAN;
  is_overage BOOLEAN;
BEGIN
  -- Get user info
  SELECT subscription_tier, transformations_total, transformations_this_month
  INTO user_tier, total_used, monthly_used
  FROM public.user_profiles WHERE id = user_uuid;

  -- Free tier: hard cap at 5 total, forever
  IF user_tier = 'free' THEN
    can_transform := total_used < 5;
    RETURN json_build_object(
      'can_transform', can_transform,
      'remaining', GREATEST(0, 5 - total_used),
      'is_overage', FALSE,
      'tier', 'free',
      'message', CASE WHEN can_transform THEN NULL ELSE 'Free limit reached. Upgrade to continue.' END
    );
  END IF;

  -- Get subscription limit
  SELECT transformations_limit INTO monthly_limit
  FROM public.subscriptions WHERE user_id = user_uuid AND status = 'active';

  -- Default limits if no subscription found
  IF monthly_limit IS NULL THEN
    monthly_limit := CASE user_tier
      WHEN 'pro' THEN 300
      WHEN 'pro_plus' THEN 1000
      WHEN 'clinic' THEN 2000
      ELSE 0
    END;
  END IF;

  -- Paid tiers: allow overage
  is_overage := monthly_used >= monthly_limit;

  RETURN json_build_object(
    'can_transform', TRUE,  -- Paid users can always transform (overage billing)
    'remaining', GREATEST(0, monthly_limit - monthly_used),
    'is_overage', is_overage,
    'tier', user_tier,
    'monthly_limit', monthly_limit,
    'monthly_used', monthly_used,
    'message', CASE WHEN is_overage THEN 'Overage rates apply' ELSE NULL END
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Increment transformation count with limit check
CREATE OR REPLACE FUNCTION public.use_transformation(user_uuid UUID)
RETURNS JSON AS $$
DECLARE
  limit_check JSON;
  user_tier TEXT;
BEGIN
  -- Check limit first
  limit_check := public.check_transformation_limit(user_uuid);

  -- Block free users who hit limit
  IF NOT (limit_check->>'can_transform')::BOOLEAN THEN
    RETURN limit_check;
  END IF;

  -- Get tier
  SELECT subscription_tier INTO user_tier FROM public.user_profiles WHERE id = user_uuid;

  -- Increment appropriate counter
  IF user_tier = 'free' THEN
    UPDATE public.user_profiles
    SET transformations_total = transformations_total + 1,
        last_transformation_date = CURRENT_DATE
    WHERE id = user_uuid;
  ELSE
    UPDATE public.user_profiles
    SET transformations_this_month = transformations_this_month + 1,
        transformations_total = transformations_total + 1,
        last_transformation_date = CURRENT_DATE
    WHERE id = user_uuid;
  END IF;

  -- Return updated status
  RETURN public.check_transformation_limit(user_uuid);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Generate share token
CREATE OR REPLACE FUNCTION public.generate_share_token()
RETURNS TEXT AS $$
BEGIN
  RETURN encode(gen_random_bytes(16), 'hex');
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- STORAGE BUCKETS (run separately in Supabase dashboard)
-- ==========================================
-- 1. user-uploads (private) - Original user photos
-- 2. transformation-results (private) - AI-generated results
-- 3. shared-results (public) - Publicly shareable with watermark
-- 4. clinic-exports (private) - PDF reports for clinics

-- Storage RLS policies should be configured in Supabase dashboard:
-- user-uploads: Users can only access folder matching their UID
-- transformation-results: Users can only access folder matching their UID
-- shared-results: Public read access
-- clinic-exports: Access via share link only
