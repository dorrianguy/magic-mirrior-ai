# Magic Mirror AI - API Specification v1.0

## Overview

The Magic Mirror AI API provides RESTful endpoints for body transformation visualization, image processing, user management, and subscription handling. All APIs use JSON for request/response payloads and JWT-based authentication via Supabase.

**Base URL (Development):** `http://localhost:3000/api`
**Base URL (Production):** `https://magic-mirror-ai.vercel.app/api`

---

## Table of Contents

1. [Authentication](#authentication)
2. [Rate Limiting](#rate-limiting)
3. [Error Handling](#error-handling)
4. [Versioning Strategy](#versioning-strategy)
5. [API Endpoints](#api-endpoints)
   - [Images](#images)
   - [Transformations](#transformations)
   - [User Profile](#user-profile)
   - [Subscriptions](#subscriptions)
   - [Usage Tracking](#usage-tracking)
   - [Clinical Exports](#clinical-exports)
6. [Webhooks](#webhooks)
7. [SDK Design](#sdk-design)

---

## Authentication

All API endpoints (except public webhooks) require authentication using Supabase JWT tokens.

### Authentication Flow

```
1. User signs in via Supabase Auth (email/password, OAuth, magic link)
2. Client receives JWT access token + refresh token
3. Client includes JWT in Authorization header for all requests
4. Server validates JWT using Supabase Auth API
5. Token expires after 1 hour (auto-refresh via Supabase client)
```

### Request Headers

```http
Authorization: Bearer <supabase_jwt_token>
Content-Type: application/json
```

### Token Validation

```typescript
// Server-side validation (all protected routes)
const { data: { user }, error } = await supabase.auth.getUser()
if (!user) {
  return { error: 'Unauthorized', status: 401 }
}
```

### Error Responses

| Status | Error Code | Description |
|--------|-----------|-------------|
| 401 | `unauthorized` | Missing or invalid JWT token |
| 403 | `forbidden` | Valid token but insufficient permissions |
| 419 | `token_expired` | JWT expired (client should refresh) |

---

## Rate Limiting

Rate limits are enforced per user based on subscription tier.

### Limits by Tier

| Tier | Transformations/Day | API Calls/Hour | Storage (MB) |
|------|---------------------|----------------|--------------|
| Free | 10 | 100 | 100 |
| Basic | 50 | 500 | 1,000 |
| Pro | 200 | 2,000 | 10,000 |
| Clinic | Unlimited | 10,000 | 100,000 |

### Rate Limit Headers

```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 87
X-RateLimit-Reset: 1704067200
X-RateLimit-Tier: pro
```

### Rate Limit Exceeded Response

```json
{
  "error": {
    "code": "rate_limit_exceeded",
    "message": "Daily transformation limit reached. Upgrade to Pro for more.",
    "type": "quota_error",
    "retry_after": 43200,
    "upgrade_url": "/pricing"
  }
}
```

### Implementation Strategy

- Use Supabase `transformations_today` field + `last_transformation_date` for daily limits
- Implement middleware to check limits before processing
- Reset daily counters at midnight UTC via cron job
- Cache rate limit state in Redis for high-performance checks (future)

---

## Error Handling

All errors follow a consistent structure with actionable details.

### Error Response Schema

```typescript
interface APIError {
  error: {
    code: string;           // Machine-readable error code
    message: string;        // Human-readable message
    type: string;           // Error category (auth_error, validation_error, etc.)
    param?: string;         // Field that caused the error (for validation)
    request_id?: string;    // Unique request ID for support
    retry_after?: number;   // Seconds to wait before retry (for rate limits)
    upgrade_url?: string;   // Link to upgrade (for quota errors)
  }
}
```

### Error Types

| Type | HTTP Status | Description | Retryable |
|------|-------------|-------------|-----------|
| `auth_error` | 401, 403 | Authentication/authorization failure | No |
| `validation_error` | 400 | Invalid request parameters | No |
| `rate_limit_error` | 429 | Quota exceeded | Yes (after retry_after) |
| `processing_error` | 422 | AI processing failed (e.g., no body detected) | Yes |
| `server_error` | 500 | Internal server error | Yes |
| `service_unavailable` | 503 | Upstream service down (Imagen, Supabase) | Yes |

### Example Error Responses

**Validation Error:**
```json
{
  "error": {
    "code": "invalid_image_format",
    "message": "Image must be JPEG, PNG, or WebP format",
    "type": "validation_error",
    "param": "image",
    "request_id": "req_abc123"
  }
}
```

**Processing Error:**
```json
{
  "error": {
    "code": "no_body_detected",
    "message": "Could not detect a human body in the image. Please ensure the full body is visible.",
    "type": "processing_error",
    "request_id": "req_xyz789"
  }
}
```

**Server Error:**
```json
{
  "error": {
    "code": "imagen_api_failure",
    "message": "Image transformation service temporarily unavailable",
    "type": "service_unavailable",
    "request_id": "req_def456",
    "retry_after": 60
  }
}
```

---

## Versioning Strategy

### Current Version: v1

The API uses **URL path versioning** for major breaking changes and **header versioning** for minor updates.

### URL Path Versioning (Major)

```
/api/v1/transformations
/api/v2/transformations  (breaking changes in future)
```

**When to increment major version:**
- Removing endpoints
- Changing response structure
- Renaming fields
- Changing authentication method

### Header Versioning (Minor)

```http
X-API-Version: 2025-01-15
```

**When to use date-based versions:**
- Adding optional fields
- Adding new endpoints
- Deprecating (but not removing) fields

### Deprecation Policy

1. Announce deprecation 6 months before removal
2. Add `X-API-Deprecated` header with sunset date
3. Include `deprecated_at` and `sunset_at` in response
4. Maintain old version for 12 months minimum

### Example Deprecation Header

```http
X-API-Deprecated: true
X-API-Sunset-Date: 2025-12-31
Deprecation: @1735689600
Link: <https://docs.magic-mirror-ai.com/migration>; rel="deprecation"
```

---

## API Endpoints

### Images

#### Upload Image

Upload a source image for transformation.

**Endpoint:** `POST /api/v1/images/upload`

**Authentication:** Required

**Rate Limit:** 20 uploads/hour

**Request:**

```http
POST /api/v1/images/upload
Authorization: Bearer <jwt_token>
Content-Type: multipart/form-data

{
  "image": <file>,              // Required: Image file (JPEG, PNG, WebP)
  "angle": "front",             // Optional: Camera angle (front, left, right, back)
  "card_id": "uuid",            // Optional: Associate with existing mirror card
  "metadata": {                 // Optional: Image metadata
    "captured_at": "2025-01-15T10:30:00Z",
    "device": "iPhone 15 Pro",
    "lighting": "natural"
  }
}
```

**Response:** `201 Created`

```json
{
  "id": "img_abc123",
  "url": "https://supabase.co/storage/v1/object/public/images/user_123/img_abc123.jpg",
  "thumbnail_url": "https://supabase.co/storage/v1/object/public/images/user_123/thumb_img_abc123.jpg",
  "angle": "front",
  "width": 1920,
  "height": 2560,
  "format": "jpeg",
  "size_bytes": 524288,
  "body_detected": true,
  "pose_landmarks": {
    "shoulder_width_px": 480,
    "hip_width_px": 360,
    "confidence": 0.95
  },
  "created_at": "2025-01-15T10:30:00Z"
}
```

**Validation Rules:**
- Max file size: 10MB
- Supported formats: JPEG, PNG, WebP
- Min resolution: 512x512
- Max resolution: 4096x4096
- Image must contain detectable human body (pose landmarks)

**Errors:**
- `400` - Invalid file format or missing image
- `413` - File too large
- `422` - No body detected in image
- `429` - Upload rate limit exceeded

---

#### Get Image

Retrieve image details by ID.

**Endpoint:** `GET /api/v1/images/:id`

**Authentication:** Required (must own image or have shared access)

**Response:** `200 OK`

```json
{
  "id": "img_abc123",
  "url": "https://...",
  "thumbnail_url": "https://...",
  "angle": "front",
  "width": 1920,
  "height": 2560,
  "created_at": "2025-01-15T10:30:00Z"
}
```

---

#### Delete Image

Delete an uploaded image.

**Endpoint:** `DELETE /api/v1/images/:id`

**Authentication:** Required (must own image)

**Response:** `204 No Content`

**Note:** Deleting an image also deletes associated transformations and mirror cards.

---

### Transformations

#### Create Transformation

Apply AI transformation to an image.

**Endpoint:** `POST /api/v1/transformations`

**Authentication:** Required

**Rate Limit:** Tier-based daily limit

**Request:**

```json
{
  "image_id": "img_abc123",           // Required: Source image ID
  "type": "breast_augmentation",      // Required: Transformation type
  "params": {                         // Required: Type-specific parameters
    "targetCupSize": "D",
    "currentCupSize": "B",
    "profile": "moderate",
    "projection": "high"
  },
  "intensity": 0.8,                   // Optional: 0.0-1.0 (default: 0.7)
  "save_to_card": true,               // Optional: Save result to mirror card
  "card_id": "card_xyz789"            // Optional: Existing card to update
}
```

**Transformation Types:**

| Type | Description |
|------|-------------|
| `weight_change` | Simulate weight gain/loss |
| `breast_augmentation` | Breast size increase |
| `breast_reduction` | Breast size reduction |
| `glute_enhancement` | Glute/buttock enhancement |
| `glute_reduction` | Glute reduction |
| `liposuction` | Fat removal from zones |
| `muscle_enhancement` | Muscle definition increase |
| `tattoo_removal` | Remove tattoo from region |
| `tattoo_addition` | Add tattoo to region |
| `body_zone_adjustment` | Custom zone manipulation |
| `inspiration_match` | Match body to reference image |
| `face_symmetry` | Facial symmetry correction |
| `face_contour` | Facial contouring |

**Response:** `202 Accepted` (Async processing)

```json
{
  "id": "trans_def456",
  "status": "processing",
  "image_id": "img_abc123",
  "type": "breast_augmentation",
  "params": { ... },
  "intensity": 0.8,
  "estimated_completion_time": 45,    // Seconds
  "created_at": "2025-01-15T10:35:00Z",
  "webhook_url": null,                // Optional: Callback URL when complete
  "poll_url": "/api/v1/transformations/trans_def456"
}
```

**Polling for Completion:**

```http
GET /api/v1/transformations/trans_def456
```

**Response when complete:** `200 OK`

```json
{
  "id": "trans_def456",
  "status": "completed",
  "image_id": "img_abc123",
  "result_image_url": "https://...",
  "thumbnail_url": "https://...",
  "type": "breast_augmentation",
  "params": { ... },
  "processing_time_ms": 42000,
  "card_id": "card_xyz789",           // If save_to_card was true
  "created_at": "2025-01-15T10:35:00Z",
  "completed_at": "2025-01-15T10:35:42Z"
}
```

**Errors:**
- `400` - Invalid transformation type or params
- `404` - Image ID not found
- `422` - Processing failed (e.g., transformation not compatible with image)
- `429` - Daily transformation limit exceeded

---

#### Get Transformation

Retrieve transformation details.

**Endpoint:** `GET /api/v1/transformations/:id`

**Authentication:** Required

**Response:** `200 OK` (same as polling response above)

---

#### List Transformations

List user's transformation history.

**Endpoint:** `GET /api/v1/transformations`

**Authentication:** Required

**Query Parameters:**

- `limit` (optional): Results per page (default: 20, max: 100)
- `offset` (optional): Pagination offset (default: 0)
- `status` (optional): Filter by status (`processing`, `completed`, `failed`)
- `type` (optional): Filter by transformation type
- `created_after` (optional): ISO 8601 date
- `created_before` (optional): ISO 8601 date

**Response:** `200 OK`

```json
{
  "data": [
    {
      "id": "trans_def456",
      "status": "completed",
      "type": "breast_augmentation",
      "result_image_url": "https://...",
      "created_at": "2025-01-15T10:35:00Z"
    }
  ],
  "pagination": {
    "total": 87,
    "limit": 20,
    "offset": 0,
    "has_more": true
  }
}
```

---

#### Batch Transformations

Apply multiple transformations to create a combined result.

**Endpoint:** `POST /api/v1/transformations/batch`

**Authentication:** Required

**Tier Requirement:** Pro or Clinic

**Request:**

```json
{
  "image_id": "img_abc123",
  "transformations": [
    {
      "type": "weight_change",
      "params": { "targetWeightLbs": 140, "currentWeightLbs": 160 },
      "intensity": 0.7,
      "order": 1
    },
    {
      "type": "breast_augmentation",
      "params": { "targetCupSize": "D", "currentCupSize": "B" },
      "intensity": 0.8,
      "order": 2
    },
    {
      "type": "muscle_enhancement",
      "params": { "muscleGroups": ["abs", "arms"], "definition": "athletic" },
      "intensity": 0.6,
      "order": 3
    }
  ],
  "save_to_card": true
}
```

**Response:** `202 Accepted`

```json
{
  "id": "batch_ghi789",
  "status": "processing",
  "transformation_ids": ["trans_001", "trans_002", "trans_003"],
  "estimated_completion_time": 120,
  "poll_url": "/api/v1/transformations/batch/batch_ghi789"
}
```

---

### User Profile

#### Get Profile

Retrieve current user's profile.

**Endpoint:** `GET /api/v1/profile`

**Authentication:** Required

**Response:** `200 OK`

```json
{
  "id": "user_123",
  "email": "user@example.com",
  "name": "Jane Doe",
  "avatar_url": "https://...",
  "body_type": "mesomorph",
  "body_shape": "hourglass",
  "preferred_style": "athletic",
  "measurement_unit": "imperial",
  "privacy_mode": false,
  "save_to_cloud": true,
  "voice_enabled": true,
  "subscription_tier": "pro",
  "subscription": {
    "plan": "pro",
    "status": "active",
    "current_period_end": "2025-02-15T00:00:00Z"
  },
  "usage": {
    "transformations_today": 12,
    "transformations_remaining": 188,
    "storage_used_mb": 2450,
    "storage_limit_mb": 10000
  },
  "created_at": "2024-06-01T00:00:00Z"
}
```

---

#### Update Profile

Update user profile settings.

**Endpoint:** `PATCH /api/v1/profile`

**Authentication:** Required

**Request:**

```json
{
  "name": "Jane Doe",
  "body_type": "mesomorph",
  "body_shape": "hourglass",
  "preferred_style": "athletic",
  "measurement_unit": "metric",
  "privacy_mode": true,
  "voice_enabled": false
}
```

**Response:** `200 OK` (updated profile object)

---

#### Get Body Measurements

Retrieve user's measurement history.

**Endpoint:** `GET /api/v1/profile/measurements`

**Authentication:** Required

**Response:** `200 OK`

```json
{
  "data": [
    {
      "id": "meas_abc",
      "height_inches": 66,
      "weight_lbs": 140,
      "chest_inches": 36,
      "waist_inches": 28,
      "hip_inches": 38,
      "bmi": 22.6,
      "waist_to_hip_ratio": 0.74,
      "is_goal": false,
      "measured_at": "2025-01-15T00:00:00Z"
    }
  ]
}
```

---

#### Add Body Measurement

Record new body measurements.

**Endpoint:** `POST /api/v1/profile/measurements`

**Authentication:** Required

**Request:**

```json
{
  "height_inches": 66,
  "weight_lbs": 140,
  "chest_inches": 36,
  "waist_inches": 28,
  "hip_inches": 38,
  "thigh_inches": 22,
  "arm_inches": 11,
  "body_fat_percent": 22.5,
  "is_goal": false,
  "goal_name": null,
  "measured_at": "2025-01-15T08:00:00Z"
}
```

**Response:** `201 Created`

**Note:** BMI and waist-to-hip ratio are auto-calculated.

---

### Subscriptions

#### Get Subscription Status

**Endpoint:** `GET /api/v1/subscription`

**Authentication:** Required

**Response:** `200 OK`

```json
{
  "plan": "pro",
  "status": "active",
  "stripe_subscription_id": "sub_abc123",
  "current_period_start": "2025-01-15T00:00:00Z",
  "current_period_end": "2025-02-15T00:00:00Z",
  "cancel_at_period_end": false,
  "transformations_limit": 200,
  "storage_limit_mb": 10000,
  "features": [
    "unlimited_images",
    "batch_transformations",
    "advanced_analytics",
    "priority_processing",
    "api_access"
  ]
}
```

---

#### Create Checkout Session

Create Stripe checkout session for subscription upgrade.

**Endpoint:** `POST /api/v1/subscription/checkout`

**Authentication:** Required

**Request:**

```json
{
  "price_id": "price_pro_monthly",
  "success_url": "https://magic-mirror-ai.com/dashboard?session=success",
  "cancel_url": "https://magic-mirror-ai.com/pricing"
}
```

**Response:** `200 OK`

```json
{
  "checkout_url": "https://checkout.stripe.com/c/pay/cs_test_abc123",
  "session_id": "cs_test_abc123"
}
```

---

#### Create Customer Portal Session

Create Stripe customer portal session for managing subscription.

**Endpoint:** `POST /api/v1/subscription/portal`

**Authentication:** Required

**Request:**

```json
{
  "return_url": "https://magic-mirror-ai.com/dashboard"
}
```

**Response:** `200 OK`

```json
{
  "portal_url": "https://billing.stripe.com/p/session/test_abc123"
}
```

---

### Usage Tracking

#### Get Usage Statistics

**Endpoint:** `GET /api/v1/usage`

**Authentication:** Required

**Query Parameters:**

- `period` (optional): `today`, `week`, `month`, `all` (default: `month`)

**Response:** `200 OK`

```json
{
  "period": "month",
  "period_start": "2025-01-01T00:00:00Z",
  "period_end": "2025-01-31T23:59:59Z",
  "transformations": {
    "total": 87,
    "by_type": {
      "breast_augmentation": 23,
      "weight_change": 31,
      "muscle_enhancement": 18,
      "glute_enhancement": 15
    },
    "limit": 200,
    "remaining": 113
  },
  "storage": {
    "used_mb": 2450,
    "limit_mb": 10000,
    "images_count": 143,
    "cards_count": 67
  },
  "api_calls": {
    "total": 892,
    "by_endpoint": {
      "/api/v1/transformations": 87,
      "/api/v1/images/upload": 143,
      "/api/v1/profile": 45
    }
  }
}
```

---

### Clinical Exports

#### Create Clinical Export

Generate clinical-grade export for consultations.

**Endpoint:** `POST /api/v1/clinical/exports`

**Authentication:** Required

**Tier Requirement:** Clinic

**Request:**

```json
{
  "card_id": "card_xyz789",
  "export_type": "pdf",
  "include_measurements": true,
  "include_comparison": true,
  "clinic_name": "Beverly Hills Aesthetic Center",
  "provider_email": "dr.smith@bhac.com",
  "patient_name": "Jane Doe",
  "expiration_days": 30,
  "access_code_required": true
}
```

**Response:** `201 Created`

```json
{
  "id": "export_jkl012",
  "card_id": "card_xyz789",
  "export_type": "pdf",
  "pdf_url": "https://...",
  "share_link": "https://magic-mirror-ai.com/clinical/view/export_jkl012",
  "access_code": "ABC-1234-XYZ",
  "expires_at": "2025-02-14T23:59:59Z",
  "jws_signature": "eyJhbGc...",
  "created_at": "2025-01-15T10:45:00Z"
}
```

**PDF Contents:**
- Before/after images (all angles)
- Transformation parameters
- Body measurements (if included)
- Symmetry analysis
- Clinical disclaimer
- Digital signature (JWS)
- QR code for verification

---

#### Get Clinical Export

**Endpoint:** `GET /api/v1/clinical/exports/:id`

**Authentication:** Optional (requires access code if not owner)

**Query Parameters:**

- `access_code` (required if not authenticated as owner)

**Response:** `200 OK`

```json
{
  "id": "export_jkl012",
  "card_id": "card_xyz789",
  "export_type": "pdf",
  "pdf_url": "https://...",
  "clinic_name": "Beverly Hills Aesthetic Center",
  "created_at": "2025-01-15T10:45:00Z",
  "expires_at": "2025-02-14T23:59:59Z",
  "access_count": 3,
  "max_access_count": 10
}
```

**Errors:**
- `403` - Invalid access code
- `410` - Export expired
- `429` - Max access count exceeded

---

## Webhooks

### Stripe Webhook

**Endpoint:** `POST /api/webhook/stripe`

**Authentication:** Stripe signature verification

**Events Handled:**

| Event | Action |
|-------|--------|
| `checkout.session.completed` | Create subscription record, update user tier |
| `customer.subscription.updated` | Update subscription status/tier |
| `customer.subscription.deleted` | Downgrade to free tier |
| `invoice.payment_failed` | Mark subscription as past_due |

**Implementation:**

```typescript
// Verify webhook signature
const signature = request.headers.get('stripe-signature')
const event = stripe.webhooks.constructEvent(
  body,
  signature,
  process.env.STRIPE_WEBHOOK_SECRET
)

// Process event
switch (event.type) {
  case 'checkout.session.completed':
    // Update user subscription
    break
}
```

---

## SDK Design

### Magic Mirror AI SDK (TypeScript/JavaScript)

The official SDK provides type-safe access to all API endpoints with automatic authentication, retry logic, and error handling.

#### Installation

```bash
npm install @magic-mirror-ai/sdk
```

#### Initialization

```typescript
import { MagicMirrorClient } from '@magic-mirror-ai/sdk'

const client = new MagicMirrorClient({
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  apiUrl: 'https://magic-mirror-ai.vercel.app/api',
  version: 'v1',
  timeout: 60000,
  retryConfig: {
    maxRetries: 3,
    retryableStatusCodes: [408, 429, 500, 502, 503, 504]
  }
})

// Authenticate user
await client.auth.signIn({
  email: 'user@example.com',
  password: 'password'
})
```

#### SDK Structure

```
MagicMirrorClient
├── auth             # Authentication methods
├── images           # Image upload/management
├── transformations  # Transformation operations
├── profile          # User profile management
├── subscription     # Subscription management
├── usage            # Usage statistics
└── clinical         # Clinical exports
```

#### Example Usage

```typescript
// Upload image
const image = await client.images.upload({
  file: imageFile,
  angle: 'front',
  metadata: {
    captured_at: new Date().toISOString(),
    device: 'iPhone 15'
  }
})

// Create transformation
const transformation = await client.transformations.create({
  image_id: image.id,
  type: 'breast_augmentation',
  params: {
    targetCupSize: 'D',
    currentCupSize: 'B',
    profile: 'moderate',
    projection: 'high'
  },
  intensity: 0.8,
  save_to_card: true
})

// Poll for completion
const result = await transformation.waitForCompletion({
  pollInterval: 2000,    // 2 seconds
  timeout: 120000        // 2 minutes
})

console.log('Result URL:', result.result_image_url)

// Get usage stats
const usage = await client.usage.get({ period: 'month' })
console.log('Transformations used:', usage.transformations.total)
```

#### Error Handling

```typescript
import { APIError, RateLimitError, ProcessingError } from '@magic-mirror-ai/sdk'

try {
  const result = await client.transformations.create(params)
} catch (error) {
  if (error instanceof RateLimitError) {
    console.log('Rate limited. Retry after:', error.retryAfter, 'seconds')
    console.log('Upgrade URL:', error.upgradeUrl)
  } else if (error instanceof ProcessingError) {
    console.log('Processing failed:', error.message)
    // Display user-friendly error to end user
  } else if (error instanceof APIError) {
    console.log('API error:', error.code, error.message)
  }
}
```

#### Mobile SDK Support

**React Native:**

```typescript
import { MagicMirrorClient } from '@magic-mirror-ai/react-native-sdk'

// Same API as web SDK
const client = new MagicMirrorClient({ ... })
```

**Flutter/Dart:**

```dart
import 'package:magic_mirror_sdk/magic_mirror_sdk.dart';

final client = MagicMirrorClient(
  supabaseUrl: supabaseUrl,
  supabaseKey: supabaseKey,
);

final image = await client.images.upload(
  file: imageFile,
  angle: ImageAngle.front,
);
```

**Swift (iOS):**

```swift
import MagicMirrorSDK

let client = MagicMirrorClient(
    supabaseUrl: supabaseUrl,
    supabaseKey: supabaseKey
)

let image = try await client.images.upload(
    file: imageData,
    angle: .front
)
```

---

## Appendices

### Transformation Parameter Schemas

#### Weight Change

```typescript
{
  "targetWeightLbs": number,      // Target weight (80-400)
  "currentWeightLbs": number,     // Current weight (80-400)
  "distribution": "even" | "upper" | "lower" | "midsection"
}
```

#### Breast Augmentation

```typescript
{
  "targetCupSize": "AA" | "A" | "B" | "C" | "D" | "DD" | "E" | "F",
  "currentCupSize": "AA" | "A" | "B" | "C" | "D" | "DD" | "E" | "F",
  "profile": "natural" | "moderate" | "high",
  "projection": "low" | "moderate" | "high"
}
```

#### Glute Enhancement

```typescript
{
  "targetSize": "subtle" | "moderate" | "enhanced" | "dramatic",
  "shape": "round" | "heart" | "square" | "v-shape",
  "lift": boolean
}
```

#### Liposuction

```typescript
{
  "zones": ("abdomen" | "flanks" | "thighs" | "arms" | "chin" | "back" | "chest")[],
  "intensityByZone": {
    "abdomen": 0.0-1.0,
    "flanks": 0.0-1.0,
    // ...
  }
}
```

#### Muscle Enhancement

```typescript
{
  "muscleGroups": ("chest" | "shoulders" | "arms" | "abs" | "back" | "glutes" | "legs")[],
  "intensityByGroup": {
    "chest": 0.0-1.0,
    "arms": 0.0-1.0,
    // ...
  },
  "definition": "toned" | "athletic" | "muscular" | "bodybuilder"
}
```

### Status Codes Reference

| Status | Meaning | When to Use |
|--------|---------|-------------|
| 200 | OK | Successful GET/PATCH request |
| 201 | Created | Successful POST that created a resource |
| 202 | Accepted | Async operation started (transformation processing) |
| 204 | No Content | Successful DELETE |
| 400 | Bad Request | Invalid request syntax/parameters |
| 401 | Unauthorized | Missing or invalid authentication |
| 403 | Forbidden | Authenticated but insufficient permissions |
| 404 | Not Found | Resource doesn't exist |
| 413 | Payload Too Large | File upload exceeds size limit |
| 422 | Unprocessable Entity | Valid request but processing failed |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Unexpected server error |
| 503 | Service Unavailable | Upstream service (Imagen, Supabase) down |

---

## Changelog

### v1.0.0 (2025-01-15)
- Initial API specification
- Core endpoints: images, transformations, profile, subscriptions
- Clinical export functionality
- SDK design documentation

---

## Support

**API Documentation:** https://docs.magic-mirror-ai.com
**API Status:** https://status.magic-mirror-ai.com
**Support Email:** api-support@magic-mirror-ai.com
**Discord Community:** https://discord.gg/magic-mirror-ai

---

*This specification is maintained by the Magic Mirror AI team and follows the api-sdk-devex-architect skill framework.*
