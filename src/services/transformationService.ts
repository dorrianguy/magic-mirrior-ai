// Magic Mirror AI - Transformation Service
// =========================================
// Service layer for handling image transformations via Google Imagen 3

import { createClient } from '@/lib/supabase';
import type { TransformationType } from '../types/database';

// ==========================================
// TYPES
// ==========================================

export interface TransformationParams {
  type: TransformationType;
  intensity: number; // 0-100
  targetRegion?: string;
  additionalParams?: Record<string, any>;
}

export interface TransformationRequest {
  imageBase64: string;
  params: TransformationParams;
  userId: string;
}

export interface TransformationResult {
  success: boolean;
  resultImageUrl?: string;
  cardId?: string;
  error?: string;
  remainingTransforms?: number;
}

// ==========================================
// USAGE LIMIT CHECKING
// ==========================================

export async function checkUsageLimit(userId: string): Promise<{
  allowed: boolean;
  remaining: number;
  limit: number;
  tier: string;
}> {
  const supabase = createClient();

  // Get user profile
  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('subscription_tier, transformations_total, transformations_this_month')
    .eq('id', userId)
    .single();

  if (profileError) {
    console.error('Error fetching profile:', profileError);
    return { allowed: false, remaining: 0, limit: 0, tier: 'free' };
  }

  // Get subscription to check for higher limits
  const { data: subscription } = await supabase
    .from('subscriptions')
    .select('plan, status, transformations_limit')
    .eq('user_id', userId)
    .eq('status', 'active')
    .single();

  const tier = subscription?.plan || profile.subscription_tier || 'free';

  // Free tier: hard cap of 5 total transformations
  if (tier === 'free') {
    const totalUsed = profile.transformations_total || 0;
    const limit = 5;

    return {
      allowed: totalUsed < limit,
      remaining: Math.max(0, limit - totalUsed),
      limit,
      tier,
    };
  }

  // Paid tiers: monthly limits with overage allowed
  const monthlyUsed = profile.transformations_this_month || 0;
  const defaultLimits: Record<string, number> = {
    pro: 300,
    pro_plus: 1000,
    clinic: 2000,
  };

  const limit = subscription?.transformations_limit || defaultLimits[tier] || 300;

  return {
    allowed: true, // Paid users can always transform (overage billing)
    remaining: Math.max(0, limit - monthlyUsed),
    limit,
    tier,
  };
}

// ==========================================
// IMAGE UPLOAD
// ==========================================

export async function uploadImage(
  userId: string,
  imageBase64: string,
  bucket: 'user-uploads' | 'transformation-results' = 'user-uploads'
): Promise<{ url: string | null; error: string | null }> {
  try {
    const supabase = createClient();

    // Convert base64 to blob (browser-compatible)
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    // Convert base64 to binary string
    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const blob = new Blob([bytes], { type: 'image/png' });

    // Generate unique filename
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.png`;
    const filePath = `${userId}/${fileName}`;

    // Upload to Supabase storage
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(filePath, blob, {
        contentType: 'image/png',
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      console.error('Upload error:', error);
      return { url: null, error: error.message };
    }

    // Get public URL
    const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(filePath);

    return { url: urlData.publicUrl, error: null };
  } catch (error: any) {
    console.error('Upload exception:', error);
    return { url: null, error: error.message };
  }
}

// ==========================================
// TRANSFORMATION GENERATION (IMAGEN 3)
// ==========================================

export async function generateTransformation(
  imageBase64: string,
  params: TransformationParams
): Promise<{ imageUrl: string | null; error: string | null }> {
  try {
    // Build transformation prompt based on type
    const prompt = buildTransformationPrompt(params);

    // Call Google Imagen 3 via Gemini API
    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
      return { imageUrl: null, error: 'API key not configured' };
    }

    // For now, we'll use a placeholder approach since Imagen 3 requires Vertex AI
    // In production, this would call the Vertex AI Imagen endpoint
    console.log('Transformation request:', { prompt, params });

    // TODO: Implement actual Imagen 3 call via Vertex AI
    // For now, return the original image with a timestamp to simulate processing
    const simulatedResult = imageBase64;

    return { imageUrl: simulatedResult, error: null };
  } catch (error: any) {
    console.error('Transformation error:', error);
    return { imageUrl: null, error: error.message };
  }
}

function buildTransformationPrompt(params: TransformationParams): string {
  const { type, intensity } = params;

  const prompts: Record<TransformationType, string> = {
    weight_change: `Visualize ${intensity > 50 ? 'weight gain' : 'weight loss'} with ${intensity}% intensity. Maintain realistic proportions and natural body structure.`,
    breast_augmentation: `Show breast augmentation with ${intensity}% size increase. Natural, realistic proportions with appropriate shading and anatomy.`,
    breast_reduction: `Visualize breast reduction with ${intensity}% size decrease. Maintain natural proportions and realistic appearance.`,
    glute_enhancement: `Display glute enhancement with ${intensity}% increase. Natural muscle shape, realistic curves, proportional to body.`,
    glute_reduction: `Show glute reduction with ${intensity}% decrease while maintaining natural body proportions.`,
    liposuction: `Visualize body contouring/liposuction in ${params.targetRegion || 'selected areas'} with ${intensity}% intensity. Smooth, natural results.`,
    muscle_enhancement: `Show muscle definition enhancement with ${intensity}% intensity. Natural athletic appearance with realistic muscle structure.`,
    tattoo_removal: `Remove tattoo from specified area with ${intensity}% completion. Blend naturally with surrounding skin.`,
    tattoo_addition: `Add tattoo design to specified area with ${intensity}% opacity. Realistic skin texture and ink appearance.`,
    body_zone_adjustment: `Adjust ${params.targetRegion || 'target zone'} with ${intensity}% intensity. Maintain realistic proportions.`,
    inspiration_match: `Transform body proportions to match reference with ${intensity}% blending. Natural, realistic results.`,
    face_symmetry: `Enhance facial symmetry with ${intensity}% intensity. Maintain natural features and realistic appearance.`,
    face_contour: `Visualize facial contouring with ${intensity}% intensity. Natural results, realistic proportions.`,
  };

  return prompts[type] || 'Transform image according to user specifications while maintaining realism.';
}

// ==========================================
// SAVE TRANSFORMATION CARD
// ==========================================

export async function saveTransformationCard(
  userId: string,
  sourceImageUrl: string,
  resultImageUrl: string,
  params: TransformationParams
): Promise<{ cardId: string | null; error: string | null }> {
  try {
    const supabase = createClient();

    // Create transformation summary
    const transformationSummary = {
      type: params.type,
      intensity: params.intensity,
      targetRegion: params.targetRegion,
      timestamp: new Date().toISOString(),
    };

    // Insert mirror card
    const { data: card, error: cardError } = await supabase
      .from('mirror_cards')
      .insert({
        user_id: userId,
        source_image_url: sourceImageUrl,
        result_image_url: resultImageUrl,
        transformation_summary: transformationSummary,
        favorite: false,
        shared: false,
      })
      .select()
      .single();

    if (cardError) {
      console.error('Card save error:', cardError);
      return { cardId: null, error: cardError.message };
    }

    // Insert transformation record
    const { error: transformError } = await supabase
      .from('transformations')
      .insert({
        user_id: userId,
        card_id: card.id,
        type: params.type,
        params: params.additionalParams || {},
        intensity: params.intensity,
        target_region: params.targetRegion,
        order_index: 0,
      });

    if (transformError) {
      console.error('Transformation record error:', transformError);
      // Don't fail if transformation record fails, card is already saved
    }

    return { cardId: card.id, error: null };
  } catch (error: any) {
    console.error('Save card exception:', error);
    return { cardId: null, error: error.message };
  }
}

// ==========================================
// INCREMENT USAGE COUNTER
// ==========================================

export async function incrementUsageCounter(userId: string): Promise<void> {
  const supabase = createClient();

  // Use the database function for atomic increment
  const { error } = await supabase.rpc('use_transformation', {
    user_uuid: userId,
  });

  if (error) {
    console.error('Error incrementing usage:', error);
    // Fallback: manual update
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('subscription_tier, transformations_total, transformations_this_month')
      .eq('id', userId)
      .single();

    if (profile) {
      const updates: any = {
        transformations_total: (profile.transformations_total || 0) + 1,
        last_transformation_date: new Date().toISOString(),
      };

      // Only increment monthly counter for paid tiers
      if (profile.subscription_tier !== 'free') {
        updates.transformations_this_month = (profile.transformations_this_month || 0) + 1;
      }

      await supabase
        .from('user_profiles')
        .update(updates)
        .eq('id', userId);
    }
  }
}

// ==========================================
// COMPLETE TRANSFORMATION FLOW
// ==========================================

export async function processTransformation(
  request: TransformationRequest
): Promise<TransformationResult> {
  try {
    // 1. Check usage limits
    const usage = await checkUsageLimit(request.userId);
    if (!usage.allowed) {
      return {
        success: false,
        error: `Daily limit reached. You have ${usage.remaining} transformations remaining.`,
        remainingTransforms: usage.remaining,
      };
    }

    // 2. Upload source image
    const { url: sourceUrl, error: uploadError } = await uploadImage(
      request.userId,
      request.imageBase64,
      'user-uploads'
    );

    if (uploadError || !sourceUrl) {
      return {
        success: false,
        error: uploadError || 'Failed to upload image',
        remainingTransforms: usage.remaining,
      };
    }

    // 3. Generate transformation
    const { imageUrl: transformedBase64, error: transformError } = await generateTransformation(
      request.imageBase64,
      request.params
    );

    if (transformError || !transformedBase64) {
      return {
        success: false,
        error: transformError || 'Failed to generate transformation',
        remainingTransforms: usage.remaining,
      };
    }

    // 4. Upload result image
    const { url: resultUrl, error: resultUploadError } = await uploadImage(
      request.userId,
      transformedBase64,
      'transformation-results'
    );

    if (resultUploadError || !resultUrl) {
      return {
        success: false,
        error: resultUploadError || 'Failed to upload result',
        remainingTransforms: usage.remaining,
      };
    }

    // 5. Save transformation card
    const { cardId, error: saveError } = await saveTransformationCard(
      request.userId,
      sourceUrl,
      resultUrl,
      request.params
    );

    if (saveError || !cardId) {
      return {
        success: false,
        error: saveError || 'Failed to save transformation',
        remainingTransforms: usage.remaining,
      };
    }

    // 6. Increment usage counter
    await incrementUsageCounter(request.userId);

    // 7. Return success
    return {
      success: true,
      resultImageUrl: resultUrl,
      cardId,
      remainingTransforms: usage.remaining - 1,
    };
  } catch (error: any) {
    console.error('Process transformation exception:', error);
    return {
      success: false,
      error: error.message || 'An unexpected error occurred',
    };
  }
}
