// Stripe Webhook Handler for Magic Mirror AI Subscriptions
// =========================================================
// Handles all Stripe subscription lifecycle events

import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import {
  syncUserSubscription,
  handleSubscriptionUpgrade,
  handleSubscriptionDowngrade,
  handleSubscriptionCancellation,
  handlePaymentFailure,
  handleSuccessfulPayment,
  getUserIdFromSubscription,
  getUserIdFromCustomer,
  sendWelcomeEmail,
  getSubscriptionTier,
  getTransformLimit,
} from '@/src/services/stripeService'

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-11-17.clover',
})

// Webhook secret for signature verification
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!

/**
 * POST /api/webhooks/stripe
 * Handles incoming Stripe webhook events
 */
export async function POST(request: Request) {
  // Get raw body for signature verification
  const body = await request.text()
  const signature = request.headers.get('stripe-signature')

  if (!signature) {
    console.error('Missing Stripe signature header')
    return NextResponse.json(
      { error: 'Missing signature' },
      { status: 400 }
    )
  }

  let event: Stripe.Event

  // Verify webhook signature
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      webhookSecret
    )
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message)
    return NextResponse.json(
      { error: 'Invalid signature' },
      { status: 400 }
    )
  }

  // Log the event for debugging
  console.log(`[Webhook] Received event: ${event.type}`)

  // Process the event
  try {
    switch (event.type) {
      // ==========================================
      // 1. NEW SUBSCRIPTION CREATED
      // ==========================================
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session

        // Only process subscription checkouts
        if (session.mode !== 'subscription') {
          console.log('[Webhook] Skipping non-subscription checkout')
          break
        }

        // Get subscription details
        const subscription = await stripe.subscriptions.retrieve(
          session.subscription as string
        )

        const userId = await getUserIdFromSubscription(subscription)

        if (!userId) {
          console.error('[Webhook] No user ID found in subscription metadata')
          break
        }

        // Sync subscription to database
        await syncUserSubscription(userId, subscription)

        // Get tier for welcome email
        const tier = getSubscriptionTier(subscription.items.data[0]?.price.id)

        // Send welcome email (currently just logs)
        await sendWelcomeEmail(userId, tier)

        console.log(`[Webhook] New subscription created for user ${userId}`)
        break
      }

      // ==========================================
      // 2. SUBSCRIPTION UPDATED (Plan Change)
      // ==========================================
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription
        const previousAttributes = event.data.previous_attributes as any

        const userId = await getUserIdFromSubscription(subscription)

        if (!userId) {
          console.error('[Webhook] No user ID found in subscription metadata')
          break
        }

        // Check if plan changed (price ID changed)
        const oldPriceId = previousAttributes?.items?.data?.[0]?.price?.id
        const newPriceId = subscription.items.data[0]?.price.id

        if (oldPriceId && newPriceId && oldPriceId !== newPriceId) {
          const oldTier = getSubscriptionTier(oldPriceId)
          const newTier = getSubscriptionTier(newPriceId)

          const oldLimit = getTransformLimit(oldTier)
          const newLimit = getTransformLimit(newTier)

          // Determine if upgrade or downgrade
          if (newLimit > oldLimit) {
            // UPGRADE - Immediate access
            await handleSubscriptionUpgrade(userId, oldTier, newTier, subscription)
            console.log(`[Webhook] Subscription upgraded: ${oldTier} -> ${newTier}`)
          } else {
            // DOWNGRADE - Effective at end of billing period
            await handleSubscriptionDowngrade(userId, subscription)
            console.log(`[Webhook] Subscription downgrade scheduled: ${oldTier} -> ${newTier}`)
          }
        } else {
          // No plan change, just sync the subscription
          await syncUserSubscription(userId, subscription)
          console.log(`[Webhook] Subscription updated for user ${userId}`)
        }

        break
      }

      // ==========================================
      // 3. SUBSCRIPTION CANCELLED
      // ==========================================
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription

        const userId = await getUserIdFromSubscription(subscription)

        if (!userId) {
          console.error('[Webhook] No user ID found in subscription metadata')
          break
        }

        // Handle cancellation
        await handleSubscriptionCancellation(userId, subscription.id)

        console.log(`[Webhook] Subscription cancelled for user ${userId}`)
        break
      }

      // ==========================================
      // 4. PAYMENT FAILED
      // ==========================================
      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice

        const subscriptionId = (invoice as any).subscription as string

        if (!subscriptionId) {
          console.log('[Webhook] Invoice not associated with subscription')
          break
        }

        // Get subscription to find user ID
        const subscription = await stripe.subscriptions.retrieve(subscriptionId)
        const userId = await getUserIdFromSubscription(subscription)

        if (!userId) {
          // Try to get user from customer
          const customerId = invoice.customer as string
          const userIdFromCustomer = await getUserIdFromCustomer(customerId)

          if (userIdFromCustomer) {
            await handlePaymentFailure(userIdFromCustomer, subscriptionId)
            console.log(`[Webhook] Payment failed for user ${userIdFromCustomer}`)
          } else {
            console.error('[Webhook] Could not find user for failed payment')
          }
        } else {
          await handlePaymentFailure(userId, subscriptionId)
          console.log(`[Webhook] Payment failed for user ${userId}`)
        }

        // TODO: Send payment failure email to user
        console.log('[EMAIL] Would send payment failure notification')

        break
      }

      // ==========================================
      // 5. PAYMENT SUCCEEDED (Renewal)
      // ==========================================
      case 'invoice.paid': {
        const invoice = event.data.object as Stripe.Invoice

        const subscriptionId = (invoice as any).subscription as string

        if (!subscriptionId) {
          console.log('[Webhook] Invoice not associated with subscription')
          break
        }

        // Get subscription to find user ID
        const subscription = await stripe.subscriptions.retrieve(subscriptionId)
        const userId = await getUserIdFromSubscription(subscription)

        if (!userId) {
          // Try to get user from customer
          const customerId = invoice.customer as string
          const userIdFromCustomer = await getUserIdFromCustomer(customerId)

          if (userIdFromCustomer) {
            await handleSuccessfulPayment(userIdFromCustomer, subscription)
            console.log(`[Webhook] Payment successful for user ${userIdFromCustomer}`)
          } else {
            console.error('[Webhook] Could not find user for successful payment')
          }
        } else {
          await handleSuccessfulPayment(userId, subscription)
          console.log(`[Webhook] Payment successful for user ${userId}`)
        }

        break
      }

      // ==========================================
      // 6. SUBSCRIPTION PAUSED
      // ==========================================
      case 'customer.subscription.paused': {
        const subscription = event.data.object as Stripe.Subscription

        const userId = await getUserIdFromSubscription(subscription)

        if (userId) {
          // Sync to update status to 'paused'
          await syncUserSubscription(userId, subscription)
          console.log(`[Webhook] Subscription paused for user ${userId}`)
        }

        break
      }

      // ==========================================
      // 7. SUBSCRIPTION RESUMED
      // ==========================================
      case 'customer.subscription.resumed': {
        const subscription = event.data.object as Stripe.Subscription

        const userId = await getUserIdFromSubscription(subscription)

        if (userId) {
          // Sync to update status to 'active'
          await syncUserSubscription(userId, subscription)
          console.log(`[Webhook] Subscription resumed for user ${userId}`)
        }

        break
      }

      // ==========================================
      // 8. TRIAL STARTED
      // ==========================================
      case 'customer.subscription.trial_will_end': {
        const subscription = event.data.object as Stripe.Subscription

        const userId = await getUserIdFromSubscription(subscription)

        if (userId) {
          // TODO: Send trial ending soon email
          console.log(`[EMAIL] Trial ending soon for user ${userId}`)
        }

        break
      }

      // ==========================================
      // DEFAULT: Unhandled event
      // ==========================================
      default:
        console.log(`[Webhook] Unhandled event type: ${event.type}`)
    }

    // Return 200 to acknowledge receipt
    return NextResponse.json({ received: true })
  } catch (error: any) {
    console.error('[Webhook] Error processing event:', error)

    // Still return 200 to prevent Stripe from retrying
    // But log the error for investigation
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}

/**
 * GET /api/webhooks/stripe
 * Health check endpoint
 */
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    message: 'Stripe webhook endpoint is active',
  })
}
