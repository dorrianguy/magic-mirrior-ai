# LightingLens Component

A sophisticated React component for Magic Mirror AI that enables users to visualize body transformations under different real-world lighting conditions.

## Overview

The LightingLens component addresses a critical gap in transformation visualization: seeing how aesthetic changes appear under various lighting environments, not just perfect studio conditions. This provides users with honest, context-aware previews of their transformations.

## Features

### Core Capabilities

- **7 Lighting Presets**: Pre-configured real-world lighting scenarios
  - Bathroom Mirror (harsh overhead)
  - Natural Daylight (outdoor sun)
  - Office Fluorescent (workplace)
  - Evening Warm (golden hour)
  - Studio Soft Box (professional)
  - Nightclub Dramatic (high contrast)
  - Video Call (screen + ring light)

- **Custom Temperature Control**: Fine-tune color temperature from 2700K (warm) to 6500K (cool)

- **Comparison Mode**: View 2-4 lighting conditions side-by-side

- **Interactive Preview**: Real-time lighting overlay simulation

- **Detailed Metadata**: Display temperature, intensity, direction, and shadow characteristics

## Installation

The component is already integrated into your Magic Mirror AI project. No additional installation needed.

### Dependencies

- React 18.2+
- lucide-react (icons)
- Tailwind CSS (styling)
- TypeScript (type safety)

All dependencies are included in the project's `package.json`.

## Usage

### Basic Example

```tsx
import LightingLens from '@/components/LightingLens'

function TransformationPage() {
  const [userImage, setUserImage] = useState('/path/to/image.jpg')

  const handleLightingChange = (preset, config) => {
    console.log('Selected lighting:', preset)
    console.log('Config:', config)
    // Apply lighting effect to transformation
  }

  return (
    <LightingLens
      baseImageUrl={userImage}
      onLightingChange={handleLightingChange}
    />
  )
}
```

### With AI Integration

```tsx
const handleLightingChange = async (preset, config) => {
  // Send to AI service for transformation
  const response = await fetch('/api/transform/lighting', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageUrl: baseImageUrl,
      lightingPreset: preset,
      lightingConfig: config
    })
  })

  const { transformedImage } = await response.json()
  setPreviewImage(transformedImage)
}
```

## Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `baseImageUrl` | `string` | No | URL of the base transformation image to preview |
| `onLightingChange` | `(preset: LightingPreset, config: LightingConfig) => void` | No | Callback fired when lighting selection changes |
| `className` | `string` | No | Additional CSS classes for the container |

## Types

### LightingPreset

```typescript
type LightingPreset =
  | 'bathroom_mirror'
  | 'daylight_outdoor'
  | 'office_fluorescent'
  | 'evening_warm'
  | 'studio_soft'
  | 'nightclub_dramatic'
  | 'video_call'
```

### LightingConfig

```typescript
interface LightingConfig {
  preset: LightingPreset
  name: string
  description: string
  colorTemperature: number  // Kelvin (2700-6500)
  intensity: number         // 0-100
  direction: 'above' | 'front' | 'side' | 'below' | 'ambient'
  shadows: 'harsh' | 'soft' | 'minimal'
  highlights: 'strong' | 'moderate' | 'subtle'
}
```

## Component Structure

### Main Sections

1. **Header**: Title, description, and comparison mode toggle
2. **Preset Selector**: Grid of 7 lighting preset buttons
3. **Details Panel**: Current lighting configuration details
4. **Temperature Slider**: Custom color temperature control
5. **Preview Area**: Single or comparison view
6. **Info Card**: Educational content about lighting importance

### Comparison Mode

Toggle comparison mode to select 2-4 lighting presets for side-by-side viewing:

1. Click the expand icon in the header
2. Select 2-4 presets (numbered badges appear)
3. View synchronized comparisons with metadata

## Styling

The component uses Magic Mirror's design system:

- **Glass Cards**: Semi-transparent cards with backdrop blur
- **Gradient Accents**: Cyan-to-blue gradient highlights
- **Smooth Transitions**: All interactions are animated
- **Responsive Grid**: Adapts to screen size (mobile, tablet, desktop)

### Custom CSS Classes

- `.glass-card`: Glass morphism effect
- `.mirror-glow`: Cyan glow effect
- `.gradient-text`: Gradient text effect
- `.card-hover`: Hover scale animation

## Accessibility

- Keyboard navigable preset selection
- Clear visual feedback for selected states
- High contrast text for readability
- Semantic HTML structure
- ARIA labels on interactive elements

## Performance

- Lazy loading of preview images
- CSS animations (GPU accelerated)
- Minimal re-renders with React state
- Optimized comparison mode grid

## Integration Points

### AI Service Integration

```typescript
// Example: Send lighting config to transformation API
const response = await fetch('/api/ai/transform', {
  method: 'POST',
  body: JSON.stringify({
    userId: user.id,
    baseImage: imageUrl,
    transformation: transformationParams,
    lighting: {
      preset: selectedPreset,
      config: lightingConfig
    }
  })
})
```

### State Management (Zustand)

```typescript
// Example: Store lighting selection in global state
import { create } from 'zustand'

interface TransformStore {
  lighting: {
    preset: LightingPreset
    config: LightingConfig
  } | null
  setLighting: (preset: LightingPreset, config: LightingConfig) => void
}

const useTransformStore = create<TransformStore>((set) => ({
  lighting: null,
  setLighting: (preset, config) => set({ lighting: { preset, config } })
}))
```

### Analytics Tracking

```typescript
const handleLightingChange = (preset, config) => {
  // Track preset selection
  analytics.track('lighting_preset_selected', {
    preset: preset,
    temperature: config.colorTemperature,
    comparisonMode: comparisonMode
  })

  // Apply transformation
  applyLighting(preset, config)
}
```

## Real-World Use Cases

### 1. Pre-Consultation Preview
Allow users to see how a proposed rhinoplasty or facial contouring looks under their typical daily lighting (bathroom, office, outdoor).

### 2. Video Call Optimization
Help users understand how cosmetic changes appear on video calls, where lighting is often suboptimal.

### 3. Lifestyle Context
Show how a breast augmentation or BBL looks under evening wear lighting vs. beach/outdoor lighting.

### 4. Honest Expectations
Prevent "Instagram filter surprise" by showing transformations under harsh bathroom lighting, not just flattering studio lights.

## Why Lighting Matters

Aesthetic changes can appear dramatically different under various lighting:

- **Color Temperature**: Warm lighting hides redness; cool lighting reveals it
- **Shadow Direction**: Overhead lighting emphasizes under-eye hollows; frontal lighting minimizes them
- **Intensity**: Bright light reveals texture; dim light hides it
- **Contrast**: High contrast emphasizes shape; low contrast softens it

This component ensures users make informed decisions by seeing their transformation in realistic contexts.

## Future Enhancements

Potential improvements for future versions:

- [ ] Custom lighting upload (user's actual bathroom photo)
- [ ] Time-of-day presets (morning, noon, evening, night)
- [ ] Geographic location presets (latitude-specific sun angles)
- [ ] Dynamic shadow rendering based on face geometry
- [ ] AR preview using device camera with real-time lighting
- [ ] Save favorite lighting combinations
- [ ] Export comparison grids as PDF

## Support

For issues or questions:
- Check the example file: `LightingLens.example.tsx`
- Review the types in `src/types/features.ts`
- Consult the Magic Mirror AI documentation

## License

MIT License - Part of Magic Mirror AI platform
