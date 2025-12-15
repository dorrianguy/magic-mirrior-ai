-- Add Payment Issue Tracking to User Profiles
-- =============================================
-- Migration: 002
-- Description: Add payment_issue flag and last_payment_attempt for better payment tracking

-- Add payment_issue flag to user_profiles
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS payment_issue BOOLEAN DEFAULT FALSE;

-- Add last_payment_attempt timestamp
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS last_payment_attempt TIMESTAMPTZ;

-- Add grace_period_ends for managing payment grace periods
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS grace_period_ends TIMESTAMPTZ;

-- Create index for finding users with payment issues
CREATE INDEX IF NOT EXISTS idx_user_profiles_payment_issue
ON public.user_profiles(payment_issue)
WHERE payment_issue = TRUE;

-- Add comment for documentation
COMMENT ON COLUMN public.user_profiles.payment_issue IS 'Flag indicating user has a payment issue (past_due subscription)';
COMMENT ON COLUMN public.user_profiles.last_payment_attempt IS 'Timestamp of the last payment attempt (successful or failed)';
COMMENT ON COLUMN public.user_profiles.grace_period_ends IS 'When the grace period ends for past_due subscriptions';
