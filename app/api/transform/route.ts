// Magic Mirror AI - Transformation API Route
// ==========================================
// Handles transformation requests and integrates with Google Imagen 3

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase';
import {
  processTransformation,
  checkUsageLimit,
} from '@/src/services/transformationService';
import type { TransformationParams } from '@/src/services/transformationService';
import {
  checkRateLimit,
  getClientIP,
  createRateLimitResponse,
  addRateLimitHeaders,
} from '@/src/lib/rateLimit';
import {
  checkAbuse,
  recordViolation,
} from '@/src/lib/abuseDetection';
import type { SubscriptionTier } from '@/src/types/database';

// ==========================================
// POST /api/transform
// ==========================================

export async function POST(request: NextRequest) {
  try {
    // Get client IP for rate limiting
    const clientIP = getClientIP(request);

    // Check for abuse (bans, suspicious patterns)
    const abuseCheck = checkAbuse(clientIP, '/api/transform', 'ip');
    if (!abuseCheck.allowed) {
      return NextResponse.json(
        {
          error: abuseCheck.reason,
          success: false,
          banUntil: abuseCheck.banUntil?.toISOString(),
        },
        { status: 403 }
      );
    }

    // Get authenticated user
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      recordViolation(clientIP, 'authentication_abuse', '/api/transform', 'medium', 'ip');
      return NextResponse.json(
        { error: 'Unauthorized', success: false },
        { status: 401 }
      );
    }

    // Get user's subscription tier for rate limiting
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('subscription_tier')
      .eq('id', user.id)
      .single();

    const tier: SubscriptionTier = profile?.subscription_tier || 'free';

    // Check rate limit (IP-based)
    const ipRateLimit = checkRateLimit(clientIP, '/api/transform', tier, 'ip');
    if (!ipRateLimit.allowed) {
      recordViolation(clientIP, 'rate_limit_exceeded', '/api/transform', 'high', 'ip');
      return createRateLimitResponse(ipRateLimit);
    }

    // Check rate limit (User-based)
    const userRateLimit = checkRateLimit(user.id, '/api/transform', tier, 'user');
    if (!userRateLimit.allowed) {
      recordViolation(user.id, 'rate_limit_exceeded', '/api/transform', 'high', 'user');
      return createRateLimitResponse(userRateLimit);
    }

    // Parse request body
    const body = await request.json();
    const { imageBase64, params } = body;

    // Validate input
    if (!imageBase64) {
      recordViolation(user.id, 'invalid_requests', '/api/transform', 'low', 'user');
      return NextResponse.json(
        { error: 'Image is required', success: false },
        { status: 400 }
      );
    }

    if (!params || !params.type) {
      recordViolation(user.id, 'invalid_requests', '/api/transform', 'low', 'user');
      return NextResponse.json(
        { error: 'Transformation parameters are required', success: false },
        { status: 400 }
      );
    }

    // Validate intensity
    const intensity = params.intensity ?? 50;
    if (intensity < 0 || intensity > 100) {
      recordViolation(user.id, 'invalid_requests', '/api/transform', 'low', 'user');
      return NextResponse.json(
        { error: 'Intensity must be between 0 and 100', success: false },
        { status: 400 }
      );
    }

    // Process transformation
    const result = await processTransformation({
      imageBase64,
      params: {
        type: params.type,
        intensity,
        targetRegion: params.targetRegion,
        additionalParams: params.additionalParams,
      } as TransformationParams,
      userId: user.id,
    });

    // Return result with rate limit headers
    if (result.success) {
      const response = NextResponse.json(
        {
          success: true,
          resultImageUrl: result.resultImageUrl,
          cardId: result.cardId,
          remainingTransforms: result.remainingTransforms,
        },
        { status: 200 }
      );
      return addRateLimitHeaders(response, userRateLimit);
    } else {
      // Record resource abuse if limit exceeded
      if (result.error?.includes('limit')) {
        recordViolation(user.id, 'resource_abuse', '/api/transform', 'medium', 'user');
      }

      const response = NextResponse.json(
        {
          success: false,
          error: result.error,
          remainingTransforms: result.remainingTransforms,
        },
        { status: result.error?.includes('limit') ? 429 : 500 }
      );
      return addRateLimitHeaders(response, userRateLimit);
    }
  } catch (error: any) {
    console.error('Transform API error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error', success: false },
      { status: 500 }
    );
  }
}

// ==========================================
// GET /api/transform/usage
// ==========================================

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized', success: false },
        { status: 401 }
      );
    }

    // Check usage limits
    const usage = await checkUsageLimit(user.id);

    return NextResponse.json(
      {
        success: true,
        ...usage,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Usage check API error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error', success: false },
      { status: 500 }
    );
  }
}
