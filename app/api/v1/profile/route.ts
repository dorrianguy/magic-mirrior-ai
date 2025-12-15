import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              )
            } catch {
              // Server component context
            }
          },
        },
      }
    )

    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (!user || authError) {
      return NextResponse.json(
        {
          error: {
            code: 'unauthorized',
            message: 'Authentication required',
            type: 'auth_error'
          }
        },
        { status: 401 }
      )
    }

    // Fetch user profile
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (profileError) {
      console.error('Profile fetch error:', profileError)
      return NextResponse.json(
        {
          error: {
            code: 'profile_not_found',
            message: 'User profile not found',
            type: 'not_found_error'
          }
        },
        { status: 404 }
      )
    }

    // Fetch subscription details
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single()

    // Calculate usage limits based on tier
    const tier = profile.subscription_tier || 'free'
    const limits: Record<string, { transformations: number; storage: number }> = {
      free: { transformations: 10, storage: 100 },
      basic: { transformations: 50, storage: 1000 },
      pro: { transformations: 200, storage: 10000 },
      clinic: { transformations: 999999, storage: 100000 }
    }

    const tierLimits = limits[tier] || limits.free

    // Build response
    const response = {
      id: profile.id,
      email: profile.email,
      name: profile.name,
      avatar_url: profile.avatar_url,
      body_type: profile.body_type,
      body_shape: profile.body_shape,
      preferred_style: profile.preferred_style,
      measurement_unit: profile.measurement_unit,
      privacy_mode: profile.privacy_mode,
      save_to_cloud: profile.save_to_cloud,
      voice_enabled: profile.voice_enabled,
      subscription_tier: tier,
      subscription: subscription ? {
        plan: subscription.plan,
        status: subscription.status,
        current_period_end: subscription.current_period_end
      } : null,
      usage: {
        transformations_today: profile.transformations_today || 0,
        transformations_remaining: Math.max(0, tierLimits.transformations - (profile.transformations_today || 0)),
        storage_used_mb: 0, // TODO: Calculate from actual storage
        storage_limit_mb: tierLimits.storage
      },
      created_at: profile.created_at
    }

    return NextResponse.json(response)

  } catch (error: any) {
    console.error('Profile fetch error:', error)
    return NextResponse.json(
      {
        error: {
          code: 'internal_error',
          message: error.message || 'An unexpected error occurred',
          type: 'server_error'
        }
      },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    // Get authenticated user
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              )
            } catch {
              // Server component context
            }
          },
        },
      }
    )

    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (!user || authError) {
      return NextResponse.json(
        {
          error: {
            code: 'unauthorized',
            message: 'Authentication required',
            type: 'auth_error'
          }
        },
        { status: 401 }
      )
    }

    // Parse request body
    const body = await request.json()

    // Allowed fields for update
    const allowedFields = [
      'name',
      'body_type',
      'body_shape',
      'preferred_style',
      'measurement_unit',
      'privacy_mode',
      'save_to_cloud',
      'voice_enabled',
      'auto_speak'
    ]

    // Filter update data to only allowed fields
    const updateData: any = {}
    for (const field of allowedFields) {
      if (field in body) {
        updateData[field] = body[field]
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        {
          error: {
            code: 'no_valid_fields',
            message: 'No valid fields provided for update',
            type: 'validation_error'
          }
        },
        { status: 400 }
      )
    }

    // Update profile
    const { data: updatedProfile, error: updateError } = await supabase
      .from('user_profiles')
      .update(updateData)
      .eq('id', user.id)
      .select()
      .single()

    if (updateError) {
      console.error('Profile update error:', updateError)
      return NextResponse.json(
        {
          error: {
            code: 'update_failed',
            message: 'Failed to update profile',
            type: 'server_error'
          }
        },
        { status: 500 }
      )
    }

    // Fetch subscription details
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single()

    // Calculate usage limits based on tier
    const tier = updatedProfile.subscription_tier || 'free'
    const limits: Record<string, { transformations: number; storage: number }> = {
      free: { transformations: 10, storage: 100 },
      basic: { transformations: 50, storage: 1000 },
      pro: { transformations: 200, storage: 10000 },
      clinic: { transformations: 999999, storage: 100000 }
    }

    const tierLimits = limits[tier] || limits.free

    // Build response
    const response = {
      id: updatedProfile.id,
      email: updatedProfile.email,
      name: updatedProfile.name,
      avatar_url: updatedProfile.avatar_url,
      body_type: updatedProfile.body_type,
      body_shape: updatedProfile.body_shape,
      preferred_style: updatedProfile.preferred_style,
      measurement_unit: updatedProfile.measurement_unit,
      privacy_mode: updatedProfile.privacy_mode,
      save_to_cloud: updatedProfile.save_to_cloud,
      voice_enabled: updatedProfile.voice_enabled,
      subscription_tier: tier,
      subscription: subscription ? {
        plan: subscription.plan,
        status: subscription.status,
        current_period_end: subscription.current_period_end
      } : null,
      usage: {
        transformations_today: updatedProfile.transformations_today || 0,
        transformations_remaining: Math.max(0, tierLimits.transformations - (updatedProfile.transformations_today || 0)),
        storage_used_mb: 0,
        storage_limit_mb: tierLimits.storage
      },
      created_at: updatedProfile.created_at
    }

    return NextResponse.json(response)

  } catch (error: any) {
    console.error('Profile update error:', error)
    return NextResponse.json(
      {
        error: {
          code: 'internal_error',
          message: error.message || 'An unexpected error occurred',
          type: 'server_error'
        }
      },
      { status: 500 }
    )
  }
}
