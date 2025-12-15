# Stripe Webhook Implementation

Complete Stripe subscription management system for Magic Mirror AI.

## File Structure

```
magic-mirror-ai/
├── src/services/
│   └── stripeService.ts          # Helper functions for subscription management
├── app/api/
│   ├── checkout/route.ts         # Existing: Create checkout session
│   └── webhooks/stripe/route.ts  # NEW: Webhook event handler
├── supabase/migrations/
│   ├── 001_magic_mirror_schema.sql
│   └── 002_add_payment_tracking.sql  # NEW: Payment issue tracking
└── docs/
    └── STRIPE_WEBHOOK_SETUP.md   # Setup & testing guide
```

## Components

### 1. `src/services/stripeService.ts`

Centralized helper functions for subscription management.

**Exports:**

- `getSubscriptionTier(priceId)` - Map Stripe price ID to tier
- `getTransformLimit(tier)` - Get usage limit for tier
- `syncUserSubscription(userId, subscription)` - Full subscription sync
- `handleSubscriptionUpgrade(userId, oldTier, newTier, subscription)` - Upgrade logic
- `handleSubscriptionDowngrade(userId, subscription)` - Downgrade scheduling
- `handleSubscriptionCancellation(userId, subscriptionId)` - Cancel & downgrade
- `handlePaymentFailure(userId, subscriptionId)` - Grace period management
- `handleSuccessfulPayment(userId, subscription)` - Reset usage on renewal
- `getUserIdFromSubscription(subscription)` - Extract user from metadata
- `getUserIdFromCustomer(customerId)` - Fallback user lookup
- `sendWelcomeEmail(userId, tier)` - Welcome email placeholder

**Key Features:**

- Automatic tier detection from price ID
- Usage limit management by tier
- Grace period handling (7 days)
- Payment failure tracking
- Upgrade/downgrade differentiation

### 2. `app/api/webhooks/stripe/route.ts`

Main webhook event handler.

**Handled Events:**

1. **`checkout.session.completed`**
   - New subscription created
   - Sync to database
   - Send welcome email

2. **`customer.subscription.updated`**
   - Detect plan changes
   - Upgrade: Immediate access
   - Downgrade: End of period
   - Sync status changes

3. **`customer.subscription.deleted`**
   - Cancel subscription
   - Downgrade to free tier
   - Set hard cap (5 transforms)

4. **`invoice.payment_failed`**
   - Mark as past_due
   - Set payment_issue flag
   - Start grace period (7 days)
   - Log for follow-up

5. **`invoice.paid`**
   - Reset monthly usage to 0
   - Clear payment issues
   - Update billing period

6. **`customer.subscription.paused`** (Bonus)
   - Sync paused status

7. **`customer.subscription.resumed`** (Bonus)
   - Restore active status

8. **`customer.subscription.trial_will_end`** (Bonus)
   - Trial ending reminder

**Security:**

- ✅ Webhook signature verification
- ✅ Raw body parsing for crypto validation
- ✅ Service role for database access
- ✅ Error handling prevents retries

### 3. Database Schema Updates

**New fields in `user_profiles`:**

```sql
payment_issue BOOLEAN DEFAULT FALSE
last_payment_attempt TIMESTAMPTZ
grace_period_ends TIMESTAMPTZ
```

**Purpose:**

- Track payment failures
- Manage grace periods
- Prevent immediate service disruption

## Data Flow

### New Subscription

```
User completes checkout
    ↓
Stripe sends checkout.session.completed
    ↓
Webhook handler processes event
    ↓
syncUserSubscription() called
    ↓
Database updated:
  - user_profiles.subscription_tier = tier
  - user_profiles.transformations_this_month = limit
  - subscriptions record upserted
    ↓
Welcome email sent (logged)
```

### Upgrade

```
User upgrades plan
    ↓
Stripe sends customer.subscription.updated
    ↓
Webhook detects price change
    ↓
handleSubscriptionUpgrade() called
    ↓
Database updated immediately:
  - user_profiles.subscription_tier = new tier
  - user_profiles.transformations_this_month = new limit
    ↓
User has immediate access to higher tier
```

### Downgrade

```
User downgrades plan
    ↓
Stripe sends customer.subscription.updated
    ↓
Webhook detects price change
    ↓
handleSubscriptionDowngrade() called
    ↓
Scheduled for end of billing period
    ↓
At period end:
  - customer.subscription.updated fires again
  - Tier changes to lower plan
  - Usage limit reduces
```

### Payment Failure

```
Payment fails
    ↓
Stripe sends invoice.payment_failed
    ↓
handlePaymentFailure() called
    ↓
Database updated:
  - subscriptions.status = 'past_due'
  - user_profiles.payment_issue = true
  - user_profiles.grace_period_ends = now + 7 days
    ↓
User keeps access during grace period
    ↓
If payment succeeds within 7 days:
  - invoice.paid fires
  - Flags cleared
  - Usage reset
    ↓
If payment fails after 7 days:
  - Stripe cancels subscription
  - customer.subscription.deleted fires
  - User downgraded to free
```

### Successful Renewal

```
Payment succeeds
    ↓
Stripe sends invoice.paid
    ↓
handleSuccessfulPayment() called
    ↓
Database updated:
  - user_profiles.transformations_this_month = 0
  - user_profiles.payment_issue = false
  - user_profiles.usage_reset_date = today
  - subscriptions.status = 'active'
    ↓
User has full monthly quota restored
```

## Usage Limits

### Free Tier
- **Limit**: 5 total transformations (lifetime)
- **Counter**: `transformations_total`
- **Hard cap**: Cannot transform after 5 total
- **Overage**: Not allowed

### Paid Tiers
- **Limit**: Monthly (Pro: 300, Pro+: 1000, Clinic: 2000)
- **Counter**: `transformations_this_month`
- **Resets**: On `invoice.paid` event
- **Overage**: Allowed with per-transform billing

## Environment Variables

Required in `.env.local`:

```env
# Stripe Keys
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Price IDs
NEXT_PUBLIC_STRIPE_PRO_PRICE_ID=price_...
NEXT_PUBLIC_STRIPE_PRO_PLUS_PRICE_ID=price_...
NEXT_PUBLIC_STRIPE_CLINIC_PRICE_ID=price_...

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

## Testing Checklist

- [ ] New subscription creates database records
- [ ] User tier updates correctly
- [ ] Usage limit matches tier
- [ ] Upgrade gives immediate access
- [ ] Downgrade scheduled for period end
- [ ] Payment failure sets grace period
- [ ] Successful payment resets usage
- [ ] Cancellation downgrades to free
- [ ] Free tier has 5 transform hard cap
- [ ] Webhook signature verified
- [ ] Error handling prevents retries

## Integration Points

### Frontend

```typescript
// Check if user can transform
const canTransform = async (userId: string) => {
  const { data } = await supabase
    .from('user_profiles')
    .select('subscription_tier, transformations_this_month, transformations_total')
    .eq('id', userId)
    .single()

  if (data.subscription_tier === 'free') {
    return data.transformations_total < 5
  }

  // Paid tiers can always transform (overage allowed)
  return true
}
```

### Backend

```typescript
// Use transformation (called before processing)
const result = await supabase.rpc('use_transformation', {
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

## Monitoring

### Key Metrics

1. **Webhook Success Rate**
   - Track successful vs failed webhook deliveries
   - Alert on high failure rate

2. **Payment Failure Rate**
   - Monitor past_due subscriptions
   - Track recovery rate within grace period

3. **Subscription Changes**
   - New subscriptions per day
   - Upgrades vs downgrades
   - Cancellation rate

4. **Usage Patterns**
   - Avg transforms per tier
   - Overage frequency
   - Free tier conversion rate

### Queries

```sql
-- Users with payment issues
SELECT id, email, payment_issue, grace_period_ends
FROM user_profiles
WHERE payment_issue = true;

-- Active subscriptions by tier
SELECT subscription_tier, COUNT(*)
FROM user_profiles
WHERE subscription_tier != 'free'
GROUP BY subscription_tier;

-- Usage this month by tier
SELECT subscription_tier, AVG(transformations_this_month)
FROM user_profiles
GROUP BY subscription_tier;
```

## Security Best Practices

1. **Webhook Signature Verification**
   - Always verify before processing
   - Use raw body for signature check

2. **Service Role Key**
   - Store securely (environment variable)
   - Never expose to frontend
   - Bypasses RLS for admin operations

3. **Grace Period**
   - Prevents immediate service disruption
   - Gives users time to update payment
   - Better user experience

4. **Metadata Tracking**
   - Store user ID in Stripe subscription metadata
   - Enables proper user mapping
   - Fallback to customer lookup

## Next Steps

### Email Integration

Replace placeholder email function:

```typescript
// Install email service
npm install @sendgrid/mail
# or
npm install resend

// Implement sendWelcomeEmail()
import sgMail from '@sendgrid/mail'

export async function sendWelcomeEmail(userId: string, tier: string) {
  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('email, name')
    .eq('id', userId)
    .single()

  if (!profile?.email) return

  const msg = {
    to: profile.email,
    from: 'no-reply@magic-mirror-ai.com',
    templateId: 'd-xxx', // SendGrid template ID
    dynamic_template_data: {
      name: profile.name,
      tier: tier.toUpperCase(),
    },
  }

  await sgMail.send(msg)
}
```

### Admin Dashboard

Create admin panel to view:
- Active subscriptions
- Payment issues
- Usage by tier
- Recent webhook events

### Analytics

Track:
- Subscription funnel
- Churn rate
- Lifetime value
- Feature usage by tier

---

**Implementation Complete!** ✅

All webhook handlers are fully functional and ready for testing.
