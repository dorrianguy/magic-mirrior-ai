# Magic Mirror AI - Transformation Flow Quick Start

## Files Created

### Core Service Layer
**File:** `c:\Users\chad420\Downloads\magic-mirror-ai\src\services\transformationService.ts`
- Complete transformation processing pipeline
- Usage limit management (Free: 5 total, Pro: 300/month, Pro+: 1000/month, Clinic: 2000/month)
- Image upload to Supabase storage
- Google Imagen 3 integration (placeholder ready)
- Database persistence

### API Endpoint
**File:** `c:\Users\chad420\Downloads\magic-mirror-ai\app\api\transform\route.ts`
- `POST /api/transform` - Process transformation
- `GET /api/transform/usage` - Check usage limits
- Full authentication and validation

### Main UI
**File:** `c:\Users\chad420\Downloads\magic-mirror-ai\app\transform\page.tsx`
- Drag-and-drop image upload
- Camera capture with live preview
- 6 transformation type options
- Intensity slider (0-100)
- Before/after comparison view
- Complete error handling

## Usage Limits

### Free Tier
- **5 total transformations** (lifetime cap)
- No overage billing
- Upgrade required after limit

### Paid Tiers
- **Pro:** 300 transformations/month
- **Pro Plus:** 1,000 transformations/month
- **Clinic:** 2,000 transformations/month
- Overage allowed with additional billing

## Quick Test

1. **Start the dev server:**
   ```bash
   npm run dev
   ```

2. **Navigate to transformation page:**
   - Login at `http://localhost:3000/login`
   - Go to `http://localhost:3000/transform`

3. **Test the flow:**
   - Upload an image or use camera
   - Select transformation type
   - Adjust intensity
   - Click "Generate Transformation"

## Environment Variables Required

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_GEMINI_API_KEY=your-gemini-key
```

## Database Setup

Ensure migration `001_magic_mirror_schema.sql` is applied in Supabase.

**Required Tables:**
- `user_profiles` (with transformations_total, transformations_this_month)
- `mirror_cards` (transformation results)
- `transformations` (transformation records)
- `subscriptions` (plan management)

**Required Functions:**
- `use_transformation(user_uuid)` - Atomic usage increment
- `check_transformation_limit(user_uuid)` - Limit checking

**Required Storage Buckets:**
- `user-uploads` (private)
- `transformation-results` (private)

## Next Steps: Imagen 3 Integration

The transformation service currently uses a placeholder. To integrate Google Imagen 3:

1. **Enable Vertex AI in GCP:**
   - Go to Google Cloud Console
   - Enable Vertex AI API
   - Create service account with permissions

2. **Install SDK:**
   ```bash
   npm install @google-cloud/aiplatform
   ```

3. **Update `generateTransformation()` in transformationService.ts:**
   ```typescript
   import { ImageGenerationClient } from '@google-cloud/aiplatform';

   const client = new ImageGenerationClient({
     projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
     location: process.env.GOOGLE_CLOUD_LOCATION,
   });

   const [response] = await client.editImage({
     model: 'imagegeneration@006',
     prompt: buildTransformationPrompt(params),
     image: { imageBytes: imageBase64 },
     numberOfImages: 1,
   });

   return { imageUrl: response.predictions[0].bytesBase64Encoded, error: null };
   ```

4. **Add environment variables:**
   ```env
   GOOGLE_CLOUD_PROJECT_ID=your-project-id
   GOOGLE_CLOUD_LOCATION=us-central1
   ```

## Transformation Types

1. **weight_change** - Weight loss/gain visualization
2. **breast_augmentation** - Breast size increase
3. **breast_reduction** - Breast size decrease
4. **glute_enhancement** - Glute/BBL enhancement
5. **glute_reduction** - Glute reduction
6. **liposuction** - Body contouring/sculpting
7. **muscle_enhancement** - Muscle definition
8. **tattoo_removal** - Tattoo removal simulation
9. **tattoo_addition** - Tattoo placement preview
10. **body_zone_adjustment** - Targeted area adjustments
11. **inspiration_match** - Match reference body
12. **face_symmetry** - Facial symmetry enhancement
13. **face_contour** - Facial contouring

## API Examples

### Generate Transformation
```bash
curl -X POST http://localhost:3000/api/transform \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "imageBase64": "data:image/png;base64,...",
    "params": {
      "type": "weight_change",
      "intensity": 50
    }
  }'
```

### Check Usage
```bash
curl http://localhost:3000/api/transform/usage \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Troubleshooting

### "Unauthorized" error
- Ensure user is logged in
- Check Supabase auth token is valid

### "Upload failed" error
- Verify storage buckets exist in Supabase
- Check bucket RLS policies allow user uploads

### "Daily limit reached" error
- Free tier has 5 total transformation cap
- Direct user to upgrade page

### Camera not working
- Check browser permissions for camera access
- Ensure HTTPS in production (camera requires secure context)

## Performance Tips

1. **Image Optimization:**
   - Consider resizing images client-side before upload
   - Compress to reduce upload time

2. **Caching:**
   - Cache usage info to reduce API calls
   - Implement optimistic UI updates

3. **Error Recovery:**
   - Add retry logic for network failures
   - Implement upload progress indicators

## Support

For issues or questions:
- Check implementation docs: `tasks/transformation-flow-implementation.md`
- Review database schema: `supabase/migrations/001_magic_mirror_schema.sql`
- Test with browser DevTools Network tab to debug API calls
