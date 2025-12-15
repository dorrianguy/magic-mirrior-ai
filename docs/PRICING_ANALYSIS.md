# Magic Mirror AI - Pricing & Profitability Analysis

## Final Pricing Structure (Approved)

| Plan | Price | Transforms | Overage | Key Features |
|------|-------|------------|---------|--------------|
| **Free** | $0 | 5 total (hard cap) | N/A | Low-res, watermarked, basic types |
| **Pro** | $19/mo | 300/month | $0.05/ea | HD, all types, AI agents |
| **Pro+** | $39/mo | 1,000/month | $0.04/ea | Priority, clinic export, advanced AI |
| **Clinic** | $149/mo | 2,000/mo × 5 users | $0.03/ea | HIPAA, white-label, API, team |

---

## API Cost Breakdown (Per Operation)

### 1. Image Transformation (Core Feature)

**Primary: Google Imagen 3 API**
- Cost: **$0.03 per image** (Gemini API)
- Alternative: $0.04/image on Vertex AI

**Image Processing with Gemini 2.5 Flash** (for body analysis)
- Input: $0.15/1M tokens (~$0.0001 per image analysis)
- Output: $0.60/1M tokens (~$0.0003 per response)
- **Total per analysis: ~$0.0004**

**Combined Transformation Cost:**
```
Image generation:     $0.030
Image analysis:       $0.001
─────────────────────────────
Total per transform:  $0.031 (~$0.03)
```

### 2. AI Agent Conversations

**Using Claude Sonnet 4** (recommended for agents)
- Input: $3/1M tokens
- Output: $15/1M tokens

**Per Agent Message (avg 500 input + 300 output tokens):**
```
Input:  500 tokens  × ($3/1M)  = $0.0015
Output: 300 tokens  × ($15/1M) = $0.0045
─────────────────────────────────────────
Total per message:              $0.006
```

**Alternative: Claude Haiku 3** (cheaper, still good)
- Input: $0.25/1M tokens
- Output: $1.25/1M tokens
- **Total per message: ~$0.0005** (12x cheaper)

### 3. Infrastructure Costs (Monthly)

| Service | Plan | Cost |
|---------|------|------|
| **Railway** (Python backend) | Hobby | $5-15/mo |
| **Vercel** (Next.js frontend) | Pro | $20/mo |
| **Supabase** (Database + Auth) | Pro | $25/mo |
| **Stripe** | 2.9% + $0.30/txn | Variable |

**Fixed Infrastructure: ~$50-60/month**

---

## Usage Scenarios & Profitability

### FREE TIER (Loss Leader)
```
Revenue:               $0
Allowed:               3 transforms/day (90/month max)
Worst-case cost:       90 × $0.03 = $2.70/month per active user

Purpose: Acquisition funnel, acceptable loss
```

### PRO PLAN ($19/month)

**Light User (50 transforms/month, 20 agent messages)**
```
Revenue:               $19.00
Transforms:            50 × $0.03  = $1.50
Agent messages:        20 × $0.006 = $0.12
─────────────────────────────────────────────
API Costs:             $1.62
Gross Margin:          $17.38 (91.5%)
```

**Heavy User (200 transforms/month, 100 agent messages)**
```
Revenue:               $19.00
Transforms:            200 × $0.03  = $6.00
Agent messages:        100 × $0.006 = $0.60
─────────────────────────────────────────────
API Costs:             $6.60
Gross Margin:          $12.40 (65.3%)
```

**Power User (500 transforms/month, 300 agent messages)**
```
Revenue:               $19.00
Transforms:            500 × $0.03  = $15.00
Agent messages:        300 × $0.006 = $1.80
─────────────────────────────────────────────
API Costs:             $16.80
Gross Margin:          $2.20 (11.6%) ⚠️ THIN
```

**Abuse Case (1000+ transforms/month)**
```
Revenue:               $19.00
Transforms:            1000 × $0.03 = $30.00
─────────────────────────────────────────────
API Costs:             $30.00+
Gross Margin:          -$11.00 ❌ LOSING MONEY
```

### CLINIC PLAN ($99/month, 5 users)

**Typical Usage (100 transforms/user, 50 messages/user)**
```
Revenue:               $99.00
Transforms:            500 × $0.03  = $15.00
Agent messages:        250 × $0.006 = $1.50
PDF exports:           ~20 × $0.10  = $2.00
─────────────────────────────────────────────
API Costs:             $18.50
Gross Margin:          $80.50 (81.3%) ✅ HEALTHY
```

---

## 🚨 PROBLEM IDENTIFIED

**"Unlimited transforms" at $19/mo is risky.**

At $0.03/image, breakeven is **633 transforms/month**.
Heavy users can easily exceed this, creating losses.

---

## 💡 RECOMMENDED PRICING CHANGES

### Option A: Add Transform Limits (Safest)

| Plan | Price | Transforms | Agent Messages |
|------|-------|------------|----------------|
| **Free** | $0 | 3/day (90/mo) | None |
| **Starter** | $9/mo | 100/month | 50/month |
| **Pro** | $29/mo | 500/month | 200/month |
| **Unlimited** | $49/mo | Unlimited (soft cap 2000) | Unlimited |
| **Clinic** | $149/mo | Unlimited × 5 users | Unlimited |

**Profitability at new prices:**
```
Starter ($9):   100 × $0.03 = $3.00 cost → $6.00 margin (67%)
Pro ($29):      500 × $0.03 = $15.00 cost → $14.00 margin (48%)
Unlimited ($49): Budget for 1500 transforms → $45 cost, $4 margin minimum
Clinic ($149):  Very healthy margins
```

### Option B: Keep Unlimited, Raise Price

| Plan | Price | Notes |
|------|-------|-------|
| **Free** | $0 | 3/day |
| **Pro** | $39/mo | Unlimited (was $19) |
| **Clinic** | $149/mo | 5 users (was $99) |

Breakeven moves to **1,300 transforms** at $39.

### Option C: Hybrid Model (Recommended)

| Plan | Price | Included | Overage |
|------|-------|----------|---------|
| **Free** | $0 | 3/day | N/A |
| **Pro** | $19/mo | 300 transforms | $0.05/extra |
| **Pro+** | $39/mo | 1000 transforms | $0.04/extra |
| **Clinic** | $99/mo | 2000 transforms | $0.03/extra |

**This model:**
- Keeps attractive $19 entry price
- Protects against abuse with overage
- Heavy users self-select into higher tiers
- Overage pricing ($0.05) is profitable

---

## Cost Optimization Strategies

### 1. Use Haiku for Agents (Save 90%)
Switch from Claude Sonnet to Haiku for most agent interactions:
```
Current (Sonnet):  $0.006/message
Optimized (Haiku): $0.0005/message
Savings: ~$0.55/user/month (100 messages)
```

### 2. Implement Caching
Cache transformation parameters and reuse when possible:
- Same user, same photo, different intensity → regenerate
- Same parameters → serve cached result
- **Potential savings: 20-30% on repeat users**

### 3. Batch Processing (50% discount)
Use Anthropic Batch API for non-urgent agent tasks:
- Background analysis
- Daily summaries
- **Cuts agent costs in half**

### 4. On-Device Processing
Move analysis to client-side TensorFlow.js (already in stack):
- Body segmentation: FREE (on-device)
- Pose estimation: FREE (on-device)
- Only send to API for final generation
- **Saves $0.001/transform on analysis**

### 5. Rate Limiting
Implement soft caps to prevent abuse:
```javascript
const DAILY_LIMITS = {
  free: 3,
  pro: 50,      // 1500/month
  clinic: 100,  // 3000/month per user
}
```

---

## Monthly Profitability Projections

**Assuming 1000 users (70% free, 25% Pro, 5% Clinic)**

### Current Pricing ($19 Pro, $99 Clinic)
```
Revenue:
  Free:   700 × $0    = $0
  Pro:    250 × $19   = $4,750
  Clinic: 50  × $99   = $4,950
  ─────────────────────────────
  Total:              $9,700

Costs:
  Infrastructure:     $60
  Free users:         700 × $1.50 = $1,050 (30 transforms avg)
  Pro users:          250 × $6    = $1,500 (200 transforms avg)
  Clinic users:       50 × $15    = $750
  Stripe fees (2.9%): $280
  ─────────────────────────────
  Total:              $3,640

Net Profit: $6,060/month (62% margin) ✅
```

### With Recommended Option C ($19 + overage)
```
Revenue:
  Base subscriptions: $9,700
  Overage (est):      $500
  ─────────────────────────────
  Total:              $10,200

Costs: ~$3,500 (capped usage)

Net Profit: $6,700/month (66% margin) ✅
```

---

## Final Recommendations

1. **Keep $19 Pro** but add 300 transform limit + $0.05 overage
2. **Raise Clinic to $149** (it's underpriced for B2B)
3. **Switch agents to Haiku** for 10x cost reduction
4. **Implement rate limiting** to prevent abuse
5. **Add $39 "Pro+" tier** for power users who want 1000/month

### Final Approved Pricing

| Plan | Price | Transforms | AI Agent | Overage |
|------|-------|------------|----------|---------|
| Free | $0 | 5 total (hard paywall) | ❌ | N/A |
| Pro | $19 | 300/month | ✅ (Haiku) | $0.05/transform |
| Pro+ | $39 | 1000/month | ✅ (Sonnet) | $0.04/transform |
| Clinic | $149 | 2000/month × 5 users | ✅ Priority | $0.03/transform |

**This structure ensures profitability at all usage levels.**

### Stripe Products to Create

1. **Pro** - $19/month recurring
   - Product name: "Magic Mirror Pro"
   - Price ID: Save as `NEXT_PUBLIC_STRIPE_PRO_PRICE_ID`

2. **Pro+** - $39/month recurring
   - Product name: "Magic Mirror Pro+"
   - Price ID: Save as `NEXT_PUBLIC_STRIPE_PRO_PLUS_PRICE_ID`

3. **Clinic** - $149/month recurring
   - Product name: "Magic Mirror Clinic"
   - Price ID: Save as `NEXT_PUBLIC_STRIPE_CLINIC_PRICE_ID`

4. **Overage** - Usage-based (metered)
   - Create metered prices for overage billing if needed

---

## Sources

- [Google Gemini API Pricing](https://ai.google.dev/gemini-api/docs/pricing)
- [Google Imagen 3 API - $0.03/image](https://developers.googleblog.com/en/imagen-3-arrives-in-the-gemini-api/)
- [Anthropic Claude API Pricing](https://docs.claude.com/en/docs/about-claude/pricing)
- [Supabase Pricing](https://supabase.com/pricing)
- [Railway Pricing](https://railway.com/pricing)
