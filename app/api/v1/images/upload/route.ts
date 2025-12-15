import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

// Max file size: 10MB
const MAX_FILE_SIZE = 10 * 1024 * 1024
const ALLOWED_FORMATS = ['image/jpeg', 'image/png', 'image/webp']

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

    // Parse multipart form data
    const formData = await request.formData()
    const file = formData.get('image') as File
    const angle = formData.get('angle') as string || 'front'
    const cardId = formData.get('card_id') as string || null
    const metadataStr = formData.get('metadata') as string || '{}'

    if (!file) {
      return NextResponse.json(
        {
          error: {
            code: 'missing_image',
            message: 'Image file is required',
            type: 'validation_error',
            param: 'image'
          }
        },
        { status: 400 }
      )
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          error: {
            code: 'file_too_large',
            message: `File size must not exceed ${MAX_FILE_SIZE / 1024 / 1024}MB`,
            type: 'validation_error',
            param: 'image'
          }
        },
        { status: 413 }
      )
    }

    // Validate file format
    if (!ALLOWED_FORMATS.includes(file.type)) {
      return NextResponse.json(
        {
          error: {
            code: 'invalid_image_format',
            message: 'Image must be JPEG, PNG, or WebP format',
            type: 'validation_error',
            param: 'image'
          }
        },
        { status: 400 }
      )
    }

    // Validate angle
    const validAngles = ['front', 'left', 'right', 'back']
    if (!validAngles.includes(angle)) {
      return NextResponse.json(
        {
          error: {
            code: 'invalid_angle',
            message: `Angle must be one of: ${validAngles.join(', ')}`,
            type: 'validation_error',
            param: 'angle'
          }
        },
        { status: 400 }
      )
    }

    // Generate unique filename
    const timestamp = Date.now()
    const fileExt = file.name.split('.').pop()
    const fileName = `${user.id}/${timestamp}_${angle}.${fileExt}`
    const thumbnailName = `${user.id}/thumb_${timestamp}_${angle}.${fileExt}`

    // Convert File to Buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('images')
      .upload(fileName, buffer, {
        contentType: file.type,
        cacheControl: '3600',
        upsert: false
      })

    if (uploadError) {
      console.error('Upload error:', uploadError)
      return NextResponse.json(
        {
          error: {
            code: 'upload_failed',
            message: 'Failed to upload image',
            type: 'server_error'
          }
        },
        { status: 500 }
      )
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('images')
      .getPublicUrl(fileName)

    // TODO: Generate thumbnail (resize to 300x400)
    // For now, use the same URL as placeholder
    const thumbnailUrl = publicUrl

    // TODO: Detect body pose using TensorFlow.js or external service
    // For now, assume body is detected
    const bodyDetected = true
    const poseLandmarks = {
      shoulder_width_px: 0,
      hip_width_px: 0,
      confidence: 0.0
    }

    // Parse metadata
    let metadata = {}
    try {
      metadata = JSON.parse(metadataStr)
    } catch {
      // Invalid JSON, use empty object
    }

    // Create image record in database
    const imageRecord = {
      id: `img_${timestamp}`,
      user_id: user.id,
      url: publicUrl,
      thumbnail_url: thumbnailUrl,
      angle,
      card_id: cardId,
      file_size: file.size,
      format: file.type.split('/')[1],
      metadata,
      created_at: new Date().toISOString()
    }

    // TODO: Save to database (would need an 'images' table)
    // For now, return the response

    return NextResponse.json(
      {
        id: imageRecord.id,
        url: publicUrl,
        thumbnail_url: thumbnailUrl,
        angle,
        width: 0, // Would get from image processing
        height: 0, // Would get from image processing
        format: file.type.split('/')[1],
        size_bytes: file.size,
        body_detected: bodyDetected,
        pose_landmarks: poseLandmarks,
        created_at: imageRecord.created_at
      },
      { status: 201 }
    )

  } catch (error: any) {
    console.error('Image upload error:', error)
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
