# Magic Mirror AI - Transformation API Implementation Plan

## Overview
Build the core transformation API route for Magic Mirror AI with Google Imagen 3 integration, rate limiting, authentication, and database persistence.

## Current State Analysis
- Existing file: `app/api/transform/route.ts` (references non-existent transformationService)
- Rate limiting: Already implemented in `src/lib/rateLimit.ts`
- Supabase helpers: Available in `src/lib/supabase.ts` and `lib/supabase.ts`
- Database types: Defined in `src/types/database.ts`
- Environment: Google Gemini API key available, Vertex AI configuration present

## Task Breakdown

### 1. Create Server-Side Supabase Client Utility
**File**: `lib/supabase-server.ts`
- [ ] Create server-side Supabase client for API routes (uses service role key)
- [ ] Add helper functions for user authentication in API routes
- [ ] Add subscription tier retrieval function
- [ ] Add usage tracking update functions

### 2. Create Google Imagen 3 Integration Service
**File**: `src/services/imagenService.ts`
- [ ] Initialize Google Cloud Vertex AI client
- [ ] Create function to call Imagen 3 API for image transformation
- [ ] Handle base64 image input
- [ ] Handle transformation prompts based on type
- [ ] Return transformed image as base64 or URL
- [ ] Add error handling and retry logic

### 3. Create Transformation Service
**File**: `src/services/transformationService.ts`
- [ ] Define TransformationParams interface
- [ ] Implement `processTransformation` function:
  - Validate user subscription tier
  - Check usage limits (calls checkUsageLimit)
  - Upload source image to Supabase storage
  - Generate transformation prompt based on type and params
  - Call Imagen service for transformation
  - Save result to Supabase storage
  - Create MirrorCard record in database
  - Create Transformation record in database
  - Update user's transformations_today count
  - Return result with URLs and remaining transforms
- [ ] Implement `checkUsageLimit` function:
  - Get user profile and subscription
  - Check transformations_today against tier limits
  - Reset counter if last_transformation_date is not today
  - Return allowed/remaining/limit status
- [ ] Add helper function to generate transformation prompts

### 4. Update Transform API Route
**File**: `app/api/transform/route.ts`
- [ ] Add rate limiting using existing rateLimit.ts
  - IP-based rate limiting
  - User-based rate limiting (if authenticated)
  - Return 429 with proper headers if exceeded
- [ ] Use server-side Supabase client for authentication
- [ ] Validate image input (base64 or URL)
- [ ] Validate transformation parameters
- [ ] Add proper error handling with detailed error codes
- [ ] Add response headers for rate limit status
- [ ] Add logging for monitoring

### 5. Create Image Upload Helper
**File**: `src/lib/imageUpload.ts`
- [ ] Function to convert base64 to Blob
- [ ] Function to upload to Supabase storage buckets
- [ ] Function to generate thumbnails (optional)
- [ ] Handle different image formats (JPEG, PNG, WebP)
- [ ] Add file size validation
- [ ] Add image dimension validation

### 6. Update Environment Configuration
**File**: `.env.local` (check if exists, otherwise create from .env.example)
- [ ] Ensure GOOGLE_CLOUD_PROJECT_ID is set
- [ ] Ensure GOOGLE_CLOUD_LOCATION is set
- [ ] Ensure NEXT_PUBLIC_GEMINI_API_KEY is set
- [ ] Add GOOGLE_APPLICATION_CREDENTIALS path if needed

### 7. Create Transformation Prompt Templates
**File**: `src/lib/transformationPrompts.ts`
- [ ] Create prompt templates for each transformation type:
  - weight_change
  - breast_augmentation
  - breast_reduction
  - glute_enhancement
  - glute_reduction
  - liposuction
  - muscle_enhancement
  - face_symmetry
  - face_contour
- [ ] Function to generate prompts based on params and intensity
- [ ] Add safety filters and disclaimers

### 8. Testing & Validation
- [ ] Test API endpoint with valid authentication
- [ ] Test API endpoint without authentication (should fail)
- [ ] Test rate limiting (exceed limits, verify 429 response)
- [ ] Test with different subscription tiers
- [ ] Test transformation types
- [ ] Test invalid inputs
- [ ] Verify Supabase storage uploads
- [ ] Verify database records created
- [ ] Test usage limit tracking

## Implementation Order
1. Server-Side Supabase Client (prerequisite for everything)
2. Image Upload Helper (needed for transformation service)
3. Transformation Prompt Templates (needed for Imagen service)
4. Google Imagen 3 Integration Service (core AI functionality)
5. Transformation Service (orchestrates everything)
6. Update Transform API Route (final integration)
7. Testing & Validation

## Dependencies
- `@google/generative-ai` (already installed)
- `@google-cloud/aiplatform` (may need to install for Vertex AI)
- `@supabase/ssr` (already installed)
- `@supabase/supabase-js` (already installed)

## Notes
- Use existing rate limit implementation in `src/lib/rateLimit.ts`
- Use existing database types from `src/types/database.ts`
- Use existing Supabase helpers where applicable
- Follow Next.js 14 App Router conventions
- Ensure HIPAA compliance considerations for image storage
- Add proper error logging for debugging
- Consider adding request ID for tracing

## Success Criteria
- [ ] POST /api/transform accepts image and parameters
- [ ] Authenticates user via Supabase
- [ ] Checks subscription tier limits
- [ ] Calls Google Imagen 3 API successfully
- [ ] Saves images to Supabase storage
- [ ] Creates MirrorCard and Transformation records
- [ ] Returns transformation result with URLs
- [ ] Rate limiting works correctly
- [ ] Proper error handling and responses
- [ ] All tests pass
