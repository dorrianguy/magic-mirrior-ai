# Magic Mirror AI - Security Requirements Document

**Version:** 1.0
**Date:** 2025-12-14
**Classification:** CONFIDENTIAL
**Compliance Framework:** HIPAA, GDPR, SOC 2 Type II

---

## Executive Summary

Magic Mirror AI is a body transformation visualization platform that processes **highly sensitive Protected Health Information (PHI)** including body images, measurements, and medical consultation data. This document outlines comprehensive security requirements to protect user data, ensure HIPAA compliance for healthcare partnerships, and maintain trust in our platform.

**Risk Level:** **CRITICAL** - Handles PHI, payment data, and potentially life-impacting medical decisions.

---

## Table of Contents

1. [Threat Model Overview](#1-threat-model-overview)
2. [Image Upload & Storage Security](#2-image-upload--storage-security)
3. [Authentication & Authorization](#3-authentication--authorization)
4. [Payment Security (Stripe)](#4-payment-security-stripe)
5. [Data Privacy & HIPAA Compliance](#5-data-privacy--hipaa-compliance)
6. [API Security](#6-api-security)
7. [Session Management](#7-session-management)
8. [Input Validation & Sanitization](#8-input-validation--sanitization)
9. [Encryption Requirements](#9-encryption-requirements)
10. [Audit Logging & Monitoring](#10-audit-logging--monitoring)
11. [Incident Response](#11-incident-response)
12. [Security Testing Requirements](#12-security-testing-requirements)

---

## 1. Threat Model Overview

### 1.1 Primary Threat Actors

| Threat Actor | Motivation | Capability | Likelihood | Impact |
|--------------|------------|------------|------------|--------|
| **Malicious Insiders** | Financial gain, revenge | High | Low | Critical |
| **External Attackers** | Data theft, ransom | Medium-High | Medium | Critical |
| **Curious Users** | Unauthorized access to others' data | Low | Medium | High |
| **Nation-State Actors** | Espionage, PHI collection | Very High | Very Low | Critical |
| **Automated Bots** | Credential stuffing, scraping | Medium | High | Medium |
| **Clinic Staff** | Unauthorized PHI access | Medium | Low | High |

### 1.2 Critical Assets

1. **User Body Images** - Highest sensitivity (PHI, intimate photos)
2. **Medical Measurements** - PHI requiring HIPAA protection
3. **User Credentials** - Access to all user data
4. **Stripe Payment Data** - PCI-DSS compliance required
5. **Transformation History** - Reveals medical intentions
6. **Clinic Export Links** - Shared PHI with providers
7. **AI Model Parameters** - Proprietary IP
8. **Supabase Service Role Key** - God-mode database access

### 1.3 Attack Surface Analysis

```
┌─────────────────────────────────────────────────────────┐
│                   CLIENT (Browser)                       │
│  - Image Upload Form                                     │
│  - LocalStorage (pending transformations)                │
│  - Cookies (session tokens)                              │
└───────────────┬─────────────────────────────────────────┘
                │ HTTPS (TLS 1.3)
                ▼
┌─────────────────────────────────────────────────────────┐
│              NEXT.JS APP (Vercel/Railway)                │
│  - API Routes (/api/checkout, /api/webhook)              │
│  - Middleware (auth checks)                              │
│  - Server Components (SSR)                               │
└───────────┬─────────────────┬───────────────────────────┘
            │                 │
            ▼                 ▼
    ┌───────────────┐  ┌──────────────────┐
    │   SUPABASE    │  │     STRIPE       │
    │  - Auth       │  │  - Checkout      │
    │  - Database   │  │  - Webhooks      │
    │  - Storage    │  │  - Customer API  │
    └───────────────┘  └──────────────────┘
            │
            ▼
    ┌───────────────┐
    │  AI SERVICES  │
    │  - Gemini API │
    │  - Anthropic  │
    │  - TensorFlow │
    └───────────────┘
```

**Key Attack Vectors:**
- Image upload endpoint (malware, exploits)
- Shared card tokens (enumeration attacks)
- Webhook signature bypass
- Session hijacking
- SQL injection via Supabase
- Cross-user data access
- Insecure direct object references (IDOR)

---

## 2. Image Upload & Storage Security

### 2.1 Threat Analysis

**Threats:**
- **Malware Upload:** Malicious files disguised as images (e.g., polyglot files)
- **Data Exfiltration:** Unauthorized access to stored body images
- **Image Metadata Leakage:** EXIF data revealing location, device info
- **Cross-User Access:** User A accessing User B's images
- **Storage Bucket Misconfiguration:** Public bucket exposing all images
- **Man-in-the-Middle:** Image interception during upload

### 2.2 Security Requirements

#### SR-IMG-001: File Type Validation
**Requirement:** MUST validate file type using magic number/MIME type detection, not just file extension.

**Implementation:**
```typescript
// REQUIRED: Server-side validation
async function validateImageUpload(file: File): Promise<boolean> {
  // 1. Check MIME type from header (not user-controlled extension)
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    return false;
  }

  // 2. Verify magic number (first bytes of file)
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer).slice(0, 4);

  // JPEG: FF D8 FF
  // PNG: 89 50 4E 47
  // WEBP: 52 49 46 46 (RIFF)
  const isValidMagicNumber = verifyMagicNumber(bytes, file.type);

  // 3. Max file size: 25MB
  if (file.size > 25 * 1024 * 1024) {
    return false;
  }

  return isValidMagicNumber;
}
```

**Status:** ⚠️ **NOT IMPLEMENTED** - Critical gap

---

#### SR-IMG-002: Image Sanitization
**Requirement:** MUST strip EXIF metadata and re-encode images to prevent steganography attacks.

**Implementation:**
```typescript
import sharp from 'sharp';

async function sanitizeImage(inputBuffer: Buffer): Promise<Buffer> {
  // Remove ALL metadata and re-encode
  return sharp(inputBuffer)
    .rotate() // Auto-rotate based on EXIF, then strip EXIF
    .resize(4096, 4096, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 90, progressive: true })
    .withMetadata(false) // Strip EXIF, ICC profiles, etc.
    .toBuffer();
}
```

**Status:** ⚠️ **NOT IMPLEMENTED** - Critical gap

---

#### SR-IMG-003: Secure Storage Configuration
**Requirement:** Supabase Storage buckets MUST be private with Row-Level Security (RLS) policies.

**Policy:**
```sql
-- Supabase Storage RLS Policy for 'mirror_images' bucket
CREATE POLICY "Users can only access own images"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'mirror_images' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can only upload to own folder"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'mirror_images' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- NEVER allow public access
ALTER TABLE storage.buckets
SET public = FALSE
WHERE id = 'mirror_images';
```

**Status:** ⚠️ **NOT VERIFIED** - Requires Supabase dashboard audit

---

#### SR-IMG-004: Encrypted Storage
**Requirement:** Images MUST be encrypted at rest using AES-256-GCM.

**Implementation:** Supabase provides encryption at rest by default (AWS S3-managed keys). For additional security:

```typescript
// Optional: Client-side encryption before upload (for maximum privacy)
async function encryptImageBeforeUpload(
  imageBuffer: Buffer,
  userEncryptionKey: CryptoKey
): Promise<{ ciphertext: Buffer; iv: Buffer }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const encryptedData = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    userEncryptionKey,
    imageBuffer
  );

  return {
    ciphertext: Buffer.from(encryptedData),
    iv: Buffer.from(iv)
  };
}
```

**Status:** ✅ **PARTIAL** - Supabase default encryption enabled; client-side optional

---

#### SR-IMG-005: Secure Upload Endpoint
**Requirement:** Upload endpoint MUST be authenticated, rate-limited, and use signed URLs.

**Implementation:**
```typescript
// app/api/upload/route.ts
import { rateLimit } from '@/lib/rateLimit';

export async function POST(request: Request) {
  // 1. Authenticate user
  const user = await getUser();
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 2. Rate limiting: 10 uploads per hour
  const rateLimitResult = await rateLimit(user.id, 'image-upload', 10, 3600);
  if (!rateLimitResult.allowed) {
    return Response.json(
      { error: 'Rate limit exceeded', retryAfter: rateLimitResult.retryAfter },
      { status: 429 }
    );
  }

  // 3. Validate image (SR-IMG-001, SR-IMG-002)
  const formData = await request.formData();
  const file = formData.get('image') as File;

  if (!await validateImageUpload(file)) {
    return Response.json({ error: 'Invalid image' }, { status: 400 });
  }

  // 4. Sanitize and upload to Supabase Storage
  const sanitizedBuffer = await sanitizeImage(await file.arrayBuffer());
  const fileName = `${user.id}/${crypto.randomUUID()}.jpg`;

  const { data, error } = await supabase.storage
    .from('mirror_images')
    .upload(fileName, sanitizedBuffer, {
      contentType: 'image/jpeg',
      cacheControl: '3600',
      upsert: false
    });

  if (error) {
    await logAuditEvent(supabase, {
      event_type: 'phi_create',
      user_id: user.id,
      resource_type: 'mirror_image',
      resource_id: fileName,
      success: false,
      error_message: error.message
    });
    return Response.json({ error: 'Upload failed' }, { status: 500 });
  }

  // 5. Log PHI creation (HIPAA compliance)
  await logPHICreate(supabase, user.id, 'mirror_image', fileName);

  return Response.json({ url: data.path });
}
```

**Status:** ⚠️ **NOT IMPLEMENTED** - Endpoint missing validation

---

#### SR-IMG-006: Secure URL Generation
**Requirement:** Image URLs MUST use signed URLs with expiration, not public URLs.

**Implementation:**
```typescript
async function getSecureImageUrl(
  supabase: SupabaseClient,
  userId: string,
  imagePath: string,
  expiresIn: number = 3600 // 1 hour
): Promise<string> {
  // Verify user owns this image
  const pathUserId = imagePath.split('/')[0];
  if (pathUserId !== userId) {
    throw new Error('Unauthorized access to image');
  }

  // Generate signed URL (expires after expiresIn seconds)
  const { data, error } = await supabase.storage
    .from('mirror_images')
    .createSignedUrl(imagePath, expiresIn);

  if (error) {
    throw error;
  }

  // Log PHI access
  await logPHIAccess(supabase, userId, 'mirror_image', imagePath);

  return data.signedUrl;
}
```

**Status:** ⚠️ **NOT IMPLEMENTED** - Currently using direct URLs

---

### 2.3 Image Security Checklist

- [ ] **SR-IMG-001:** Implement magic number validation
- [ ] **SR-IMG-002:** Add EXIF stripping and re-encoding
- [ ] **SR-IMG-003:** Audit Supabase Storage RLS policies
- [ ] **SR-IMG-004:** Verify encryption at rest
- [ ] **SR-IMG-005:** Secure upload endpoint with validation
- [ ] **SR-IMG-006:** Replace direct URLs with signed URLs
- [ ] **SR-IMG-007:** Add virus scanning (ClamAV or cloud service)
- [ ] **SR-IMG-008:** Implement Content Security Policy headers

---

## 3. Authentication & Authorization

### 3.1 Threat Analysis

**Threats:**
- **Credential Stuffing:** Automated login attempts with leaked credentials
- **Session Hijacking:** Stolen session cookies
- **OAuth Token Theft:** Intercepted Google/GitHub tokens
- **Brute Force Attacks:** Password guessing
- **Session Fixation:** Attacker sets known session ID
- **Insufficient Password Strength:** Weak passwords allowing easy compromise

### 3.2 Current Implementation Analysis

**✅ Strengths:**
- Supabase Auth handles session management
- HTTPS-only cookies
- OAuth support (Google, GitHub)

**⚠️ Gaps:**
- No rate limiting on login endpoint
- No MFA (multi-factor authentication)
- Password strength not enforced
- No CAPTCHA on signup/login

### 3.3 Security Requirements

#### SR-AUTH-001: Strong Password Policy
**Requirement:** MUST enforce password requirements:
- Minimum 12 characters
- At least 1 uppercase, 1 lowercase, 1 number, 1 special character
- Not in common password list (e.g., "Password123!")
- Not similar to email address

**Implementation:**
```typescript
// lib/auth-validation.ts
import zxcvbn from 'zxcvbn';

export function validatePasswordStrength(
  password: string,
  email: string
): { valid: boolean; feedback: string[] } {
  const feedback: string[] = [];

  // Length check
  if (password.length < 12) {
    feedback.push('Password must be at least 12 characters');
  }

  // Complexity check
  if (!/[A-Z]/.test(password)) {
    feedback.push('Password must contain uppercase letter');
  }
  if (!/[a-z]/.test(password)) {
    feedback.push('Password must contain lowercase letter');
  }
  if (!/[0-9]/.test(password)) {
    feedback.push('Password must contain number');
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    feedback.push('Password must contain special character');
  }

  // Similarity to email
  const emailLocal = email.split('@')[0].toLowerCase();
  if (password.toLowerCase().includes(emailLocal)) {
    feedback.push('Password cannot contain email address');
  }

  // Strength scoring (zxcvbn)
  const result = zxcvbn(password, [email]);
  if (result.score < 3) {
    feedback.push(`Weak password: ${result.feedback.warning}`);
  }

  return {
    valid: feedback.length === 0,
    feedback
  };
}
```

**Status:** ⚠️ **NOT IMPLEMENTED**

---

#### SR-AUTH-002: Rate Limiting on Authentication
**Requirement:** MUST implement exponential backoff on failed login attempts.

**Policy:**
- 5 failed attempts in 15 minutes → 5-minute lockout
- 10 failed attempts in 1 hour → 30-minute lockout
- 20 failed attempts in 24 hours → 24-hour lockout

**Implementation:**
```typescript
// lib/rateLimit.ts
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_URL!,
  token: process.env.UPSTASH_REDIS_TOKEN!
});

export async function checkLoginRateLimit(
  identifier: string // IP address or email
): Promise<{ allowed: boolean; retryAfter?: number }> {
  const key = `auth:login:${identifier}`;

  const attempts = await redis.incr(key);

  if (attempts === 1) {
    await redis.expire(key, 900); // 15 minutes
  }

  if (attempts > 5) {
    const ttl = await redis.ttl(key);
    return { allowed: false, retryAfter: ttl };
  }

  return { allowed: true };
}

export async function resetLoginRateLimit(identifier: string): Promise<void> {
  await redis.del(`auth:login:${identifier}`);
}
```

**Status:** ⚠️ **NOT IMPLEMENTED** - Critical gap

---

#### SR-AUTH-003: Multi-Factor Authentication (MFA)
**Requirement:** MUST offer MFA for all users; REQUIRED for clinic-tier accounts.

**Implementation:** Supabase supports TOTP-based MFA:

```typescript
// Enable MFA for user
export async function enableMFA(supabase: SupabaseClient) {
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: 'Magic Mirror AI'
  });

  if (error) throw error;

  // Return QR code for user to scan
  return {
    qrCode: data.totp.qr_code,
    secret: data.totp.secret
  };
}

// Verify MFA code
export async function verifyMFA(
  supabase: SupabaseClient,
  factorId: string,
  code: string
) {
  const { data, error } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code
  });

  if (error) throw error;
  return data;
}
```

**Status:** ⚠️ **NOT IMPLEMENTED** - High priority

---

#### SR-AUTH-004: Session Security
**Requirement:** Sessions MUST be:
- HTTPOnly cookies (prevent XSS theft)
- Secure flag (HTTPS-only)
- SameSite=Strict (prevent CSRF)
- Max age: 7 days
- Rotated on privilege escalation

**Current Status:** ✅ **IMPLEMENTED** - Supabase handles this correctly

**Verification:**
```typescript
// middleware.ts - Already correctly configured
const supabase = createServerClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    cookies: {
      // Supabase automatically sets:
      // - HttpOnly: true
      // - Secure: true (in production)
      // - SameSite: 'lax' (should be 'strict' for PHI)
    }
  }
);
```

**Action Required:** Change SameSite to 'strict' for PHI protection.

---

#### SR-AUTH-005: OAuth Security
**Requirement:** OAuth redirects MUST validate redirect_uri to prevent open redirect attacks.

**Implementation:**
```typescript
// lib/auth.ts - Line 35-45
export async function signInWithOAuth(provider: 'google' | 'github') {
  const allowedRedirects = [
    'https://magic-mirror-ai.vercel.app/auth/callback',
    'http://localhost:3000/auth/callback' // Dev only
  ];

  const redirectTo = `${window.location.origin}/auth/callback`;

  // Validate redirect URL
  if (!allowedRedirects.includes(redirectTo)) {
    throw new Error('Invalid redirect URL');
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo }
  });

  if (error) throw error;
  return data;
}
```

**Status:** ⚠️ **PARTIAL** - Needs hardcoded allowlist

---

### 3.4 Authorization Security

#### SR-AUTH-006: Row-Level Security (RLS)
**Requirement:** ALL database tables with user data MUST have RLS policies.

**Supabase RLS Policies (REQUIRED):**
```sql
-- User Profiles: Users can only access their own profile
CREATE POLICY "Users can view own profile"
ON user_profiles FOR SELECT
USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
ON user_profiles FOR UPDATE
USING (auth.uid() = id);

-- Mirror Cards: Users can only access their own cards
CREATE POLICY "Users can view own mirror cards"
ON mirror_cards FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own mirror cards"
ON mirror_cards FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own mirror cards"
ON mirror_cards FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own mirror cards"
ON mirror_cards FOR DELETE
USING (auth.uid() = user_id);

-- Shared cards: Allow access via share_token
CREATE POLICY "Public can view shared cards with valid token"
ON mirror_cards FOR SELECT
USING (
  shared = true AND
  share_expires_at > NOW() AND
  share_token IS NOT NULL
);

-- Transformations: Users can only access their own
CREATE POLICY "Users can view own transformations"
ON transformations FOR SELECT
USING (auth.uid() = user_id);

-- Subscriptions: Users can only view their own
CREATE POLICY "Users can view own subscription"
ON subscriptions FOR SELECT
USING (auth.uid() = user_id);

-- Clinic Exports: Users can only create/view their own exports
CREATE POLICY "Users can manage own clinic exports"
ON clinic_exports FOR ALL
USING (auth.uid() = user_id);

-- HIPAA Audit Logs: NO direct user access (service role only)
ALTER TABLE hipaa_audit_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON hipaa_audit_logs FROM authenticated;
REVOKE ALL ON hipaa_audit_logs FROM anon;
```

**Status:** ⚠️ **NOT VERIFIED** - Requires database audit

---

#### SR-AUTH-007: API Route Protection
**Requirement:** All API routes handling sensitive data MUST verify user authentication.

**Pattern:**
```typescript
// app/api/protected-route/route.ts
export async function POST(request: Request) {
  // 1. Get user from session
  const user = await getUser();

  // 2. Reject if not authenticated
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 3. Extract resource ID from request
  const { resourceId } = await request.json();

  // 4. Verify user owns resource (authorization check)
  const { data: resource } = await supabase
    .from('mirror_cards')
    .select('user_id')
    .eq('id', resourceId)
    .single();

  if (!resource || resource.user_id !== user.id) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  // 5. Proceed with operation
  // ...
}
```

**Status:** ⚠️ **PARTIAL** - Some routes missing checks

---

### 3.5 Authentication Checklist

- [ ] **SR-AUTH-001:** Implement password strength validation
- [ ] **SR-AUTH-002:** Add rate limiting to login endpoint
- [ ] **SR-AUTH-003:** Enable MFA (TOTP) for clinic users
- [ ] **SR-AUTH-004:** Change session SameSite to 'strict'
- [ ] **SR-AUTH-005:** Validate OAuth redirect URLs
- [ ] **SR-AUTH-006:** Audit and implement all RLS policies
- [ ] **SR-AUTH-007:** Add ownership checks to all API routes
- [ ] **SR-AUTH-008:** Add CAPTCHA to signup/login forms

---

## 4. Payment Security (Stripe)

### 4.1 Threat Analysis

**Threats:**
- **Webhook Spoofing:** Attacker sends fake payment confirmation
- **Replay Attacks:** Replaying captured webhook events
- **Price Manipulation:** Changing price on client-side
- **Subscription Fraud:** Creating fake subscriptions
- **Customer ID Tampering:** Accessing other users' payment info

### 4.2 Current Implementation Analysis

**File:** `app/api/checkout/route.ts` and `app/api/webhook/route.ts`

**✅ Strengths:**
- Webhook signature verification (`stripe.webhooks.constructEvent`)
- Customer ID stored in database
- Using Stripe Checkout (secure hosted page)
- Price IDs from environment variables (server-side)

**⚠️ Gaps:**
- No idempotency keys on webhook processing
- No event deduplication
- Webhook endpoint not rate-limited
- No IP allowlisting for Stripe webhooks

### 4.3 Security Requirements

#### SR-PAY-001: Webhook Signature Verification
**Requirement:** MUST verify Stripe webhook signatures to prevent spoofing.

**Current Implementation:** ✅ **CORRECT**
```typescript
// app/api/webhook/route.ts - Lines 22-30
try {
  event = stripe.webhooks.constructEvent(
    body,
    signature,
    process.env.STRIPE_WEBHOOK_SECRET!
  );
} catch (err: any) {
  console.error('Webhook signature verification failed:', err.message);
  return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
}
```

**Status:** ✅ **IMPLEMENTED**

---

#### SR-PAY-002: Idempotency and Event Deduplication
**Requirement:** MUST prevent duplicate webhook processing using event IDs.

**Implementation:**
```typescript
// app/api/webhook/route.ts
export async function POST(request: Request) {
  const body = await request.text();
  const signature = request.headers.get('stripe-signature')!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err: any) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  // Check if event already processed (idempotency)
  const { data: existingEvent } = await supabaseAdmin
    .from('stripe_webhook_events')
    .select('id')
    .eq('stripe_event_id', event.id)
    .single();

  if (existingEvent) {
    console.log(`Duplicate event ${event.id}, skipping`);
    return NextResponse.json({ received: true, duplicate: true });
  }

  // Record event as processed
  await supabaseAdmin.from('stripe_webhook_events').insert({
    stripe_event_id: event.id,
    event_type: event.type,
    processed_at: new Date().toISOString()
  });

  // Process event
  switch (event.type) {
    // ... handle events
  }

  return NextResponse.json({ received: true });
}
```

**Status:** ⚠️ **NOT IMPLEMENTED** - Medium priority

---

#### SR-PAY-003: Price Validation
**Requirement:** MUST validate prices server-side, never trust client.

**Current Implementation:** ✅ **CORRECT**
```typescript
// app/api/checkout/route.ts - Lines 69-87
const session = await stripe.checkout.sessions.create({
  customer: customerId,
  mode: 'subscription',
  payment_method_types: ['card'],
  line_items: [
    {
      price: priceId, // From client, but validated against Stripe
      quantity: 1,
    },
  ],
  // ...
});
```

**Additional Hardening:**
```typescript
// Validate priceId is one of our approved prices
const ALLOWED_PRICE_IDS = [
  process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID!,
  process.env.NEXT_PUBLIC_STRIPE_CLINIC_PRICE_ID!
];

if (!ALLOWED_PRICE_IDS.includes(priceId)) {
  return NextResponse.json({ error: 'Invalid price ID' }, { status: 400 });
}
```

**Status:** ⚠️ **PARTIAL** - Add allowlist check

---

#### SR-PAY-004: Customer ID Validation
**Requirement:** MUST verify customer ID belongs to authenticated user.

**Current Implementation:** ✅ **CORRECT** - Customer ID is server-fetched based on authenticated user.

**Status:** ✅ **IMPLEMENTED**

---

#### SR-PAY-005: Webhook Endpoint Security
**Requirement:** Webhook endpoint MUST:
- Rate limit requests
- Log all events
- Use IP allowlisting (Stripe IPs)

**Implementation:**
```typescript
// middleware.ts - Add Stripe IP allowlist
const STRIPE_WEBHOOK_IPS = [
  '3.18.12.63',
  '3.130.192.231',
  '13.235.14.237',
  '13.235.122.149',
  // ... full list from Stripe docs
];

export async function middleware(request: NextRequest) {
  // Allow Stripe webhooks from verified IPs
  if (request.nextUrl.pathname === '/api/webhook') {
    const clientIP = request.headers.get('x-forwarded-for') || request.ip;

    if (!STRIPE_WEBHOOK_IPS.includes(clientIP)) {
      console.warn(`Webhook attempt from unauthorized IP: ${clientIP}`);
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
  }

  // ... rest of middleware
}
```

**Status:** ⚠️ **NOT IMPLEMENTED** - Medium priority

---

### 4.4 Payment Security Checklist

- [ ] **SR-PAY-001:** ✅ Webhook signature verification
- [ ] **SR-PAY-002:** Add event deduplication
- [ ] **SR-PAY-003:** Add price ID allowlist
- [ ] **SR-PAY-004:** ✅ Customer ID validation
- [ ] **SR-PAY-005:** Add webhook IP allowlisting
- [ ] **SR-PAY-006:** Log all payment events to audit log
- [ ] **SR-PAY-007:** Add PCI-DSS compliance documentation

---

## 5. Data Privacy & HIPAA Compliance

### 5.1 HIPAA Applicability

**Is Magic Mirror AI a HIPAA Covered Entity?**

**Analysis:**
- **Primary Use Case:** Consumer self-service body visualization → **NOT covered**
- **Clinic Integration Feature:** Sharing transformations with medical providers → **Business Associate Agreement (BAA) required**
- **Conclusion:** Magic Mirror AI is a **Business Associate** when users export to clinics.

**Requirement:** MUST sign BAA with Supabase and any other vendors handling PHI.

### 5.2 Protected Health Information (PHI) Identification

**PHI in Magic Mirror AI:**
1. **User body images** → Photographic images (§164.514(b)(2)(i)(B))
2. **Body measurements** → Biometric identifiers (height, weight, etc.)
3. **Transformation history** → Medical procedures/intentions
4. **Clinic export records** → Patient name + provider contact
5. **Email addresses** → Indirect identifier

**Non-PHI:**
- Aggregated/anonymized analytics
- Feature usage statistics (without user IDs)
- Stripe customer IDs (alone, without linkage)

### 5.3 HIPAA Security Requirements

#### SR-HIPAA-001: Access Controls (§164.312(a)(1))
**Requirement:** Implement role-based access control (RBAC).

**Roles:**
- **User:** Own data only
- **Clinic Admin:** Users who shared with them
- **System Admin:** All data (audit logged)

**Implementation:**
```sql
-- Supabase RLS + custom roles
CREATE TYPE user_role AS ENUM ('user', 'clinic_admin', 'system_admin');

ALTER TABLE user_profiles ADD COLUMN role user_role DEFAULT 'user';

-- Clinic admin can view shared exports
CREATE POLICY "Clinic admins can view shared exports"
ON clinic_exports FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE id = auth.uid() AND role = 'clinic_admin'
  ) AND
  provider_email = (SELECT email FROM user_profiles WHERE id = auth.uid())
);
```

**Status:** ⚠️ **NOT IMPLEMENTED**

---

#### SR-HIPAA-002: Audit Controls (§164.312(b))
**Requirement:** Log all PHI access, creation, modification, deletion.

**Current Implementation:** ✅ **IMPLEMENTED** - `src/lib/hipaa/auditLog.ts`

**Audit Events:**
- `phi_access` - Viewing PHI
- `phi_create` - Creating new PHI record
- `phi_update` - Modifying PHI
- `phi_delete` - Deleting PHI
- `phi_export` - Exporting/downloading PHI
- `phi_share` - Sharing with clinic
- `consent_given/withdrawn` - HIPAA consent changes
- `breach_attempt` - Unauthorized access attempt

**Audit Log Requirements:**
- Immutable (cannot be deleted)
- Retained for 6 years (HIPAA requirement)
- Includes: timestamp, user ID, action, resource, IP address, success/failure

**Status:** ✅ **IMPLEMENTED** - Verify retention policy in Supabase

---

#### SR-HIPAA-003: Encryption (§164.312(a)(2)(iv))
**Requirement:** PHI MUST be encrypted in transit and at rest.

**Encryption at Rest:**
- Supabase PostgreSQL: AES-256 encryption
- Supabase Storage: S3 default encryption (AES-256)
- Application secrets: Vercel environment variables (encrypted)

**Encryption in Transit:**
- HTTPS/TLS 1.3 for all connections
- WSS for WebSocket connections (if used)

**Status:** ✅ **IMPLEMENTED** - Verify TLS 1.2+ enforced

---

#### SR-HIPAA-004: Data Integrity (§164.312(c)(1))
**Requirement:** Prevent unauthorized alteration/destruction of PHI.

**Implementation:**
- Database audit logging (all updates tracked)
- Immutable audit logs
- Checksums/hashes for exported PDFs

**Status:** ⚠️ **PARTIAL** - Add checksums to exports

---

#### SR-HIPAA-005: Breach Notification (§164.408)
**Requirement:** Notify users within 60 days of PHI breach affecting >500 people.

**Implementation Required:**
```typescript
// lib/hipaa/breach-notification.ts
export async function triggerBreachNotification(
  affectedUserIds: string[],
  breachDetails: {
    discoveredAt: Date;
    description: string;
    dataCompromised: string[];
    mitigationSteps: string[];
  }
) {
  // 1. Log breach
  await logBreachEvent(breachDetails);

  // 2. Notify affected users (email)
  await sendBreachNotificationEmails(affectedUserIds, breachDetails);

  // 3. If >500 users, notify HHS and media
  if (affectedUserIds.length >= 500) {
    await notifyHHS(breachDetails);
    await notifyMedia(breachDetails);
  }

  // 4. Post notice on website
  await postBreachNotice(breachDetails);
}
```

**Status:** ⚠️ **NOT IMPLEMENTED** - High priority

---

#### SR-HIPAA-006: Minimum Necessary Standard (§164.502(b))
**Requirement:** Only access minimum PHI necessary to accomplish task.

**Implementation:**
- Selective field queries (don't SELECT * from user_profiles)
- Thumbnail images for galleries (not full resolution)
- Redacted clinic exports (optional: hide specific body regions)

**Status:** ⚠️ **PARTIAL** - Audit all queries

---

#### SR-HIPAA-007: User Consent & Data Rights
**Requirement:** Users must give informed consent before PHI is processed.

**Consent Types (already in database schema):**
- `terms_of_service`
- `privacy_policy`
- `medical_disclaimer`
- `image_processing`
- `data_storage`
- `marketing_emails`
- `age_verification`

**Data Rights:**
- **Right to Access:** User can download all their data
- **Right to Rectification:** User can edit their profile/measurements
- **Right to Erasure:** User can request account deletion
- **Right to Restrict Processing:** User can disable features
- **Right to Data Portability:** Export in JSON/PDF

**Implementation:**
```typescript
// app/api/data-export/route.ts
export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  // Gather all user data
  const profile = await getProfile();
  const mirrorCards = await getMirrorCards();
  const transformations = await getAllTransformations(user.id);
  const consents = await getConsentRecords(user.id);

  const exportData = {
    user: profile,
    mirror_cards: mirrorCards,
    transformations,
    consents,
    exported_at: new Date().toISOString()
  };

  // Log export
  await logPHIExport(supabase, user.id, 'user_data_export', user.id, 'json');

  return Response.json(exportData);
}
```

**Status:** ⚠️ **NOT IMPLEMENTED** - High priority

---

### 5.4 HIPAA Compliance Checklist

- [ ] **SR-HIPAA-001:** Implement RBAC for clinic access
- [ ] **SR-HIPAA-002:** ✅ Audit logging (verify retention)
- [ ] **SR-HIPAA-003:** ✅ Encryption (verify TLS config)
- [ ] **SR-HIPAA-004:** Add checksums to clinic exports
- [ ] **SR-HIPAA-005:** Implement breach notification process
- [ ] **SR-HIPAA-006:** Audit queries for minimum necessary
- [ ] **SR-HIPAA-007:** Add data export endpoint
- [ ] **SR-HIPAA-008:** Sign BAA with Supabase
- [ ] **SR-HIPAA-009:** Create HIPAA privacy notice
- [ ] **SR-HIPAA-010:** Annual HIPAA security risk assessment

---

## 6. API Security

### 6.1 Threat Analysis

**Threats:**
- **API Abuse:** Excessive requests (DoS)
- **Parameter Tampering:** Manipulating request bodies
- **Injection Attacks:** SQL injection, NoSQL injection
- **Mass Assignment:** Setting unauthorized fields
- **API Key Exposure:** Leaking API keys in client code

### 6.2 Security Requirements

#### SR-API-001: Rate Limiting
**Requirement:** ALL API endpoints MUST be rate-limited.

**Tiers:**
- **Unauthenticated:** 10 requests/minute
- **Free Tier:** 100 requests/hour
- **Pro Tier:** 1000 requests/hour
- **Clinic Tier:** 10,000 requests/hour

**Implementation:**
```typescript
// lib/rateLimit.ts
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_URL!,
  token: process.env.UPSTASH_REDIS_TOKEN!
});

export const rateLimiters = {
  api: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(100, '1 h'),
    prefix: 'ratelimit:api'
  }),

  upload: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, '1 h'),
    prefix: 'ratelimit:upload'
  }),

  transformation: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(20, '1 h'),
    prefix: 'ratelimit:transformation'
  })
};

export async function checkRateLimit(
  identifier: string,
  type: 'api' | 'upload' | 'transformation'
): Promise<{ success: boolean; limit: number; remaining: number; reset: number }> {
  const limiter = rateLimiters[type];
  const { success, limit, remaining, reset } = await limiter.limit(identifier);

  return { success, limit, remaining, reset };
}
```

**Status:** ⚠️ **NOT IMPLEMENTED** - Critical gap

---

#### SR-API-002: Input Validation
**Requirement:** MUST validate all API inputs against strict schemas.

**Implementation (using Zod):**
```typescript
// lib/validation/schemas.ts
import { z } from 'zod';

export const CreateMirrorCardSchema = z.object({
  source_image_url: z.string().url().max(2048),
  notes: z.string().max(2000).optional(),
  tags: z.array(z.string().max(50)).max(10).optional(),
  transformation_summary: z.record(z.unknown()).optional()
});

export const UpdateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  body_type: z.enum(['ectomorph', 'mesomorph', 'endomorph', 'combination']).optional(),
  body_shape: z.enum(['hourglass', 'pear', 'apple', 'rectangle', 'inverted-triangle']).optional(),
  privacy_mode: z.boolean().optional()
}).strict(); // Prevent extra fields (mass assignment protection)

// API route usage
export async function POST(request: Request) {
  const body = await request.json();

  // Validate input
  const result = CreateMirrorCardSchema.safeParse(body);

  if (!result.success) {
    return Response.json({
      error: 'Validation failed',
      details: result.error.issues
    }, { status: 400 });
  }

  // Use validated data
  const validatedData = result.data;
  // ...
}
```

**Status:** ⚠️ **NOT IMPLEMENTED** - High priority

---

#### SR-API-003: SQL Injection Prevention
**Requirement:** MUST use parameterized queries, never string concatenation.

**Current Status:** ✅ **SAFE** - Supabase client uses parameterized queries

**Example of safe query:**
```typescript
// ✅ SAFE: Parameterized
await supabase
  .from('mirror_cards')
  .select('*')
  .eq('user_id', userId); // Parameter binding

// ❌ UNSAFE: Never do this
await supabase.rpc('unsafe_query', {
  query: `SELECT * FROM mirror_cards WHERE user_id = '${userId}'`
});
```

**Status:** ✅ **IMPLEMENTED**

---

#### SR-API-004: CORS Configuration
**Requirement:** CORS MUST restrict origins to approved domains.

**Implementation:**
```typescript
// next.config.js
module.exports = {
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: process.env.NODE_ENV === 'production'
              ? 'https://magic-mirror-ai.vercel.app'
              : 'http://localhost:3000'
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, OPTIONS'
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization'
          },
          {
            key: 'Access-Control-Max-Age',
            value: '86400' // 24 hours
          }
        ]
      }
    ];
  }
};
```

**Status:** ⚠️ **NOT CONFIGURED**

---

#### SR-API-005: API Key Security
**Requirement:** API keys MUST NOT be exposed in client code.

**Current Analysis:**
```typescript
// ❌ EXPOSED in client (public keys only - acceptable)
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
NEXT_PUBLIC_GEMINI_API_KEY // ⚠️ WARNING: Should be server-side only

// ✅ Server-side only (correct)
SUPABASE_SERVICE_ROLE_KEY
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
ANTHROPIC_API_KEY
```

**Action Required:** Move Gemini API key to server-side API route.

**Status:** ⚠️ **PARTIAL** - Fix Gemini key exposure

---

#### SR-API-006: Response Security Headers
**Requirement:** API responses MUST include security headers.

**Implementation:**
```typescript
// middleware.ts
export function middleware(request: NextRequest) {
  const response = NextResponse.next();

  // Security headers
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  // Content Security Policy
  response.headers.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https: blob:",
      "font-src 'self' data:",
      "connect-src 'self' https://*.supabase.co https://api.stripe.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'"
    ].join('; ')
  );

  return response;
}
```

**Status:** ⚠️ **NOT IMPLEMENTED** - High priority

---

### 6.3 API Security Checklist

- [ ] **SR-API-001:** Implement rate limiting (Upstash Redis)
- [ ] **SR-API-002:** Add Zod validation to all API routes
- [ ] **SR-API-003:** ✅ SQL injection protection (Supabase)
- [ ] **SR-API-004:** Configure CORS headers
- [ ] **SR-API-005:** Move Gemini API key to server-side
- [ ] **SR-API-006:** Add security response headers
- [ ] **SR-API-007:** Add request logging/monitoring
- [ ] **SR-API-008:** Implement API versioning (/api/v1/*)

---

## 7. Session Management

### 7.1 Security Requirements

#### SR-SESS-001: Session Configuration
**Current Status:** ✅ **IMPLEMENTED** (Supabase Auth handles this)

**Session Settings:**
- **Storage:** HTTPOnly cookies (not localStorage)
- **Lifetime:** 7 days (configurable)
- **Refresh:** Automatic token refresh before expiry
- **Secure Flag:** Enabled in production
- **SameSite:** Should be 'Strict' (currently 'Lax')

**Action Required:** Verify SameSite=Strict

---

#### SR-SESS-002: Session Invalidation
**Requirement:** Invalidate sessions on:
- Password change
- Email change
- Account deletion
- Manual logout from all devices

**Implementation:**
```typescript
// lib/auth.ts
export async function invalidateAllSessions(userId: string) {
  // Supabase doesn't support session revocation via API
  // Workaround: Update password (forces re-login)

  // Alternative: Maintain session blocklist in Redis
  const sessionIds = await getActiveSessionIds(userId);

  for (const sessionId of sessionIds) {
    await redis.set(`session:revoked:${sessionId}`, '1', { ex: 604800 });
  }
}

// middleware.ts - Check revocation
const sessionId = request.cookies.get('sb-access-token')?.value;
const isRevoked = await redis.get(`session:revoked:${sessionId}`);

if (isRevoked) {
  return NextResponse.redirect(new URL('/login', request.url));
}
```

**Status:** ⚠️ **NOT IMPLEMENTED**

---

#### SR-SESS-003: Concurrent Session Limits
**Requirement:** Limit concurrent sessions to prevent account sharing.

**Policy:**
- **Free Tier:** 2 concurrent sessions
- **Pro Tier:** 5 concurrent sessions
- **Clinic Tier:** 10 concurrent sessions

**Status:** ⚠️ **NOT IMPLEMENTED**

---

### 7.2 Session Security Checklist

- [ ] **SR-SESS-001:** Change SameSite to 'Strict'
- [ ] **SR-SESS-002:** Implement session revocation
- [ ] **SR-SESS-003:** Add concurrent session limits
- [ ] **SR-SESS-004:** Add device tracking (user agents)
- [ ] **SR-SESS-005:** Notify users of new login from new device

---

## 8. Input Validation & Sanitization

### 8.1 Threat Analysis

**Threats:**
- **XSS (Cross-Site Scripting):** Injecting malicious scripts via user input
- **SQL Injection:** Manipulating database queries
- **Path Traversal:** Accessing unauthorized files
- **Command Injection:** Executing system commands
- **LDAP Injection:** Manipulating directory queries
- **XML/XXE Injection:** XML external entity attacks

### 8.2 Security Requirements

#### SR-INPUT-001: Output Encoding
**Requirement:** MUST encode all user-generated content before rendering.

**React Auto-Escaping:** React automatically escapes JSX content (✅ safe by default)

**Dangerous Cases:**
```typescript
// ❌ UNSAFE: dangerouslySetInnerHTML
<div dangerouslySetInnerHTML={{ __html: userInput }} />

// ✅ SAFE: Use DOMPurify
import DOMPurify from 'dompurify';

<div dangerouslySetInnerHTML={{
  __html: DOMPurify.sanitize(userInput, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong'],
    ALLOWED_ATTR: []
  })
}} />
```

**Status:** ⚠️ **PARTIAL** - Audit for dangerouslySetInnerHTML

---

#### SR-INPUT-002: File Upload Validation
**Requirement:** See [SR-IMG-001](#sr-img-001-file-type-validation) and [SR-IMG-002](#sr-img-002-image-sanitization)

**Status:** ⚠️ **NOT IMPLEMENTED**

---

#### SR-INPUT-003: URL Validation
**Requirement:** Validate and sanitize URLs to prevent open redirects.

**Implementation:**
```typescript
// lib/validation/url.ts
export function isValidRedirectUrl(url: string): boolean {
  try {
    const parsed = new URL(url);

    // Only allow same-origin redirects
    const allowedOrigins = [
      'https://magic-mirror-ai.vercel.app',
      'http://localhost:3000' // Dev only
    ];

    return allowedOrigins.includes(parsed.origin);
  } catch {
    return false;
  }
}

// Usage in auth callback
const redirectUrl = searchParams.get('redirect') || '/dashboard';

if (!isValidRedirectUrl(redirectUrl)) {
  return NextResponse.redirect(new URL('/dashboard', request.url));
}
```

**Status:** ⚠️ **NOT IMPLEMENTED** - Currently no redirect validation

---

#### SR-INPUT-004: Text Field Sanitization
**Requirement:** Sanitize user text inputs (notes, tags, names).

**Implementation:**
```typescript
// lib/validation/sanitize.ts
import validator from 'validator';

export function sanitizeTextInput(input: string, maxLength: number = 2000): string {
  return validator.escape(
    validator.trim(input).substring(0, maxLength)
  );
}

export function sanitizeTagArray(tags: string[]): string[] {
  return tags
    .map(tag => validator.escape(validator.trim(tag)))
    .filter(tag => tag.length > 0 && tag.length <= 50)
    .slice(0, 10); // Max 10 tags
}
```

**Status:** ⚠️ **NOT IMPLEMENTED**

---

### 8.3 Input Validation Checklist

- [ ] **SR-INPUT-001:** Audit for dangerouslySetInnerHTML
- [ ] **SR-INPUT-002:** Implement file upload validation
- [ ] **SR-INPUT-003:** Add URL validation for redirects
- [ ] **SR-INPUT-004:** Sanitize all text inputs
- [ ] **SR-INPUT-005:** Implement CSP to prevent inline scripts
- [ ] **SR-INPUT-006:** Add CAPTCHA to prevent automated abuse

---

## 9. Encryption Requirements

### 9.1 Current Encryption Status

**✅ Encryption at Rest:**
- **Supabase PostgreSQL:** AES-256 (AWS RDS encryption)
- **Supabase Storage:** AES-256 (S3 server-side encryption)
- **Environment Variables:** Encrypted by Vercel/Railway

**✅ Encryption in Transit:**
- **HTTPS:** TLS 1.3 (Vercel/Railway)
- **Supabase API:** TLS 1.2+
- **Stripe API:** TLS 1.2+

### 9.2 Security Requirements

#### SR-ENC-001: TLS Configuration
**Requirement:** Enforce TLS 1.2+ with strong cipher suites.

**Vercel Configuration (automatic):** ✅
**Railway Configuration:** Verify TLS 1.2+ enforced

**Status:** ✅ **IMPLEMENTED**

---

#### SR-ENC-002: Sensitive Data Field Encryption
**Requirement:** Consider encrypting specific fields (notes, measurements) in database.

**Implementation (optional, for enhanced security):**
```typescript
// lib/crypto/fieldEncryption.ts
import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.FIELD_ENCRYPTION_KEY!; // 32 bytes

export function encryptField(plaintext: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY, 'hex'), iv);

  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  // Format: iv:authTag:ciphertext
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

export function decryptField(ciphertext: string): string {
  const [ivHex, authTagHex, encrypted] = ciphertext.split(':');

  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');

  const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY, 'hex'), iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}
```

**Status:** ⚠️ **OPTIONAL** - Consider for highest sensitivity data

---

### 9.3 Encryption Checklist

- [ ] **SR-ENC-001:** ✅ TLS 1.2+ enforced
- [ ] **SR-ENC-002:** Consider field-level encryption
- [ ] **SR-ENC-003:** Rotate encryption keys annually
- [ ] **SR-ENC-004:** Document key management procedures

---

## 10. Audit Logging & Monitoring

### 10.1 Current Implementation

**✅ HIPAA Audit Logging:** `src/lib/hipaa/auditLog.ts`

**Logged Events:**
- PHI access, creation, modification, deletion
- Exports and sharing
- Consent changes
- Breach attempts

### 10.2 Security Requirements

#### SR-AUDIT-001: Comprehensive Logging
**Requirement:** Log ALL security-relevant events.

**Additional Events to Log:**
- Failed login attempts
- Password changes
- Email changes
- Session creation/destruction
- API rate limit violations
- Invalid webhook signatures
- Suspicious user behavior (enumeration attacks)

**Status:** ⚠️ **PARTIAL** - Add auth events

---

#### SR-AUDIT-002: Log Retention
**Requirement:** Retain audit logs for 6 years (HIPAA) or 7 years (GDPR).

**Implementation:** Configure Supabase table retention policy or export to archive storage.

**Status:** ⚠️ **NOT CONFIGURED**

---

#### SR-AUDIT-003: Real-Time Monitoring
**Requirement:** Set up alerts for critical security events.

**Tools:**
- **Sentry:** Error tracking and alerting
- **Supabase Logs:** Database query monitoring
- **Vercel Logs:** Application logs
- **Uptime Monitoring:** External service (e.g., Better Uptime)

**Alert Triggers:**
- 5+ failed login attempts in 5 minutes
- Invalid webhook signature
- Unauthorized access attempt (401/403 responses)
- Database error rate >1%
- API response time >2 seconds

**Status:** ⚠️ **NOT IMPLEMENTED**

---

#### SR-AUDIT-004: Audit Log Security
**Requirement:** Audit logs MUST be immutable and access-controlled.

**Implementation:**
```sql
-- Prevent deletion/modification of audit logs
REVOKE DELETE ON hipaa_audit_logs FROM authenticated;
REVOKE UPDATE ON hipaa_audit_logs FROM authenticated;

-- Only service role can write
GRANT INSERT ON hipaa_audit_logs TO service_role;
GRANT SELECT ON hipaa_audit_logs TO service_role;

-- Enable RLS
ALTER TABLE hipaa_audit_logs ENABLE ROW LEVEL SECURITY;

-- No user access
CREATE POLICY "No user access to audit logs"
ON hipaa_audit_logs FOR ALL
USING (false);
```

**Status:** ⚠️ **NOT VERIFIED**

---

### 10.3 Monitoring Checklist

- [ ] **SR-AUDIT-001:** Log all auth events
- [ ] **SR-AUDIT-002:** Configure 6-year retention
- [ ] **SR-AUDIT-003:** Set up Sentry alerting
- [ ] **SR-AUDIT-004:** Lock down audit log table
- [ ] **SR-AUDIT-005:** Create audit log dashboard
- [ ] **SR-AUDIT-006:** Weekly audit log review process

---

## 11. Incident Response

### 11.1 Incident Response Plan

#### SR-IR-001: Incident Classification

| Severity | Definition | Response Time | Example |
|----------|------------|---------------|---------|
| **P0 - Critical** | Active breach, PHI exposed | <1 hour | Database publicly accessible |
| **P1 - High** | Vulnerability with exploit | <4 hours | SQL injection discovered |
| **P2 - Medium** | Potential vulnerability | <24 hours | Outdated dependency |
| **P3 - Low** | Minor issue, no immediate risk | <1 week | Missing security header |

---

#### SR-IR-002: Incident Response Workflow

```mermaid
graph TD
    A[Incident Detected] --> B[Classify Severity P0-P3]
    B --> C{P0 or P1?}
    C -->|Yes| D[Page on-call engineer]
    C -->|No| E[Create incident ticket]
    D --> F[Contain breach immediately]
    F --> G[Preserve evidence/logs]
    G --> H[Investigate root cause]
    H --> I[Remediate vulnerability]
    I --> J{PHI compromised?}
    J -->|Yes| K[HIPAA breach notification]
    J -->|No| L[Post-mortem review]
    K --> L
    E --> L
```

---

#### SR-IR-003: Breach Notification Procedures

**If PHI is compromised:**

1. **Immediate (0-24 hours):**
   - Contain breach (disable access, rotate keys)
   - Preserve forensic evidence
   - Notify internal security team

2. **Short-term (1-7 days):**
   - Investigate scope (which users affected?)
   - Determine data compromised
   - Begin user notification preparation

3. **Regulatory (within 60 days):**
   - Notify affected users via email
   - If ≥500 users: Notify HHS (U.S. Department of Health & Human Services)
   - If ≥500 users: Notify prominent media outlets
   - Post breach notice on website

4. **Long-term (60+ days):**
   - Post-mortem analysis
   - Update security controls
   - Annual breach report to HHS

**Status:** ⚠️ **NOT DOCUMENTED** - Create runbook

---

#### SR-IR-004: Emergency Contacts

**Security Team:**
- **Security Lead:** [TBD]
- **On-Call Engineer:** [TBD]
- **Legal Counsel:** [TBD]
- **CISO:** [TBD]

**External:**
- **Supabase Support:** support@supabase.com
- **Stripe Support:** support@stripe.com
- **HHS Breach Portal:** https://ocrportal.hhs.gov/ocr/breach/wizard_breach.jsf

**Status:** ⚠️ **NOT CONFIGURED**

---

### 11.2 Incident Response Checklist

- [ ] **SR-IR-001:** Document severity classification
- [ ] **SR-IR-002:** Create incident response runbook
- [ ] **SR-IR-003:** Document HIPAA breach notification process
- [ ] **SR-IR-004:** Set up emergency contacts
- [ ] **SR-IR-005:** Conduct annual incident response drill
- [ ] **SR-IR-006:** Set up security@magic-mirror-ai.com email
- [ ] **SR-IR-007:** Create breach notification email templates

---

## 12. Security Testing Requirements

### 12.1 Testing Requirements

#### SR-TEST-001: Automated Security Scanning
**Requirement:** Run automated security scans on every commit.

**Tools:**
- **Dependabot:** Dependency vulnerability scanning (GitHub)
- **Snyk:** Code vulnerability scanning
- **npm audit:** Node.js dependency check
- **ESLint Security Plugin:** Static analysis

**CI/CD Integration:**
```yaml
# .github/workflows/security.yml
name: Security Scan

on: [push, pull_request]

jobs:
  security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Run npm audit
        run: npm audit --audit-level=moderate

      - name: Run Snyk
        uses: snyk/actions/node@master
        env:
          SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}

      - name: Run ESLint Security
        run: npm run lint:security
```

**Status:** ⚠️ **NOT IMPLEMENTED**

---

#### SR-TEST-002: Penetration Testing
**Requirement:** Annual penetration test by third-party security firm.

**Scope:**
- Authentication bypass
- Authorization flaws (IDOR, privilege escalation)
- SQL injection
- XSS vulnerabilities
- API abuse
- Session hijacking
- Image upload exploits

**Budget:** $5,000-$15,000/year

**Status:** ⚠️ **NOT SCHEDULED**

---

#### SR-TEST-003: Security Unit Tests
**Requirement:** Write tests for security-critical functions.

**Examples:**
```typescript
// __tests__/security/auth.test.ts
describe('Authentication Security', () => {
  test('should reject weak passwords', () => {
    expect(validatePasswordStrength('password123', 'user@example.com'))
      .toEqual({ valid: false, feedback: expect.arrayContaining([...]) });
  });

  test('should prevent password similar to email', () => {
    expect(validatePasswordStrength('myemail123', 'myemail@example.com'))
      .toEqual({ valid: false, feedback: expect.arrayContaining([...]) });
  });
});

describe('Authorization Security', () => {
  test('should prevent cross-user data access', async () => {
    const userA = await createTestUser();
    const userB = await createTestUser();

    const cardA = await createMirrorCard(userA.id);

    // Attempt to access userA's card as userB
    await expect(
      getMirrorCard(cardA.id, userB.id)
    ).rejects.toThrow('Forbidden');
  });
});
```

**Status:** ⚠️ **NOT IMPLEMENTED**

---

#### SR-TEST-004: HIPAA Compliance Audit
**Requirement:** Annual HIPAA Security Rule compliance assessment.

**Assessment Areas:**
- Administrative Safeguards (§164.308)
- Physical Safeguards (§164.310)
- Technical Safeguards (§164.312)
- Organizational Requirements (§164.314)
- Policies and Procedures (§164.316)

**Tools:** HIPAA compliance checklist, risk assessment template

**Status:** ⚠️ **NOT SCHEDULED**

---

### 12.2 Security Testing Checklist

- [ ] **SR-TEST-001:** Set up automated security scanning
- [ ] **SR-TEST-002:** Schedule annual penetration test
- [ ] **SR-TEST-003:** Write security unit tests
- [ ] **SR-TEST-004:** Conduct HIPAA compliance audit
- [ ] **SR-TEST-005:** Set up bug bounty program (HackerOne)
- [ ] **SR-TEST-006:** Create responsible disclosure policy
- [ ] **SR-TEST-007:** Security code review checklist

---

## Appendix A: Security Checklist Summary

### Critical Priority (Immediate)

- [ ] **SR-IMG-001:** Implement file type validation (magic numbers)
- [ ] **SR-IMG-002:** Add EXIF stripping and image sanitization
- [ ] **SR-IMG-006:** Use signed URLs instead of public URLs
- [ ] **SR-AUTH-002:** Rate limiting on login endpoint
- [ ] **SR-AUTH-006:** Audit and implement all RLS policies
- [ ] **SR-API-001:** Implement rate limiting (Upstash Redis)
- [ ] **SR-API-002:** Add Zod validation to all API routes
- [ ] **SR-API-005:** Move Gemini API key to server-side
- [ ] **SR-API-006:** Add security response headers
- [ ] **SR-HIPAA-001:** Implement RBAC for clinic access
- [ ] **SR-HIPAA-007:** Add data export endpoint
- [ ] **SR-INPUT-003:** Add URL validation for redirects
- [ ] **SR-TEST-001:** Set up automated security scanning

### High Priority (Within 30 Days)

- [ ] **SR-IMG-003:** Audit Supabase Storage RLS policies
- [ ] **SR-IMG-005:** Secure upload endpoint implementation
- [ ] **SR-AUTH-001:** Password strength validation
- [ ] **SR-AUTH-003:** Enable MFA for clinic users
- [ ] **SR-AUTH-007:** Add ownership checks to all API routes
- [ ] **SR-PAY-002:** Event deduplication in webhooks
- [ ] **SR-HIPAA-005:** Implement breach notification process
- [ ] **SR-HIPAA-008:** Sign BAA with Supabase
- [ ] **SR-INPUT-001:** Audit for dangerouslySetInnerHTML
- [ ] **SR-AUDIT-002:** Configure 6-year log retention
- [ ] **SR-AUDIT-003:** Set up Sentry alerting
- [ ] **SR-IR-002:** Create incident response runbook

### Medium Priority (Within 90 Days)

- [ ] **SR-AUTH-005:** Validate OAuth redirect URLs
- [ ] **SR-AUTH-008:** Add CAPTCHA to signup/login
- [ ] **SR-PAY-005:** Webhook IP allowlisting
- [ ] **SR-HIPAA-004:** Add checksums to clinic exports
- [ ] **SR-SESS-002:** Implement session revocation
- [ ] **SR-API-004:** Configure CORS headers
- [ ] **SR-AUDIT-001:** Log all auth events
- [ ] **SR-TEST-002:** Schedule penetration test
- [ ] **SR-TEST-004:** HIPAA compliance audit

### Low Priority (Within 180 Days)

- [ ] **SR-IMG-007:** Add virus scanning (ClamAV)
- [ ] **SR-SESS-003:** Concurrent session limits
- [ ] **SR-ENC-002:** Consider field-level encryption
- [ ] **SR-AUDIT-005:** Create audit log dashboard
- [ ] **SR-TEST-003:** Security unit tests
- [ ] **SR-TEST-005:** Bug bounty program

---

## Appendix B: Vendor Security Requirements

### Supabase

**Required:**
- [ ] Sign Business Associate Agreement (BAA) for HIPAA
- [ ] Enable RLS on ALL tables with user data
- [ ] Configure audit logging (6-year retention)
- [ ] Verify TLS 1.2+ enforcement
- [ ] Enable database encryption at rest (AES-256)
- [ ] Restrict service role key access

**Recommended:**
- [ ] Enable Supabase Vault for secrets management
- [ ] Set up database backups (daily, 30-day retention)
- [ ] Configure IP allowlisting for admin access

### Stripe

**Required:**
- [ ] Use webhook signature verification
- [ ] Store customer IDs securely
- [ ] Never log full card numbers
- [ ] Use Stripe Checkout (PCI-DSS compliant)

**Recommended:**
- [ ] Enable Stripe Radar for fraud detection
- [ ] Set up webhook retries
- [ ] Monitor for suspicious transactions

### Vercel/Railway

**Required:**
- [ ] Enable HTTPS enforcement
- [ ] Secure environment variables
- [ ] Enable WAF (Web Application Firewall)
- [ ] Set up DDoS protection

**Recommended:**
- [ ] Configure CDN caching securely
- [ ] Enable request logging
- [ ] Set up uptime monitoring

---

## Appendix C: Compliance Frameworks

### HIPAA Security Rule Mapping

| HIPAA Requirement | Implementation | Status |
|-------------------|----------------|--------|
| §164.308(a)(1) - Access Control | Supabase Auth + RLS | ⚠️ Partial |
| §164.308(a)(3) - Workforce Security | Role-based access | ⚠️ Not Implemented |
| §164.308(a)(4) - Information Access | Minimum necessary queries | ⚠️ Partial |
| §164.308(a)(5) - Security Awareness | Training required | ⚠️ Not Implemented |
| §164.310(d) - Device Security | N/A (cloud-only) | ✅ N/A |
| §164.312(a)(1) - Access Controls | Session management | ✅ Implemented |
| §164.312(a)(2) - Encryption | TLS + at-rest encryption | ✅ Implemented |
| §164.312(b) - Audit Controls | HIPAA audit logging | ✅ Implemented |
| §164.312(c) - Integrity | Checksums on exports | ⚠️ Not Implemented |
| §164.312(d) - Authentication | MFA, strong passwords | ⚠️ Partial |

### GDPR Compliance

- [ ] **Right to Access:** Data export endpoint
- [ ] **Right to Rectification:** Profile editing
- [ ] **Right to Erasure:** Account deletion
- [ ] **Right to Data Portability:** JSON/PDF export
- [ ] **Data Processing Agreement:** With Supabase
- [ ] **Privacy Notice:** Updated for GDPR
- [ ] **Cookie Consent:** Banner for non-essential cookies

---

## Document Revision History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2025-12-14 | Security Threat Modeler Skill | Initial comprehensive security requirements |

---

**END OF DOCUMENT**

---

## Next Steps

1. **Immediate Actions (This Week):**
   - Implement image upload validation (SR-IMG-001, SR-IMG-002)
   - Add rate limiting to authentication (SR-AUTH-002)
   - Audit Supabase RLS policies (SR-AUTH-006)
   - Move Gemini API key to server-side (SR-API-005)

2. **High Priority (This Month):**
   - Implement MFA for clinic users (SR-AUTH-003)
   - Add comprehensive input validation (SR-API-002)
   - Set up security monitoring (SR-AUDIT-003)
   - Create incident response runbook (SR-IR-002)

3. **Ongoing:**
   - Weekly security review meetings
   - Monthly dependency updates
   - Quarterly security training
   - Annual penetration testing
   - Annual HIPAA compliance audit

---

**For questions or to report security vulnerabilities, contact:**
**security@magic-mirror-ai.com** (to be set up)
