# LightingLens - Quick Reference Card

## Import

```tsx
import LightingLens from '@/src/components/LightingLens'
import type { LightingPreset, LightingConfig } from '@/src/types/features'
```

## Basic Usage

```tsx
<LightingLens
  baseImageUrl="/path/to/image.jpg"
  onLightingChange={(preset, config) => {
    console.log(preset, config)
  }}
/>
```

## Props

| Prop | Type | Required | Default |
|------|------|----------|---------|
| `baseImageUrl` | `string` | No | `undefined` |
| `onLightingChange` | `(preset, config) => void` | No | `undefined` |
| `className` | `string` | No | `''` |

## Lighting Presets

| Preset | Temperature | Use Case |
|--------|-------------|----------|
| `bathroom_mirror` | 4000K | Home bathroom, harsh overhead |
| `daylight_outdoor` | 5500K | Natural sun, accurate colors |
| `office_fluorescent` | 4500K | Workplace, flat lighting |
| `evening_warm` | 2700K | Golden hour, warm indoor |
| `studio_soft` | 5000K | Professional photo lighting |
| `nightclub_dramatic` | 3500K | Night out, high contrast |
| `video_call` | 6000K | Webcam + screen lighting |

## LightingConfig Object

```typescript
{
  preset: 'daylight_outdoor',
  name: 'Natural Daylight',
  description: 'Even outdoor sunlight, most accurate color',
  colorTemperature: 5500,  // Kelvin
  intensity: 100,          // 0-100
  direction: 'ambient',    // above|front|side|below|ambient
  shadows: 'soft',         // harsh|soft|minimal
  highlights: 'moderate'   // strong|moderate|subtle
}
```

## Features

- ✅ 7 real-world lighting presets
- ✅ Custom temperature slider (2700K-6500K)
- ✅ Comparison mode (2-4 presets side-by-side)
- ✅ Real-time preview with overlays
- ✅ Detailed metadata display
- ✅ Responsive design (mobile/tablet/desktop)
- ✅ Keyboard accessible
- ✅ TypeScript typed

## Examples

### Minimal
```tsx
<LightingLens baseImageUrl="/img.jpg" />
```

### With Callback
```tsx
<LightingLens
  baseImageUrl={userPhoto}
  onLightingChange={(preset, config) => {
    applyTransform(preset, config)
  }}
/>
```

### With State
```tsx
const [lighting, setLighting] = useState(null)

<LightingLens
  baseImageUrl={photo}
  onLightingChange={(preset, config) => {
    setLighting({ preset, config })
  }}
/>
```

### With API
```tsx
<LightingLens
  baseImageUrl={photo}
  onLightingChange={async (preset, config) => {
    const res = await fetch('/api/transform', {
      method: 'POST',
      body: JSON.stringify({ preset, config })
    })
    const { result } = await res.json()
    setTransformedImage(result)
  }}
/>
```

## Comparison Mode

1. Click expand icon (top-right)
2. Select 2-4 presets
3. View side-by-side with metadata
4. Click minimize to exit

## Styling

Uses Magic Mirror design system:
- `.glass-card` - Semi-transparent backdrop blur
- `.gradient-text` - Cyan-to-blue text gradient
- `.card-hover` - Scale animation on hover
- Cyan/blue accents (#06b6d4, #3b82f6)

## Keyboard Navigation

- `Tab` - Navigate presets
- `Enter` - Select preset
- `Arrow Left/Right` - Adjust temperature slider

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile: iOS 14+, Android Chrome 90+

## Performance

- Lightweight: ~18KB (minified + gzipped)
- No external dependencies (except lucide-react)
- CSS animations (GPU accelerated)
- Optimized re-renders

## Files

- `LightingLens.tsx` - Main component
- `LightingLens.example.tsx` - Usage examples
- `LightingLens.README.md` - Full documentation
- `INTEGRATION_GUIDE.md` - Integration patterns
- `../types/features.ts` - Type definitions

## Common Patterns

### Save User Preference
```tsx
const handleChange = (preset, config) => {
  localStorage.setItem('preferredLighting', preset)
  applyLighting(preset, config)
}
```

### Analytics Tracking
```tsx
const handleChange = (preset, config) => {
  analytics.track('lighting_changed', { preset })
  applyLighting(preset, config)
}
```

### Error Handling
```tsx
const handleChange = async (preset, config) => {
  try {
    await applyLighting(preset, config)
  } catch (error) {
    console.error('Lighting failed:', error)
    toast.error('Failed to apply lighting')
  }
}
```

## Tips

- Use comparison mode for critical decisions
- Start with `daylight_outdoor` (most accurate)
- Combine with other Magic Mirror features
- Save user's favorite presets
- Track which presets users choose most

## Links

- [Full README](./LightingLens.README.md)
- [Integration Guide](./INTEGRATION_GUIDE.md)
- [Example Usage](./LightingLens.example.tsx)
- [Type Definitions](../types/features.ts)

---

**Last Updated**: 2025-12-14
**Version**: 1.0.0
**Author**: Magic Mirror AI Team
