import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const transformationId = params.id

    // Fetch transformation
    const { data: transformation, error: dbError } = await supabase
      .from('transformations')
      .select('*')
      .eq('id', transformationId)
      .eq('user_id', user.id)
      .single()

    if (dbError || !transformation) {
      return NextResponse.json(
        {
          error: {
            code: 'transformation_not_found',
            message: 'Transformation not found',
            type: 'not_found_error'
          }
        },
        { status: 404 }
      )
    }

    // TODO: In production, check actual processing status from job queue
    // For now, simulate status based on creation time
    const createdAt = new Date(transformation.created_at).getTime()
    const now = Date.now()
    const elapsedSeconds = (now - createdAt) / 1000

    // Simulate processing time (45 seconds)
    const isCompleted = elapsedSeconds > 45
    const status = isCompleted ? 'completed' : 'processing'

    let response: any = {
      id: transformation.id,
      status,
      image_id: transformation.card_id, // Would be source_image_id in production
      type: transformation.type,
      params: transformation.params,
      intensity: transformation.intensity,
      created_at: transformation.created_at
    }

    if (isCompleted) {
      // TODO: Fetch actual result_image_url from database
      // For now, return placeholder
      response = {
        ...response,
        result_image_url: 'https://placeholder.supabase.co/result.jpg',
        thumbnail_url: 'https://placeholder.supabase.co/thumb_result.jpg',
        processing_time_ms: 42000,
        card_id: transformation.card_id,
        completed_at: new Date(createdAt + 45000).toISOString()
      }
    } else {
      response.estimated_completion_time = Math.max(1, 45 - Math.floor(elapsedSeconds))
    }

    return NextResponse.json(response)

  } catch (error: any) {
    console.error('Transformation fetch error:', error)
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
