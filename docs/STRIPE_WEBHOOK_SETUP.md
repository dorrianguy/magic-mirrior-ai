# Stripe Webhook Setup Guide

This guide explains how to set up and test the Stripe webhook integration for Magic Mirror AI subscriptions.

## Overview

The webhook handler manages the complete subscription lifecycle:

1. **New Subscriptions** - `checkout.session.completed`
2. **Plan Changes** - `customer.subscription.updated`
3. **Cancellations** - `customer.subscription.deleted`
4. **Payment Failures** - `invoice.payment_failed`
5. **Successful Renewals** - `invoice.paid`

## Setup Steps

### 1. Environment Variables

Ensure these variables are set in `.env.local`:

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PRO_PRICE_ID=price_...
NEXT_PUBLIC_STRIPE_PRO_PLUS_PRICE_ID=price_...
NEXT_PUBLIC_STRIPE_CLINIC_PRICE_ID=price_...
```

### 2. Database Migration

Run the payment tracking migration:

```bash
# In Supabase SQL Editor
psql < supabase/migrations/002_add_payment_tracking.sql
```

Or manually run in Supabase dashboard:

```sql
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS payment_issue BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS last_payment_attempt TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS grace_period_ends TIMESTAMPTZ;
```

### 3. Webhook Endpoint URL

The webhook endpoint is available at:

- **Local**: `http://localhost:3000/api/webhooks/stripe`
- **Production**: `https://your-domain.com/api/webhooks/stripe`

### 4. Stripe Dashboard Configuration

1. Go to [Stripe Dashboard > Developers > Webhooks](https://dashboard.stripe.com/webhooks)
2. Click "Add endpoint"
3. Enter your webhook URL
4. Select these events:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `customer.subscription.paused`
   - `customer.subscription.resumed`
   - `customer.subscription.trial_will_end`
   - `invoice.paid`
   - `invoice.payment_failed`
5. Copy the webhook signing secret
6. Add it to `.env.local` as `STRIPE_WEBHOOK_SECRET`

## Testing Locally

### Using Stripe CLI

1. Install Stripe CLI:
   ```bash
   # macOS
   brew install stripe/stripe-cli/stripe

   # Windows
   scoop install stripe
   ```

2. Login to Stripe:
   ```bash
   stripe login
   ```

3. Forward webhooks to local server:
   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```

4. Copy the webhook signing secret from the CLI output and add to `.env.local`

5. Trigger test events:
   ```bash
   # Test new subscription
   stripe trigger checkout.session.completed

   # Test payment success
   stripe trigger invoice.paid

   # Test payment failure
   stripe trigger invoice.payment_failed

   # Test subscription cancellation
   stripe trigger customer.subscription.deleted
   ```

### Manual Testing

1. Create a test customer in Stripe Dashboard
2. Create a test subscription
3. Observe webhook logs in:
   - Stripe Dashboard > Developers > Webhooks > Click your endpoint
   - Your server logs (console)

## Webhook Event Handlers

### 1. `checkout.session.completed`

**What it does:**
- Creates new subscription in database
- Sets user tier based on price ID
- Resets monthly usage to tier limit
- Sends welcome email

**Database updates:**
- `user_profiles.subscription_tier`
- `user_profiles.transformations_this_month`
- `subscriptions` (upsert)

### 2. `customer.subscription.updated`

**What it does:**
- Detects plan changes (upgrade/downgrade)
- Upgrades: Immediate access with new limit
- Downgrades: Effective at end of billing period
- Syncs subscription status

**Database updates:**
- `user_profiles.subscription_tier`
- `user_profiles.transformations_this_month`
- `subscriptions.plan`
- `subscriptions.status`

### 3. `customer.subscription.deleted`

**What it does:**
- Downgrades user to free tier
- Sets hard cap of 5 total transforms
- Marks subscription as canceled

**Database updates:**
- `user_profiles.subscription_tier = 'free'`
- `user_profiles.transformations_this_month = 5`
- `subscriptions.status = 'canceled'`

### 4. `invoice.payment_failed`

**What it does:**
- Marks account as payment_issue
- Sets 7-day grace period
- Keeps tier active during grace period
- Logs failure for follow-up

**Database updates:**
- `subscriptions.status = 'past_due'`
- `user_profiles.payment_issue = true`
- `user_profiles.grace_period_ends`
- `user_profiles.last_payment_attempt`

### 5. `invoice.paid`

**What it does:**
- Resets monthly transformation count to 0
- Clears payment issue flags
- Updates billing period dates
- Confirms active status

**Database updates:**
- `user_profiles.transformations_this_month = 0`
- `user_profiles.payment_issue = false`
- `user_profiles.usage_reset_date`
- `subscriptions.status = 'active'`

## Subscription Tiers & Limits

| Tier | Monthly Limit | Total Limit | Overage Rate |
|------|---------------|-------------|--------------|
| Free | N/A | 5 (lifetime) | N/A |
| Pro | 300 | Unlimited | $0.05/transform |
| Pro Plus | 1000 | Unlimited | $0.04/transform |
| Clinic | 2000 | Unlimited | $0.03/transform |

## Error Handling

The webhook handler:
- ✅ Verifies Stripe signature before processing
- ✅ Returns 200 immediately to prevent retries
- ✅ Logs all errors for investigation
- ✅ Handles missing metadata gracefully
- ✅ Falls back to customer lookup if metadata missing

## Monitoring

### Check webhook health:
```bash
curl http://localhost:3000/api/webhooks/stripe
```

Expected response:
```json
{
  "status": "ok",
  "message": "Stripe webhook endpoint is active"
}
```

### View recent webhook deliveries:
- Stripe Dashboard > Developers > Webhooks > Your endpoint > Recent deliveries

### Common issues:

1. **Signature verification failed**
   - Check `STRIPE_WEBHOOK_SECRET` is correct
   - Ensure you're using the right secret for test/live mode

2. **User ID not found**
   - Verify metadata is set in checkout session
   - Check `supabase_user_id` in subscription metadata

3. **Database errors**
   - Run migrations
   - Check RLS policies allow service role access
   - Verify `SUPABASE_SERVICE_ROLE_KEY` is set

## Security Considerations

- ✅ Webhook signature verification prevents spoofing
- ✅ Service role key used for database access (bypasses RLS)
- ✅ No sensitive data logged
- ✅ Grace period prevents immediate access loss on payment failure
- ✅ Status tracking prevents unauthorized access after cancellation

## Production Deployment

1. Update webhook URL in Stripe Dashboard to production URL
2. Use live mode webhook secret (starts with `whsec_`)
3. Enable webhook monitoring/alerts
4. Set up error tracking (Sentry, LogRocket, etc.)
5. Test all events in production with test customers

## Troubleshooting

### Webhook not receiving events

1. Check endpoint is accessible:
   ```bash
   curl https://your-domain.com/api/webhooks/stripe
   ```

2. Verify events are selected in Stripe Dashboard

3. Check recent deliveries for error responses

### Database not updating

1. Check service role key is correct
2. Verify migrations have been run
3. Check RLS policies
4. Look for errors in webhook logs

### User still has access after cancellation

1. Check `customer.subscription.deleted` event was received
2. Verify database was updated
3. Check frontend is reading from `user_profiles.subscription_tier`
4. Clear user session cache

## Migration Path

If you have an existing webhook at `/api/webhook/route.ts`:

1. Update Stripe Dashboard to point to new endpoint: `/api/webhooks/stripe`
2. Test thoroughly with Stripe CLI
3. Remove old webhook route after successful migration
4. Update any documentation referencing old endpoint

---

**Need help?** Check Stripe webhook logs and application server logs for detailed error messages.
