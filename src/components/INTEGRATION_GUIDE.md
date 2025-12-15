# LightingLens Integration Guide

## Quick Start

### Step 1: Import the Component

```tsx
import LightingLens from '@/src/components/LightingLens'
// or if you're in the app directory:
import LightingLens from '@/components/LightingLens'
```

### Step 2: Add to Your Page

```tsx
export default function TransformPage() {
  return (
    <div className="container">
      <LightingLens
        baseImageUrl="/transformations/user-123.jpg"
        onLightingChange={(preset, config) => {
          console.log('Lighting changed:', preset, config)
        }}
      />
    </div>
  )
}
```

## Common Integration Scenarios

### Scenario 1: Single Transformation View

Use the component to let users preview their transformation under different lighting:

```tsx
'use client'

import { useState } from 'react'
import LightingLens from '@/components/LightingLens'

export default function TransformationViewer() {
  const [transformImage, setTransformImage] = useState('/uploads/transform-1.jpg')

  return (
    <div className="max-w-7xl mx-auto p-8">
      <h1 className="text-3xl font-bold text-white mb-8">
        Your Transformation Preview
      </h1>

      <LightingLens
        baseImageUrl={transformImage}
        onLightingChange={(preset, config) => {
          // Optional: Send analytics
          console.log('User selected:', preset)
        }}
      />
    </div>
  )
}
```

### Scenario 2: Multi-Step Transformation Flow

Integrate with a wizard/stepper component:

```tsx
'use client'

import { useState } from 'react'
import LightingLens from '@/components/LightingLens'
import type { LightingPreset, LightingConfig } from '@/types/features'

export default function TransformationWizard() {
  const [step, setStep] = useState(1)
  const [selectedLighting, setSelectedLighting] = useState<{
    preset: LightingPreset
    config: LightingConfig
  } | null>(null)

  return (
    <div className="wizard">
      {/* Step 1: Upload photo */}
      {step === 1 && <PhotoUpload onNext={() => setStep(2)} />}

      {/* Step 2: Choose transformation type */}
      {step === 2 && <TransformationType onNext={() => setStep(3)} />}

      {/* Step 3: Lighting preview */}
      {step === 3 && (
        <div>
          <h2>Preview Under Different Lighting</h2>
          <LightingLens
            baseImageUrl="/temp/user-upload.jpg"
            onLightingChange={(preset, config) => {
              setSelectedLighting({ preset, config })
            }}
          />
          <button onClick={() => setStep(4)}>
            Continue to Final Preview
          </button>
        </div>
      )}

      {/* Step 4: Final confirmation */}
      {step === 4 && <FinalPreview lighting={selectedLighting} />}
    </div>
  )
}
```

### Scenario 3: AI-Powered Transformation

Send lighting config to your AI service:

```tsx
'use client'

import { useState } from 'react'
import LightingLens from '@/components/LightingLens'

export default function AITransformPage() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const handleLightingChange = async (preset, config) => {
    setLoading(true)

    try {
      // Send to your AI endpoint
      const response = await fetch('/api/ai/transform', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'user-123',
          baseImage: '/uploads/user-photo.jpg',
          transformation: {
            type: 'rhinoplasty',
            intensity: 50
          },
          lighting: {
            preset: preset,
            temperature: config.colorTemperature,
            intensity: config.intensity,
            direction: config.direction
          }
        })
      })

      const data = await response.json()
      setResult(data)
    } catch (error) {
      console.error('Transformation failed:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container">
      <LightingLens
        baseImageUrl="/uploads/user-photo.jpg"
        onLightingChange={handleLightingChange}
      />

      {loading && <LoadingSpinner />}
      {result && <ResultDisplay data={result} />}
    </div>
  )
}
```

### Scenario 4: Comparison Mode for Decision Making

Help users make informed decisions:

```tsx
export default function BeforeAfterComparison() {
  return (
    <div className="grid lg:grid-cols-2 gap-8">
      {/* Original */}
      <div className="glass-card p-6">
        <h3 className="text-xl font-bold text-white mb-4">Current</h3>
        <img src="/uploads/before.jpg" alt="Before" />
      </div>

      {/* Transformation with lighting options */}
      <div className="glass-card p-6">
        <h3 className="text-xl font-bold text-white mb-4">
          After (See Under Different Lighting)
        </h3>
        <LightingLens
          baseImageUrl="/uploads/after.jpg"
          onLightingChange={(preset, config) => {
            console.log('Viewing transformation under:', preset)
          }}
        />
      </div>
    </div>
  )
}
```

## API Integration Examples

### Example 1: Claude API for Transformation

```typescript
// app/api/ai/transform/route.ts
import Anthropic from '@anthropic-ai/sdk'

export async function POST(request: Request) {
  const { baseImage, transformation, lighting } = await request.json()

  const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY!
  })

  const prompt = `
    Apply a ${transformation.type} transformation to this image.
    Intensity: ${transformation.intensity}%

    Lighting conditions:
    - Preset: ${lighting.preset}
    - Color temperature: ${lighting.temperature}K
    - Direction: ${lighting.direction}
    - Intensity: ${lighting.intensity}%

    Return a realistic preview under these lighting conditions.
  `

  // Call Claude API with vision capabilities
  const message = await anthropic.messages.create({
    model: 'claude-3-5-sonnet-20241022',
    max_tokens: 1024,
    messages: [{
      role: 'user',
      content: [
        {
          type: 'image',
          source: {
            type: 'base64',
            media_type: 'image/jpeg',
            data: baseImage
          }
        },
        {
          type: 'text',
          text: prompt
        }
      ]
    }]
  })

  return Response.json({
    success: true,
    transformedImage: '...',  // Process response
    analysis: message.content
  })
}
```

### Example 2: Google Gemini Integration

```typescript
// app/api/ai/gemini-transform/route.ts
import { GoogleGenerativeAI } from '@google/generative-ai'

export async function POST(request: Request) {
  const { baseImage, lighting } = await request.json()

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)
  const model = genAI.getGenerativeModel({ model: 'gemini-pro-vision' })

  const prompt = `
    Analyze this image under ${lighting.preset} lighting conditions.
    Color temperature: ${lighting.temperature}K

    Describe how the transformation would appear under these conditions.
  `

  const result = await model.generateContent([prompt, baseImage])
  const response = await result.response
  const text = response.text()

  return Response.json({
    analysis: text,
    lightingContext: lighting
  })
}
```

## State Management

### Using React Context

```tsx
// contexts/TransformContext.tsx
import { createContext, useContext, useState } from 'react'
import type { LightingPreset, LightingConfig } from '@/types/features'

interface TransformContextType {
  lighting: { preset: LightingPreset; config: LightingConfig } | null
  setLighting: (preset: LightingPreset, config: LightingConfig) => void
}

const TransformContext = createContext<TransformContextType | undefined>(undefined)

export function TransformProvider({ children }: { children: React.ReactNode }) {
  const [lighting, setLighting] = useState<{
    preset: LightingPreset
    config: LightingConfig
  } | null>(null)

  return (
    <TransformContext.Provider value={{ lighting, setLighting }}>
      {children}
    </TransformContext.Provider>
  )
}

export function useTransform() {
  const context = useContext(TransformContext)
  if (!context) throw new Error('useTransform must be used within TransformProvider')
  return context
}

// Usage:
function MyPage() {
  const { setLighting } = useTransform()

  return (
    <LightingLens
      onLightingChange={(preset, config) => setLighting(preset, config)}
    />
  )
}
```

### Using Zustand

```typescript
// store/transform.ts
import { create } from 'zustand'
import type { LightingPreset, LightingConfig } from '@/types/features'

interface TransformStore {
  lighting: { preset: LightingPreset; config: LightingConfig } | null
  setLighting: (preset: LightingPreset, config: LightingConfig) => void
  clearLighting: () => void
}

export const useTransformStore = create<TransformStore>((set) => ({
  lighting: null,
  setLighting: (preset, config) => set({ lighting: { preset, config } }),
  clearLighting: () => set({ lighting: null })
}))

// Usage:
function MyComponent() {
  const { lighting, setLighting } = useTransformStore()

  return (
    <LightingLens
      onLightingChange={setLighting}
    />
  )
}
```

## Analytics Integration

### Segment/Mixpanel Example

```tsx
import { analytics } from '@/lib/analytics'

function TransformPage() {
  const handleLightingChange = (preset, config) => {
    // Track lighting selection
    analytics.track('Lighting Preset Selected', {
      preset: preset,
      colorTemperature: config.colorTemperature,
      intensity: config.intensity,
      direction: config.direction,
      timestamp: new Date().toISOString()
    })

    // Apply transformation
    applyLighting(preset, config)
  }

  return <LightingLens onLightingChange={handleLightingChange} />
}
```

## Testing

### Unit Test Example (Jest + React Testing Library)

```tsx
import { render, screen, fireEvent } from '@testing-library/react'
import LightingLens from './LightingLens'

describe('LightingLens', () => {
  it('renders all lighting presets', () => {
    render(<LightingLens />)

    expect(screen.getByText('Bathroom Mirror')).toBeInTheDocument()
    expect(screen.getByText('Natural Daylight')).toBeInTheDocument()
    expect(screen.getByText('Office Lighting')).toBeInTheDocument()
    // ... etc
  })

  it('calls onLightingChange when preset is selected', () => {
    const handleChange = jest.fn()
    render(<LightingLens onLightingChange={handleChange} />)

    const bathroomPreset = screen.getByText('Bathroom Mirror')
    fireEvent.click(bathroomPreset)

    expect(handleChange).toHaveBeenCalledWith(
      'bathroom_mirror',
      expect.objectContaining({
        colorTemperature: 4000,
        intensity: 85
      })
    )
  })

  it('updates custom temperature', () => {
    const handleChange = jest.fn()
    render(<LightingLens onLightingChange={handleChange} />)

    const slider = screen.getByRole('slider')
    fireEvent.change(slider, { target: { value: '3000' } })

    expect(handleChange).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        colorTemperature: 3000
      })
    )
  })
})
```

## Troubleshooting

### Common Issues

**Issue**: Types not found
```
Error: Cannot find module '@/types/features'
```

**Solution**: Ensure `tsconfig.json` has the correct path alias:
```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

---

**Issue**: Styles not applying
```
Component renders but glass-card styles are missing
```

**Solution**: Ensure `globals.css` is imported in your root layout:
```tsx
// app/layout.tsx
import './globals.css'
```

---

**Issue**: Icons not rendering
```
lucide-react icons show as empty boxes
```

**Solution**: Install lucide-react if missing:
```bash
npm install lucide-react
```

## Best Practices

1. **Always provide baseImageUrl** for realistic previews
2. **Handle loading states** when integrating with AI services
3. **Save user preferences** (favorite lighting presets)
4. **Add analytics tracking** to understand user behavior
5. **Implement error boundaries** for graceful failures
6. **Optimize images** before passing to the component
7. **Use comparison mode** for decision-critical transformations

## Next Steps

- Review the full README: `LightingLens.README.md`
- Check the example file: `LightingLens.example.tsx`
- Explore the types: `src/types/features.ts`
- Integrate with your AI service
- Add to your transformation workflow

## Support

For questions or issues, consult:
- Component README
- Magic Mirror AI documentation
- TypeScript type definitions
- Example implementations
