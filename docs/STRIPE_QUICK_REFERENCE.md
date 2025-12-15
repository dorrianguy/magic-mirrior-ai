# Stripe Webhook Quick Reference

## Files Created

1. **`c:\Users\chad420\Downloads\magic-mirror-ai\src\services\stripeService.ts`**
   - Helper functions for subscription management
   - Tier mapping, limits, sync logic

2. **`c:\Users\chad420\Downloads\magic-mirror-ai\app\api\webhooks\stripe\route.ts`**
   - Main webhook event handler
   - Handles all subscription lifecycle events

3. **`c:\Users\chad420\Downloads\magic-mirror-ai\supabase\migrations\002_add_payment_tracking.sql`**
   - Database migration for payment tracking
   - Adds: payment_issue, grace_period_ends, last_payment_attempt

## Webhook Events Handled

| Event | Action | Database Updates |
|-------|--------|------------------|
| `checkout.session.completed` | New subscription | `subscription_tier`, `transformations_this_month`, `subscriptions` table |
| `customer.subscription.updated` | Upgrade/downgrade | `subscription_tier`, usage limits, subscription record |
| `customer.subscription.deleted` | Cancel subscription | Set to 'free' tier, hard cap 5 transforms |
| `invoice.payment_failed` | Payment failure | `payment_issue=true`, set grace period (7 days) |
| `invoice.paid` | Successful renewal | Reset `transformations_this_month=0`, clear payment flags |

## Key Functions

### stripeService.ts

```typescript
// Get tier from price ID
getSubscriptionTier(priceId: string): SubscriptionTier

// Get usage limit for tier
getTransformLimit(tier: SubscriptionTier): number

// Sync full subscription to database
syncUserSubscription(userId: string, subscription: Stripe.Subscription)

// Handle upgrade (immediate access)
handleSubscriptionUpgrade(userId, oldTier, newTier, subscription)

// Handle downgrade (end of period)
handleSubscriptionDowngrade(userId, subscription)

// Handle cancellation
handleSubscriptionCancellation(userId, subscriptionId)

// Handle payment failure (7-day grace period)
handlePaymentFailure(userId, subscriptionId)

// Handle successful payment (reset usage)
handleSuccessfulPayment(userId, subscription)
```

## Usage Limits by Tier

| Tier | Monthly Limit | Total Limit | Overage |
|------|---------------|-------------|---------|
| free | N/A | 5 (lifetime) | No |
| pro | 300 | Unlimited | $0.05 |
| pro_plus | 1000 | Unlimited | $0.04 |
| clinic | 2000 | Unlimited | $0.03 |

## Setup Steps

1. **Run database migration:**
   ```sql
   -- In Supabase SQL Editor
   ALTER TABLE public.user_profiles
   ADD COLUMN IF NOT EXISTS payment_issue BOOLEAN DEFAULT FALSE,
   ADD COLUMN IF NOT EXISTS last_payment_attempt TIMESTAMPTZ,
   ADD COLUMN IF NOT EXISTS grace_period_ends TIMESTAMPTZ;
   ```

2. **Configure Stripe webhook:**
   - URL: `https://your-domain.com/api/webhooks/stripe`
   - Events: All subscription and invoice events
   - Copy webhook secret to `.env.local`

3. **Environment variables:**
   ```env
   STRIPE_SECRET_KEY=sk_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   NEXT_PUBLIC_STRIPE_PRO_PRICE_ID=price_...
   NEXT_PUBLIC_STRIPE_PRO_PLUS_PRICE_ID=price_...
   NEXT_PUBLIC_STRIPE_CLINIC_PRICE_ID=price_...
   ```

## Testing with Stripe CLI

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login
stripe login

# Forward webhooks to local
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Trigger test events
stripe trigger checkout.session.completed
stripe trigger invoice.paid
stripe trigger invoice.payment_failed
stripe trigger customer.subscription.deleted
```

## Common Patterns

### Check if user can transform

```typescript
const { data: profile } = await supabase
  .from('user_profiles')
  .select('subscription_tier, transformations_this_month, transformations_total')
  .eq('id', userId)
  .single()

if (profile.subscription_tier === 'free') {
  return profile.transformations_total < 5
}

// Paid users can always transform (overage allowed)
return true
```

### Get user's remaining quota

```typescript
const result = await supabase.rpc('check_transformation_limit', {
  user_uuid: userId
})

// Returns:
// {
//   can_transform: boolean,
//   remaining: number,
//   is_overage: boolean,
//   tier: string,
//   message: string | null
// }
```

## Troubleshooting

### Webhook not receiving events
- Check Stripe Dashboard > Webhooks > Recent deliveries
- Verify URL is correct and accessible
- Ensure events are selected in webhook configuration

### Signature verification failed
- Check `STRIPE_WEBHOOK_SECRET` is correct
- Verify you're using the right secret for test/live mode
- Ensure raw body is being used for verification

### User ID not found
- Verify metadata is set in checkout session
- Check `supabase_user_id` in subscription metadata
- Fallback will attempt customer lookup

### Database not updating
- Check `SUPABASE_SERVICE_ROLE_KEY` is set correctly
- Verify migrations have been run
- Check RLS policies (service role should bypass)

## Security Checklist

- ✅ Webhook signature verification
- ✅ Service role key stored securely
- ✅ Raw body parsing for crypto validation
- ✅ Error handling prevents retries
- ✅ Grace period for payment failures
- ✅ No sensitive data in logs

## Next Steps

1. **Email Integration**: Replace `sendWelcomeEmail()` placeholder with actual email service
2. **Admin Dashboard**: Create UI to monitor subscriptions and payment issues
3. **Analytics**: Track subscription metrics and usage patterns
4. **Alerts**: Set up notifications for payment failures and cancellations

## Documentation

- Full setup guide: `docs/STRIPE_WEBHOOK_SETUP.md`
- Implementation details: `docs/STRIPE_IMPLEMENTATION.md`
- This quick reference: `docs/STRIPE_QUICK_REFERENCE.md`
