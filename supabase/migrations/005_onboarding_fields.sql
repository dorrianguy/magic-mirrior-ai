-- Magic Mirror AI - Onboarding Fields Migration
-- ==========================================
-- Adds onboarding-related fields to user_profiles

ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS onboarding_step INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS user_intent TEXT CHECK (user_intent IN ('cosmetic_procedures', 'fitness_goals', 'clinic_use', 'exploring')),
ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ;

-- Create index for querying users who haven't completed onboarding
CREATE INDEX IF NOT EXISTS idx_user_profiles_onboarding ON public.user_profiles(onboarding_completed, created_at);

-- Add comment
COMMENT ON COLUMN public.user_profiles.onboarding_completed IS 'Whether the user has completed the first-time onboarding flow';
COMMENT ON COLUMN public.user_profiles.onboarding_step IS 'Current step in onboarding (0-4)';
COMMENT ON COLUMN public.user_profiles.user_intent IS 'Why the user signed up: cosmetic_procedures, fitness_goals, clinic_use, or exploring';
COMMENT ON COLUMN public.user_profiles.onboarding_completed_at IS 'Timestamp when onboarding was completed';
