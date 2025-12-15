import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

// Valid transformation types
const TRANSFORMATION_TYPES = [
  'weight_change',
  'breast_augmentation',
  'breast_reduction',
  'glute_enhancement',
  'glute_reduction',
  'liposuction',
  'muscle_enhancement',
  'tattoo_removal',
  'tattoo_addition',
  'body_zone_adjustment',
  'inspiration_match',
  'face_symmetry',
  'face_contour'
] as const

type TransformationType = typeof TRANSFORMATION_TYPES[number]

// Rate limit tiers
const DAILY_LIMITS: Record<string, number> = {
  free: 10,
  basic: 50,
  pro: 200,
  clinic: 999999 // Unlimited
}

async function checkRateLimit(
  supabase: any,
  userId: string,
  tier: string
): Promise<{ allowed: boolean; remaining: number; resetTime?: number }> {
  // Get user's transformation count for today
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('transformations_today, last_transformation_date')
    .eq('id', userId)
    .single()

  const today = new Date().toISOString().split('T')[0]
  const lastTransformDate = profile?.last_transformation_date?.split('T')[0]

  let transformationsToday = profile?.transformations_today || 0

  // Reset counter if it's a new day
  if (lastTransformDate !== today) {
    transformationsToday = 0
  }

  const limit = DAILY_LIMITS[tier] || DAILY_LIMITS.free
  const remaining = Math.max(0, limit - transformationsToday)

  // Calculate reset time (midnight UTC)
  const tomorrow = new Date()
  tomorrow.setUTCHours(24, 0, 0, 0)
  const resetTime = Math.floor(tomorrow.getTime() / 1000)

  return {
    allowed: transformationsToday < limit,
    remaining,
    resetTime
  }
}

export async function POST(request: NextRequest) {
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

    // Get user profile for rate limiting
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('subscription_tier')
      .eq('id', user.id)
      .single()

    const tier = profile?.subscription_tier || 'free'

    // Check rate limit
    const rateLimit = await checkRateLimit(supabase, user.id, tier)

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: {
            code: 'rate_limit_exceeded',
            message: `Daily transformation limit reached. Upgrade to Pro for more.`,
            type: 'rate_limit_error',
            retry_after: rateLimit.resetTime ? rateLimit.resetTime - Math.floor(Date.now() / 1000) : 86400,
            upgrade_url: '/pricing'
          }
        },
        {
          status: 429,
          headers: {
            'X-RateLimit-Limit': String(DAILY_LIMITS[tier]),
            'X-RateLimit-Remaining': String(rateLimit.remaining),
            'X-RateLimit-Reset': String(rateLimit.resetTime),
            'X-RateLimit-Tier': tier
          }
        }
      )
    }

    // Parse request body
    const body = await request.json()
    const { image_id, type, params, intensity = 0.7, save_to_card = true, card_id = null } = body

    // Validate required fields
    if (!image_id) {
      return NextResponse.json(
        {
          error: {
            code: 'missing_image_id',
            message: 'image_id is required',
            type: 'validation_error',
            param: 'image_id'
          }
        },
        { status: 400 }
      )
    }

    if (!type) {
      return NextResponse.json(
        {
          error: {
            code: 'missing_type',
            message: 'type is required',
            type: 'validation_error',
            param: 'type'
          }
        },
        { status: 400 }
      )
    }

    // Validate transformation type
    if (!TRANSFORMATION_TYPES.includes(type as TransformationType)) {
      return NextResponse.json(
        {
          error: {
            code: 'invalid_transformation_type',
            message: `type must be one of: ${TRANSFORMATION_TYPES.join(', ')}`,
            type: 'validation_error',
            param: 'type'
          }
        },
        { status: 400 }
      )
    }

    if (!params) {
      return NextResponse.json(
        {
          error: {
            code: 'missing_params',
            message: 'params is required',
            type: 'validation_error',
            param: 'params'
          }
        },
        { status: 400 }
      )
    }

    // Validate intensity
    if (intensity < 0 || intensity > 1) {
      return NextResponse.json(
        {
          error: {
            code: 'invalid_intensity',
            message: 'intensity must be between 0.0 and 1.0',
            type: 'validation_error',
            param: 'intensity'
          }
        },
        { status: 400 }
      )
    }

    // Generate transformation ID
    const transformationId = `trans_${Date.now()}_${Math.random().toString(36).substring(7)}`

    // Create transformation record
    const { data: transformation, error: dbError } = await supabase
      .from('transformations')
      .insert({
        id: transformationId,
        user_id: user.id,
        card_id: card_id,
        type: type,
        params: params,
        intensity: intensity,
        created_at: new Date().toISOString()
      })
      .select()
      .single()

    if (dbError) {
      console.error('Database error:', dbError)
      return NextResponse.json(
        {
          error: {
            code: 'database_error',
            message: 'Failed to create transformation record',
            type: 'server_error'
          }
        },
        { status: 500 }
      )
    }

    // Update user's transformation count
    const today = new Date().toISOString().split('T')[0]
    await supabase
      .from('user_profiles')
      .update({
        transformations_today: 1,
        last_transformation_date: today
      })
      .eq('id', user.id)

    // TODO: Queue transformation job to background worker
    // For now, return processing status
    // In production, this would trigger:
    // 1. Fetch source image from storage
    // 2. Call Google Imagen 3 API with transformation params
    // 3. Store result image
    // 4. Update transformation record with result_image_url
    // 5. Create/update mirror card if save_to_card = true

    const estimatedCompletionTime = 45 // seconds

    return NextResponse.json(
      {
        id: transformationId,
        status: 'processing',
        image_id: image_id,
        type: type,
        params: params,
        intensity: intensity,
        estimated_completion_time: estimatedCompletionTime,
        created_at: transformation.created_at,
        webhook_url: null,
        poll_url: `/api/v1/transformations/${transformationId}`
      },
      {
        status: 202,
        headers: {
          'X-RateLimit-Limit': String(DAILY_LIMITS[tier]),
          'X-RateLimit-Remaining': String(rateLimit.remaining - 1),
          'X-RateLimit-Reset': String(rateLimit.resetTime),
          'X-RateLimit-Tier': tier
        }
      }
    )

  } catch (error: any) {
    console.error('Transformation creation error:', error)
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

    // Parse query parameters
    const { searchParams } = new URL(request.url)
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100)
    const offset = parseInt(searchParams.get('offset') || '0')
    const status = searchParams.get('status')
    const type = searchParams.get('type')
    const createdAfter = searchParams.get('created_after')
    const createdBefore = searchParams.get('created_before')

    // Build query
    let query = supabase
      .from('transformations')
      .select('*', { count: 'exact' })
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    // Apply filters
    if (type) {
      query = query.eq('type', type)
    }

    if (createdAfter) {
      query = query.gte('created_at', createdAfter)
    }

    if (createdBefore) {
      query = query.lte('created_at', createdBefore)
    }

    const { data: transformations, error: dbError, count } = await query

    if (dbError) {
      console.error('Database error:', dbError)
      return NextResponse.json(
        {
          error: {
            code: 'database_error',
            message: 'Failed to fetch transformations',
            type: 'server_error'
          }
        },
        { status: 500 }
      )
    }

    return NextResponse.json({
      data: transformations,
      pagination: {
        total: count || 0,
        limit,
        offset,
        has_more: (offset + limit) < (count || 0)
      }
    })

  } catch (error: any) {
    console.error('Transformations list error:', error)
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
