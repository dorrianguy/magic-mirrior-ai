// Stripe Service - Helper Functions for Subscription Management
// =============================================================

import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

// Initialize Supabase admin client (server-side only)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-service-role-key',
  { auth: { persistSession: false } }
)

// Subscription tier type
export type SubscriptionTier = 'free' | 'pro' | 'pro_plus' | 'clinic'

// Transformation limits by tier
const TIER_LIMITS: Record<SubscriptionTier, number> = {
  free: 5,        // Total lifetime limit
  pro: 300,       // Monthly limit
  pro_plus: 1000, // Monthly limit
  clinic: 2000,   // Monthly limit per user
}

/**
 * Get subscription tier from Stripe price ID
 */
export function getSubscriptionTier(priceId: string): SubscriptionTier {
  const proPriceId = process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID
  const proPlusPriceId = process.env.NEXT_PUBLIC_STRIPE_PRO_PLUS_PRICE_ID
  const clinicPriceId = process.env.NEXT_PUBLIC_STRIPE_CLINIC_PRICE_ID

  if (priceId === proPriceId) return 'pro'
  if (priceId === proPlusPriceId) return 'pro_plus'
  if (priceId === clinicPriceId) return 'clinic'

  // Default to free if price ID not recognized
  console.warn(`Unknown price ID: ${priceId}, defaulting to free tier`)
  return 'free'
}

/**
 * Get transformation limit for a tier
 */
export function getTransformLimit(tier: SubscriptionTier): number {
  return TIER_LIMITS[tier] || 0
}

/**
 * Sync user subscription data from Stripe subscription object
 */
export async function syncUserSubscription(
  userId: string,
  subscription: Stripe.Subscription
): Promise<void> {
  try {
    const priceId = subscription.items.data[0]?.price.id
    const tier = getSubscriptionTier(priceId)
    const limit = getTransformLimit(tier)

    // Update user profile
    await supabaseAdmin
      .from('user_profiles')
      .update({
        subscription_tier: tier,
        transformations_this_month: limit, // Reset to full limit on new subscription
      })
      .eq('id', userId)

    // Upsert subscription record
    await supabaseAdmin.from('subscriptions').upsert({
      user_id: userId,
      stripe_subscription_id: subscription.id,
      stripe_price_id: priceId,
      plan: tier === 'free' ? 'pro' : tier, // Map tier to plan
      status: subscription.status,
      current_period_start: new Date((subscription as any).current_period_start * 1000).toISOString(),
      current_period_end: new Date((subscription as any).current_period_end * 1000).toISOString(),
      transformations_limit: limit,
    })

    console.log(`Synced subscription for user ${userId}: ${tier} tier, ${limit} transforms/month`)
  } catch (error) {
    console.error('Error syncing user subscription:', error)
    throw error
  }
}

/**
 * Handle subscription upgrade (immediate access)
 */
export async function handleSubscriptionUpgrade(
  userId: string,
  oldTier: SubscriptionTier,
  newTier: SubscriptionTier,
  subscription: Stripe.Subscription
): Promise<void> {
  try {
    const newLimit = getTransformLimit(newTier)

    // Upgrade gives immediate access with full new limit
    await supabaseAdmin
      .from('user_profiles')
      .update({
        subscription_tier: newTier,
        transformations_this_month: newLimit, // Reset to new tier's limit
      })
      .eq('id', userId)

    // Update subscription record
    await supabaseAdmin
      .from('subscriptions')
      .update({
        plan: newTier === 'free' ? 'pro' : newTier,
        status: subscription.status,
        transformations_limit: newLimit,
        current_period_start: new Date((subscription as any).current_period_start * 1000).toISOString(),
        current_period_end: new Date((subscription as any).current_period_end * 1000).toISOString(),
      })
      .eq('stripe_subscription_id', subscription.id)

    console.log(`Upgraded user ${userId} from ${oldTier} to ${newTier}`)
  } catch (error) {
    console.error('Error handling subscription upgrade:', error)
    throw error
  }
}

/**
 * Handle subscription downgrade (effective at end of billing period)
 */
export async function handleSubscriptionDowngrade(
  userId: string,
  subscription: Stripe.Subscription
): Promise<void> {
  try {
    // For downgrades, Stripe handles the timing
    // We just update the subscription record
    // The tier change will happen when subscription.updated fires at period end
    await supabaseAdmin
      .from('subscriptions')
      .update({
        status: subscription.status,
        current_period_end: new Date((subscription as any).current_period_end * 1000).toISOString(),
      })
      .eq('stripe_subscription_id', subscription.id)

    console.log(`Scheduled downgrade for user ${userId} at period end`)
  } catch (error) {
    console.error('Error handling subscription downgrade:', error)
    throw error
  }
}

/**
 * Handle subscription cancellation
 */
export async function handleSubscriptionCancellation(
  userId: string,
  subscriptionId: string
): Promise<void> {
  try {
    // Update subscription status
    await supabaseAdmin
      .from('subscriptions')
      .update({ status: 'canceled' })
      .eq('stripe_subscription_id', subscriptionId)

    // Downgrade user to free tier with hard cap
    await supabaseAdmin
      .from('user_profiles')
      .update({
        subscription_tier: 'free',
        transformations_this_month: 5, // Free tier gets 5 total transforms
      })
      .eq('id', userId)

    console.log(`Cancelled subscription for user ${userId}`)
  } catch (error) {
    console.error('Error handling subscription cancellation:', error)
    throw error
  }
}

/**
 * Handle payment failure
 */
export async function handlePaymentFailure(
  userId: string,
  subscriptionId: string
): Promise<void> {
  try {
    // Update subscription status to past_due
    await supabaseAdmin
      .from('subscriptions')
      .update({ status: 'past_due' })
      .eq('stripe_subscription_id', subscriptionId)

    // Mark user profile with payment issue flag
    // Grace period: 7 days to update payment method
    const gracePeriodEnds = new Date()
    gracePeriodEnds.setDate(gracePeriodEnds.getDate() + 7)

    await supabaseAdmin
      .from('user_profiles')
      .update({
        payment_issue: true,
        last_payment_attempt: new Date().toISOString(),
        grace_period_ends: gracePeriodEnds.toISOString(),
      })
      .eq('id', userId)

    console.log(`Payment failed for user ${userId}, grace period until ${gracePeriodEnds.toISOString()}`)
  } catch (error) {
    console.error('Error handling payment failure:', error)
    throw error
  }
}

/**
 * Handle successful payment (renewal)
 */
export async function handleSuccessfulPayment(
  userId: string,
  subscription: Stripe.Subscription
): Promise<void> {
  try {
    const tier = getSubscriptionTier(subscription.items.data[0]?.price.id)
    const limit = getTransformLimit(tier)

    // Reset monthly transformation count and clear payment issues
    await supabaseAdmin
      .from('user_profiles')
      .update({
        transformations_this_month: 0,
        usage_reset_date: new Date().toISOString().split('T')[0], // Today's date
        payment_issue: false, // Clear payment issue flag
        last_payment_attempt: new Date().toISOString(),
        grace_period_ends: null, // Clear grace period
      })
      .eq('id', userId)

    // Update subscription status to active
    await supabaseAdmin
      .from('subscriptions')
      .update({
        status: 'active',
        current_period_start: new Date((subscription as any).current_period_start * 1000).toISOString(),
        current_period_end: new Date((subscription as any).current_period_end * 1000).toISOString(),
      })
      .eq('stripe_subscription_id', subscription.id)

    console.log(`Payment successful for user ${userId}, reset usage to 0/${limit}`)
  } catch (error) {
    console.error('Error handling successful payment:', error)
    throw error
  }
}

/**
 * Get user ID from Stripe subscription metadata
 */
export async function getUserIdFromSubscription(
  subscription: Stripe.Subscription
): Promise<string | null> {
  return subscription.metadata.supabase_user_id || null
}

/**
 * Get user ID from Stripe customer ID
 */
export async function getUserIdFromCustomer(
  customerId: string
): Promise<string | null> {
  try {
    const { data } = await supabaseAdmin
      .from('user_profiles')
      .select('id')
      .eq('stripe_customer_id', customerId)
      .single()

    return data?.id || null
  } catch (error) {
    console.error('Error getting user ID from customer:', error)
    return null
  }
}

/**
 * Send welcome email (placeholder - log for now)
 */
export async function sendWelcomeEmail(
  userId: string,
  tier: SubscriptionTier
): Promise<void> {
  // TODO: Integrate with email service (SendGrid, Resend, etc.)
  console.log(`[EMAIL] Sending welcome email to user ${userId} for ${tier} tier`)

  // Get user email from profile
  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('email, name')
    .eq('id', userId)
    .single()

  if (profile?.email) {
    console.log(`[EMAIL] To: ${profile.email}`)
    console.log(`[EMAIL] Subject: Welcome to Magic Mirror AI ${tier.toUpperCase()}`)
    console.log(`[EMAIL] Body: Hi ${profile.name || 'there'}, welcome to the ${tier} tier!`)
  }
}
