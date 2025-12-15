# Magic Mirror AI Design System

Version 2.0.0 | Last Updated: December 14, 2025

---

## Table of Contents

1. [Design Principles](#design-principles)
2. [Brand Identity](#brand-identity)
3. [Color System](#color-system)
4. [Typography](#typography)
5. [Spacing System](#spacing-system)
6. [Component Library](#component-library)
7. [Animation Guidelines](#animation-guidelines)
8. [Icon System](#icon-system)
9. [Responsive Design](#responsive-design)
10. [Accessibility](#accessibility)
11. [UI States](#ui-states)
12. [Usage Examples](#usage-examples)

---

## Design Principles

### 1. **Reflective & Futuristic**
The interface mirrors the concept of looking into a "magic mirror" - combining reflective glass morphism with cutting-edge AI visualization aesthetics inspired by companies like DeepMind and Google AI.

### 2. **Privacy Through Transparency**
Visual design communicates privacy and security through semi-transparent surfaces, subtle glows, and containment patterns that suggest both visibility and protection.

### 3. **Scientific Precision**
UI elements convey accuracy and professionalism appropriate for medical/cosmetic planning contexts. Clean geometry, measured spacing, and data-driven visualizations build trust.

### 4. **Ethereal Interaction**
Interactions feel fluid and magical without being frivolous. Micro-animations suggest intelligence and responsiveness, making complex AI processes feel approachable.

### 5. **Context-Aware Guidance**
The design system emphasizes contextual information delivery - showing users exactly what they need, when they need it, through progressive disclosure and intelligent defaults.

---

## Brand Identity

### Brand Essence
**Magic Mirror AI** = Professional Transformation Visualization

**Positioning:** Where surgical planning meets consumer-grade UX
**Tone:** Confident, Empowering, Scientific, Approachable
**Visual Language:** Futuristic glass morphism with cyan-blue gradient accents

### Logo Usage
- **Primary Mark:** Sparkles icon in cyan-blue gradient
- **Minimum Size:** 40×40px (digital), 10mm (print)
- **Clear Space:** Minimum 8px padding on all sides
- **Background:** Works on dark (#020617) and very dark surfaces only

---

## Color System

### Core Brand Colors

```css
/* Primary Palette */
--brand-cyan: #06b6d4;      /* rgb(6, 182, 212) */
--brand-blue: #3b82f6;      /* rgb(59, 130, 246) */
--brand-purple: #8b5cf6;    /* rgb(139, 92, 246) */
--brand-pink: #ec4899;      /* rgb(236, 72, 153) */
```

### Functional Color Tokens

```css
/* CSS Custom Properties (HSL format for Tailwind compatibility) */
:root {
  /* Backgrounds */
  --background: 222.2 84% 4.9%;           /* #020617 - Deep space blue */
  --card: 222.2 84% 4.9%;                 /* Same as background */
  --popover: 222.2 84% 4.9%;

  /* Foreground/Text */
  --foreground: 210 40% 98%;              /* Near white */
  --card-foreground: 210 40% 98%;
  --popover-foreground: 210 40% 98%;

  /* Primary (Interactive) */
  --primary: 192 91% 57%;                 /* Cyan #06b6d4 */
  --primary-foreground: 222.2 47.4% 11.2%; /* Dark blue text on cyan */

  /* Secondary */
  --secondary: 217.2 32.6% 17.5%;         /* Muted blue-gray */
  --secondary-foreground: 210 40% 98%;

  /* Muted (Low emphasis) */
  --muted: 217.2 32.6% 17.5%;
  --muted-foreground: 215 20.2% 65.1%;    /* Mid-tone gray */

  /* Accent */
  --accent: 192 91% 57%;                  /* Cyan */
  --accent-foreground: 222.2 47.4% 11.2%;

  /* Destructive (Errors) */
  --destructive: 0 62.8% 30.6%;           /* Deep red */
  --destructive-foreground: 210 40% 98%;

  /* Borders & Inputs */
  --border: 217.2 32.6% 17.5%;
  --input: 217.2 32.6% 17.5%;
  --ring: 192 91% 57%;                    /* Cyan focus ring */

  /* Magic Mirror Specific */
  --mirror-cyan: 192 91% 57%;
  --mirror-blue: 217 91% 60%;
  --mirror-purple: 280 75% 60%;
  --mirror-glow: 192 100% 70%;            /* Bright cyan for glows */
}
```

### Gradient Combinations

**Primary Gradient** (Most Common)
```css
background: linear-gradient(to right, #06b6d4, #3b82f6);
/* Cyan → Blue */
```

**Extended Gradient** (Hero/Premium Features)
```css
background: linear-gradient(to right, #06b6d4, #3b82f6, #8b5cf6);
/* Cyan → Blue → Purple */
```

**Full Spectrum** (Rare/Special Occasions)
```css
background: linear-gradient(to right, #06b6d4, #3b82f6, #8b5cf6, #ec4899);
/* Cyan → Blue → Purple → Pink */
```

### Wellness Indicator Colors

```css
/* Success / Safe */
.wellness-safe {
  border-color: rgba(34, 197, 94, 0.5);   /* green-500/50 */
  background: rgba(34, 197, 94, 0.1);      /* green-500/10 */
}

/* Caution */
.wellness-caution {
  border-color: rgba(234, 179, 8, 0.5);   /* yellow-500/50 */
  background: rgba(234, 179, 8, 0.1);      /* yellow-500/10 */
}

/* Warning */
.wellness-warning {
  border-color: rgba(239, 68, 68, 0.5);   /* red-500/50 */
  background: rgba(239, 68, 68, 0.1);      /* red-500/10 */
}
```

### Opacity Scale

```css
/* White opacity scale for overlays and glass effects */
bg-white/5    /* 5%  - Very subtle overlay */
bg-white/10   /* 10% - Glass card backgrounds */
bg-white/20   /* 20% - Hover states */
bg-white/40   /* 40% - Placeholder text */
bg-white/60   /* 60% - Secondary text */
bg-white/70   /* 70% - Body text */
bg-white/80   /* 80% - Primary text (dark on light) */

/* Black opacity for darkening */
bg-black/60   /* 60% - Modal overlays */
bg-black/80   /* 80% - Strong overlays */
```

### Accessibility Compliance

**WCAG 2.1 AA Contrast Ratios:**

| Foreground | Background | Ratio | Status |
|------------|-----------|-------|--------|
| #ffffff (white) | #020617 (bg) | 18.2:1 | AAA ✓ |
| rgba(255,255,255,0.7) | #020617 | 12.7:1 | AAA ✓ |
| rgba(255,255,255,0.6) | #020617 | 10.9:1 | AAA ✓ |
| #06b6d4 (cyan) | #020617 | 8.1:1 | AAA ✓ |
| #3b82f6 (blue) | #020617 | 7.4:1 | AAA ✓ |

All primary color combinations exceed WCAG AAA standards (7:1) for normal text.

---

## Typography

### Font Family

```css
/* Primary Font Stack */
font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont,
             'Segoe UI', sans-serif;

/* Features */
font-feature-settings: "rlig" 1, "calt" 1;
/* Enables contextual ligatures and alternates */
```

**Inter** is a variable font optimized for:
- Screen readability at small sizes
- Professional/technical contexts
- Wide language support
- Clean geometric forms

### Type Scale

```css
/* Display Sizes */
text-8xl   /* 6rem (96px)   - Hero headlines only */
text-7xl   /* 4.5rem (72px) - N/A */
text-6xl   /* 3.75rem (60px) - Landing page hero */
text-5xl   /* 3rem (48px)   - Section headlines */
text-4xl   /* 2.25rem (36px) - Page titles */
text-3xl   /* 1.875rem (30px) - Card titles */

/* Body Sizes */
text-2xl   /* 1.5rem (24px)  - Large body/subtitles */
text-xl    /* 1.25rem (20px) - Lead paragraphs */
text-lg    /* 1.125rem (18px) - Emphasized body */
text-base  /* 1rem (16px)    - Default body text */
text-sm    /* 0.875rem (14px) - Small body/labels */
text-xs    /* 0.75rem (12px)  - Captions/metadata */
```

### Font Weights

```css
font-thin        100  /* Rarely used */
font-extralight  200  /* N/A */
font-light       300  /* N/A */
font-normal      400  /* Body text */
font-medium      500  /* Emphasized text, labels */
font-semibold    600  /* Buttons, subheadings */
font-bold        700  /* Headlines, important CTAs */
font-extrabold   800  /* Hero text */
font-black       900  /* Rarely used */
```

### Line Height

```css
leading-none     1.0   /* Tight headlines */
leading-tight    1.25  /* Headlines */
leading-snug     1.375 /* Subheadings */
leading-normal   1.5   /* Body text (default) */
leading-relaxed  1.625 /* Long-form content */
leading-loose    2.0   /* Spacious layouts */
```

### Common Type Combinations

**Hero Headline**
```css
class="text-6xl md:text-8xl font-bold leading-tight"
/* 60px → 96px on larger screens, tight line height */
```

**Section Headline**
```css
class="text-3xl font-bold text-white mb-4"
/* 30px, bold, white text, 16px bottom margin */
```

**Body Paragraph**
```css
class="text-white/70 leading-relaxed"
/* 16px, 70% opacity white, 1.625 line height */
```

**Label / Small Text**
```css
class="text-sm text-white/60 font-medium"
/* 14px, 60% opacity, medium weight */
```

---

## Spacing System

### Base Unit: 4px (0.25rem)

Tailwind's spacing scale uses multiples of 4px:

```css
/* Spacing Scale */
px    1px      /* Hairline borders */
0.5   2px      /* Micro spacing */
1     4px      /* 0.25rem */
2     8px      /* 0.5rem */
3     12px     /* 0.75rem */
4     16px     /* 1rem - Base unit */
5     20px     /* 1.25rem */
6     24px     /* 1.5rem */
8     32px     /* 2rem */
10    40px     /* 2.5rem */
12    48px     /* 3rem */
16    64px     /* 4rem */
20    80px     /* 5rem */
24    96px     /* 6rem */
32    128px    /* 8rem */
```

### Component Spacing Patterns

**Card Padding**
```css
.glass-card { padding: 1.5rem; } /* p-6 = 24px */
```

**Section Spacing**
```css
.section { padding: 5rem 1rem; } /* py-20 px-4 = 80px vertical, 16px horizontal */
```

**Component Gaps**
```css
.component-grid { gap: 1.5rem; } /* gap-6 = 24px */
```

**Element Spacing**
```css
margin-bottom: 1rem;  /* mb-4 = 16px - Tight spacing */
margin-bottom: 2rem;  /* mb-8 = 32px - Comfortable spacing */
margin-bottom: 3rem;  /* mb-12 = 48px - Section breaks */
```

### Border Radius Scale

```css
--radius: 0.5rem;  /* 8px - Default */

rounded-none    0px
rounded-sm      2px
rounded         4px
rounded-md      6px
rounded-lg      8px   /* Default for small components */
rounded-xl      12px  /* Cards, buttons */
rounded-2xl     16px  /* Large cards */
rounded-3xl     24px  /* Hero elements */
rounded-full    9999px /* Circular elements */
```

**Component Radius Patterns:**
- Buttons: `rounded-xl` (12px)
- Cards: `rounded-2xl` (16px)
- Input Fields: `rounded-xl` (12px)
- Avatars/Icons: `rounded-xl` or `rounded-full`
- Modals: `rounded-2xl` (16px)

---

## Component Library

### 1. Glass Card

**Definition:** Semi-transparent card with backdrop blur and subtle border.

```css
.glass-card {
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(40px);
  -webkit-backdrop-filter: blur(40px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 1rem; /* 16px */
}
```

**Usage:**
```html
<div class="glass-card p-6">
  <!-- Content -->
</div>
```

**Variants:**
- Add `mirror-glow` for glowing effect
- Add `card-hover` for interactive cards
- Combine with `feature-card` for feature showcases

---

### 2. Buttons

#### Primary Button

```css
.btn-primary {
  background: linear-gradient(to right, #06b6d4, #3b82f6);
  color: white;
  font-weight: 600;
  padding: 0.75rem 1.5rem; /* 12px 24px */
  border-radius: 0.75rem; /* 12px */
  transition: all 200ms;
  box-shadow: 0 10px 15px -3px rgba(6, 182, 212, 0.25);
}

.btn-primary:hover {
  background: linear-gradient(to right, #22d3ee, #60a5fa);
  box-shadow: 0 10px 15px -3px rgba(6, 182, 212, 0.4);
}
```

**Usage:**
```html
<button class="btn-primary">
  Get Started
</button>
```

#### Secondary Button

```css
.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: white;
  font-weight: 600;
  padding: 0.75rem 1.5rem;
  border-radius: 0.75rem;
  border: 1px solid rgba(255, 255, 255, 0.2);
  transition: all 200ms;
}

.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.2);
}
```

**Sizes:**
```css
/* Small */
.btn-sm { padding: 0.5rem 1rem; font-size: 0.875rem; }

/* Medium (Default) */
.btn-md { padding: 0.75rem 1.5rem; font-size: 1rem; }

/* Large */
.btn-lg { padding: 1rem 2rem; font-size: 1.125rem; }
```

---

### 3. Input Fields

```css
.input-field {
  width: 100%;
  padding: 0.75rem 1rem; /* 12px 16px */
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 0.75rem; /* 12px */
  color: white;
  transition: all 200ms;
}

.input-field::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.input-field:focus {
  outline: none;
  border-color: rgba(6, 182, 212, 0.5);
  ring: 2px solid rgba(6, 182, 212, 0.2);
}
```

**Usage:**
```html
<input
  type="text"
  class="input-field"
  placeholder="Enter your email"
/>
```

---

### 4. Feature Cards

Combination of glass card with hover effects.

```css
.feature-card {
  /* Combines .glass-card and .card-hover */
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(40px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 1rem;
  padding: 1.5rem;
  transition: all 300ms;
}

.feature-card:hover {
  transform: scale(1.02);
  box-shadow: 0 25px 50px -12px rgba(6, 182, 212, 0.1);
}
```

---

### 5. Mirror Frame

Specialty component for image previews with mirror-like border.

```css
.mirror-frame {
  position: relative;
  border-radius: 1rem;
  overflow: hidden;
  box-shadow:
    inset 0 0 30px rgba(0, 0, 0, 0.5),
    0 0 0 1px rgba(255, 255, 255, 0.1),
    0 10px 40px rgba(0, 0, 0, 0.5);
}

.mirror-frame::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 2px;
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.2),
    transparent 50%,
    rgba(255, 255, 255, 0.1)
  );
  -webkit-mask:
    linear-gradient(#fff 0 0) content-box,
    linear-gradient(#fff 0 0);
  mask-composite: exclude;
  -webkit-mask-composite: xor;
  pointer-events: none;
}
```

**Usage:**
```html
<div class="mirror-frame">
  <img src="transformation.jpg" alt="Preview" />
</div>
```

---

### 6. Range Slider (Transformation Slider)

```css
.transformation-slider {
  appearance: none;
  width: 100%;
  height: 8px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.1);
}

.transformation-slider::-webkit-slider-thumb {
  appearance: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: linear-gradient(to right, #22d3ee, #3b82f6);
  cursor: pointer;
  box-shadow: 0 0 10px rgba(6, 182, 212, 0.5);
  border: 2px solid rgba(255, 255, 255, 0.2);
}

.transformation-slider::-moz-range-thumb {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: linear-gradient(to right, #22d3ee, #3b82f6);
  cursor: pointer;
  box-shadow: 0 0 10px rgba(6, 182, 212, 0.5);
  border: 2px solid rgba(255, 255, 255, 0.2);
}
```

---

### 7. Loading States

#### Loading Spinner

```tsx
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

// Usage
<LoadingSpinner size="md" text="Processing..." />
<LoadingSpinner size="lg" fullScreen />
```

**Sizes:** `sm` (24px) | `md` (48px) | `lg` (64px)

#### Shimmer Effect

```css
.shimmer {
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.1) 50%,
    rgba(255, 255, 255, 0) 100%
  );
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}
```

---

### 8. Gradient Text

```css
.gradient-text {
  background: linear-gradient(to right, #22d3ee, #3b82f6, #8b5cf6);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
```

**Usage:**
```html
<h1 class="gradient-text">Magic Mirror</h1>
```

---

## Animation Guidelines

### Animation Principles

1. **Purposeful:** Every animation serves UX (feedback, guidance, delight)
2. **Performant:** Use `transform` and `opacity` (GPU-accelerated)
3. **Subtle:** Duration 200-400ms for most interactions
4. **Consistent:** Reuse timing functions

### Timing Functions

```css
/* Default (Most interactions) */
transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1); /* ease-in-out */

/* Entering elements */
transition-timing-function: cubic-bezier(0, 0, 0.2, 1); /* ease-out */

/* Exiting elements */
transition-timing-function: cubic-bezier(0.4, 0, 1, 1); /* ease-in */

/* Bouncy (Rare) */
transition-timing-function: cubic-bezier(0.68, -0.55, 0.265, 1.55);
```

### Duration Scale

```css
transition-duration: 100ms;  /* Instant feedback (hover) */
transition-duration: 200ms;  /* Default interactions */
transition-duration: 300ms;  /* Card hovers, modal open */
transition-duration: 500ms;  /* Page transitions */
transition-duration: 1000ms; /* Ambient animations */
```

### Core Animations

#### 1. Fade In

```css
@keyframes fade-in {
  0% { opacity: 0; }
  100% { opacity: 1; }
}

.animate-fade-in {
  animation: fade-in 0.4s ease-out forwards;
}
```

#### 2. Fade In Up

```css
@keyframes fade-in-up {
  0% {
    opacity: 0;
    transform: translateY(30px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fade-in-up {
  animation: fade-in-up 0.6s ease-out forwards;
}
```

#### 3. Scale In

```css
@keyframes scale-in {
  0% {
    opacity: 0;
    transform: scale(0.9);
  }
  100% {
    opacity: 1;
    transform: scale(1);
  }
}

.animate-scale-in {
  animation: scale-in 0.4s ease-out forwards;
}
```

#### 4. Pulse Glow

```css
@keyframes pulse-glow {
  0%, 100% {
    box-shadow: 0 0 20px rgba(6, 182, 212, 0.3);
  }
  50% {
    box-shadow: 0 0 40px rgba(6, 182, 212, 0.6);
  }
}

.animate-pulse-glow {
  animation: pulse-glow 2s ease-in-out infinite;
}
```

#### 5. Float

```css
@keyframes float {
  0%, 100% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-20px);
  }
}

.animate-float {
  animation: float 6s ease-in-out infinite;
}

.animate-float-slow {
  animation: float 8s ease-in-out infinite;
}
```

#### 6. Scan Line

```css
@keyframes scan {
  0%, 100% {
    top: 0;
    opacity: 0;
  }
  50% {
    opacity: 1;
  }
  100% {
    top: 100%;
  }
}

.scan-line {
  position: relative;
  overflow: hidden;
}

.scan-line::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(56, 189, 248, 0.8),
    transparent
  );
  animation: scan 2s ease-in-out infinite;
}
```

#### 7. Mirror Pulse

```css
@keyframes mirror-pulse {
  0%, 100% {
    opacity: 0.6;
    transform: scale(1);
  }
  50% {
    opacity: 1;
    transform: scale(1.02);
  }
}

.animate-mirror-pulse {
  animation: mirror-pulse 3s ease-in-out infinite;
}
```

#### 8. Shimmer

```css
@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.shimmer {
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.1) 50%,
    rgba(255, 255, 255, 0) 100%
  );
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}
```

### Hover Transitions

```css
/* Card Hover */
.card-hover {
  transition: all 300ms cubic-bezier(0.4, 0, 0.2, 1);
}

.card-hover:hover {
  transform: scale(1.02);
  box-shadow: 0 25px 50px -12px rgba(6, 182, 212, 0.1);
}

/* Button Hover */
.btn-primary {
  transition: all 200ms ease-in-out;
}

.btn-primary:hover {
  box-shadow: 0 10px 15px -3px rgba(6, 182, 212, 0.4);
}
```

---

## Icon System

### Library: Lucide React

**Version:** ^0.312.0
**Package:** `lucide-react`

**Why Lucide:**
- Consistent design language
- Optimized SVG icons
- Tree-shakeable (only import what you use)
- Active maintenance
- Wide icon coverage (1000+ icons)

### Icon Sizes

```tsx
import { Sparkles } from 'lucide-react'

// Extra Small
<Sparkles className="w-4 h-4" /> {/* 16px */}

// Small
<Sparkles className="w-5 h-5" /> {/* 20px */}

// Medium (Default)
<Sparkles className="w-6 h-6" /> {/* 24px */}

// Large
<Sparkles className="w-8 h-8" /> {/* 32px */}

// Extra Large
<Sparkles className="w-12 h-12" /> {/* 48px */}
```

### Common Icons

| Context | Icon | Import |
|---------|------|--------|
| Logo/Brand | `Sparkles` | `lucide-react` |
| Transformation | `Zap`, `Wand2` | `lucide-react` |
| Lighting | `Sun`, `Moon`, `Lightbulb` | `lucide-react` |
| Camera | `Camera`, `Video` | `lucide-react` |
| User | `User`, `Users` | `lucide-react` |
| Settings | `Settings`, `Sliders` | `lucide-react` |
| Navigation | `ArrowRight`, `ArrowLeft`, `ChevronRight` | `lucide-react` |
| Actions | `Play`, `Pause`, `Download`, `Upload` | `lucide-react` |
| Feedback | `Check`, `X`, `AlertTriangle`, `Info` | `lucide-react` |
| Communication | `MessageCircle`, `Mail`, `Phone` | `lucide-react` |
| Data | `BarChart`, `TrendingUp`, `Activity` | `lucide-react` |
| Time | `Clock`, `Calendar` | `lucide-react` |

### Icon Styling

```tsx
// With gradient
<Sparkles className="w-6 h-6 text-cyan-400" />

// With opacity
<Info className="w-5 h-5 text-white/60" />

// With hover
<Settings className="w-5 h-5 text-white/70 hover:text-white transition" />

// In gradient container
<div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
  <Sparkles className="w-5 h-5 text-white" />
</div>
```

---

## Responsive Design

### Breakpoints

```css
/* Tailwind Default Breakpoints */
/* xs: Default (0px+)     - Mobile portrait */
sm: 640px;   /* Tablet portrait */
md: 768px;   /* Tablet landscape */
lg: 1024px;  /* Desktop */
xl: 1280px;  /* Large desktop */
2xl: 1536px; /* Extra large desktop */
```

### Mobile-First Approach

Tailwind uses mobile-first breakpoints. Write styles for mobile, then override at larger sizes.

```html
<!-- Font size: 36px mobile → 60px tablet → 96px desktop -->
<h1 class="text-4xl md:text-6xl lg:text-8xl">
  Hero Headline
</h1>

<!-- Grid: 1 column mobile → 2 columns tablet → 4 columns desktop -->
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
  <!-- Cards -->
</div>

<!-- Padding: 16px mobile → 24px tablet → 32px desktop -->
<section class="px-4 md:px-6 lg:px-8">
  <!-- Content -->
</section>
```

### Container Widths

```css
/* Max-width containers */
.max-w-7xl  /* 1280px - Main content wrapper */
.max-w-6xl  /* 1152px - Narrower sections */
.max-w-4xl  /* 896px  - Article width */
.max-w-3xl  /* 768px  - Forms */
.max-w-2xl  /* 672px  - Single column */
.max-w-xl   /* 576px  - Narrow content */
```

**Usage:**
```html
<section class="max-w-7xl mx-auto px-4">
  <!-- Content is centered, max 1280px wide, 16px side padding -->
</section>
```

### Common Responsive Patterns

**Navigation**
```html
<!-- Hidden mobile, visible desktop -->
<div class="hidden md:flex items-center gap-8">
  <Link href="/pricing">Pricing</Link>
  <Link href="/login">Sign In</Link>
</div>

<!-- Visible mobile, hidden desktop (mobile menu) -->
<button class="md:hidden">
  <Menu className="w-6 h-6" />
</button>
```

**Grid Layouts**
```html
<!-- 1 col mobile → 2 col tablet → 3 col desktop → 4 col xl -->
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
  <!-- Items -->
</div>
```

**Flexbox Stacking**
```html
<!-- Stack vertically mobile, row desktop -->
<div class="flex flex-col md:flex-row items-center gap-4">
  <button>Primary</button>
  <button>Secondary</button>
</div>
```

---

## Accessibility

### Focus States

All interactive elements MUST have visible focus indicators:

```css
/* Default focus ring */
.focus-visible:focus {
  outline: none;
  ring: 2px solid rgba(6, 182, 212, 0.5);
  ring-offset: 2px;
  ring-offset-color: #020617;
}

/* Input focus */
.input-field:focus {
  outline: none;
  border-color: rgba(6, 182, 212, 0.5);
  ring: 2px solid rgba(6, 182, 212, 0.2);
}
```

### Keyboard Navigation

- All interactive elements accessible via Tab
- Logical tab order (follows visual flow)
- Skip links for main content
- ESC to close modals/dropdowns

```html
<!-- Skip link (hidden until focused) -->
<a href="#main-content" class="sr-only focus:not-sr-only">
  Skip to main content
</a>
```

### Screen Reader Support

```html
<!-- Descriptive alt text -->
<img src="transformation.jpg" alt="Before and after body transformation preview" />

<!-- ARIA labels for icon-only buttons -->
<button aria-label="Close dialog">
  <X className="w-5 h-5" />
</button>

<!-- Hidden text for screen readers -->
<span class="sr-only">Loading...</span>

<!-- ARIA live regions for dynamic updates -->
<div role="status" aria-live="polite">
  Processing transformation...
</div>
```

### Color Contrast

- All text meets WCAG AA (4.5:1 for normal text, 3:1 for large text)
- Primary brand colors exceed AAA standards (7:1+)
- Interactive elements have 3:1 contrast ratio

### Motion Preferences

Respect `prefers-reduced-motion`:

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## UI States

### 1. Loading State

```tsx
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

// Inline spinner
<LoadingSpinner size="sm" />

// Full screen
<LoadingSpinner size="lg" text="Processing..." fullScreen />

// Skeleton loading
<div class="space-y-4">
  <div class="h-6 bg-white/10 rounded shimmer"></div>
  <div class="h-6 bg-white/10 rounded shimmer w-3/4"></div>
</div>
```

### 2. Empty State

```html
<div class="flex flex-col items-center justify-center gap-4 py-12">
  <Camera class="w-16 h-16 text-white/20" />
  <p class="text-white/40 text-sm">No transformations yet</p>
  <button class="btn-primary">Create First Transformation</button>
</div>
```

### 3. Error State

```html
<div class="glass-card p-6 border-l-4 border-red-500">
  <div class="flex items-start gap-4">
    <AlertTriangle class="w-6 h-6 text-red-400 flex-shrink-0" />
    <div>
      <h3 class="text-lg font-semibold text-white mb-2">Upload Failed</h3>
      <p class="text-white/70">
        Please check your file size (max 10MB) and try again.
      </p>
      <button class="mt-4 text-cyan-400 hover:text-cyan-300 font-medium">
        Retry Upload
      </button>
    </div>
  </div>
</div>
```

### 4. Success State

```html
<div class="glass-card p-6 border-l-4 border-green-500">
  <div class="flex items-start gap-4">
    <Check class="w-6 h-6 text-green-400 flex-shrink-0" />
    <div>
      <h3 class="text-lg font-semibold text-white mb-2">Transformation Complete</h3>
      <p class="text-white/70">
        Your visualization is ready to view and download.
      </p>
    </div>
  </div>
</div>
```

### 5. Disabled State

```html
<button class="btn-primary opacity-50 cursor-not-allowed" disabled>
  Processing...
</button>

<input class="input-field opacity-50 cursor-not-allowed" disabled />
```

### 6. Hover State

```css
/* Interactive cards */
.card-hover:hover {
  transform: scale(1.02);
  box-shadow: 0 25px 50px -12px rgba(6, 182, 212, 0.1);
}

/* Buttons */
.btn-primary:hover {
  background: linear-gradient(to right, #22d3ee, #60a5fa);
}

/* Links */
.text-white/60:hover {
  color: white;
}
```

---

## Usage Examples

### Landing Page Hero

```html
<div class="min-h-screen bg-[#020617] relative overflow-hidden">
  <!-- Background particles canvas -->
  <canvas ref={canvasRef} class="absolute inset-0" />

  <!-- Content -->
  <main class="relative z-10 flex flex-col items-center justify-center min-h-screen px-4 text-center">
    <p class="text-cyan-400 text-sm font-medium tracking-widest uppercase mb-6 animate-fade-in">
      AI-Powered Body Visualization
    </p>

    <h1 class="text-6xl md:text-8xl font-bold mb-8">
      <span class="text-white block mb-2">See Your</span>
      <span class="gradient-text animate-fade-in-up">
        Transform
      </span>
    </h1>

    <p class="text-xl text-white/50 max-w-2xl mx-auto mb-12 leading-relaxed">
      Professional-grade transformation visualization.
      Powered by state-of-the-art AI.
    </p>

    <div class="flex flex-col sm:flex-row items-center gap-4">
      <button class="btn-primary flex items-center gap-2">
        Start Free Trial
        <ArrowRight class="w-5 h-5" />
      </button>

      <button class="btn-secondary flex items-center gap-3">
        <div class="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
          <Play class="w-5 h-5 ml-0.5" />
        </div>
        Watch Demo
      </button>
    </div>
  </main>
</div>
```

### Feature Card Grid

```html
<section class="py-20 px-4">
  <div class="max-w-7xl mx-auto">
    <h2 class="text-3xl font-bold text-white text-center mb-12">
      Powerful <span class="gradient-text">Features</span>
    </h2>

    <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div class="feature-card">
        <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center mb-4">
          <Zap class="w-6 h-6 text-white" />
        </div>
        <h3 class="text-lg font-semibold text-white mb-2">AI-Powered</h3>
        <p class="text-white/60">
          State-of-the-art machine learning for realistic transformations.
        </p>
      </div>

      <!-- More cards... -->
    </div>
  </div>
</section>
```

### Form Layout

```html
<form class="max-w-md mx-auto space-y-6">
  <div>
    <label class="block text-sm font-medium text-white/70 mb-2">
      Email Address
    </label>
    <input
      type="email"
      class="input-field"
      placeholder="you@example.com"
    />
  </div>

  <div>
    <label class="block text-sm font-medium text-white/70 mb-2">
      Password
    </label>
    <input
      type="password"
      class="input-field"
      placeholder="••••••••"
    />
  </div>

  <button type="submit" class="btn-primary w-full">
    Sign In
  </button>
</form>
```

### Modal/Dialog

```html
<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
  <div class="glass-card max-w-lg w-full mx-4 p-8">
    <div class="flex items-center justify-between mb-6">
      <h2 class="text-2xl font-bold text-white">Upload Image</h2>
      <button class="p-2 hover:bg-white/10 rounded-lg transition">
        <X class="w-5 h-5 text-white/70" />
      </button>
    </div>

    <div class="border-2 border-dashed border-white/20 rounded-xl p-12 text-center">
      <Upload class="w-12 h-12 text-white/40 mx-auto mb-4" />
      <p class="text-white/60 mb-2">Drop your image here</p>
      <p class="text-sm text-white/40">PNG, JPG up to 10MB</p>
    </div>

    <div class="flex gap-3 mt-6">
      <button class="btn-secondary flex-1">Cancel</button>
      <button class="btn-primary flex-1">Upload</button>
    </div>
  </div>
</div>
```

---

## Implementation Notes

### CSS Architecture

1. **Tailwind Utilities:** 95% of styling
2. **Custom Components:** Defined in `globals.css` under `@layer components`
3. **Animations:** Keyframes in `globals.css` + Tailwind config
4. **CSS Variables:** HSL format for Tailwind compatibility

### Best Practices

1. **Use Tailwind classes first** - avoid custom CSS when possible
2. **Component composition** - combine utility classes like `.glass-card.p-6.card-hover`
3. **Consistent spacing** - stick to 4px multiples (Tailwind's scale)
4. **Mobile-first responsive** - start with mobile, override at breakpoints
5. **Semantic HTML** - proper heading hierarchy, ARIA labels
6. **Performance** - use `transform` and `opacity` for animations

### Development Workflow

```bash
# Run dev server with Tailwind watch mode
npm run dev

# Build for production (purges unused CSS)
npm run build

# Lint styles
npm run lint
```

### File Structure

```
app/
├── globals.css          # Global styles, custom components
├── layout.tsx           # Root layout with Inter font
└── page.tsx             # Page components

tailwind.config.js       # Tailwind customizations
package.json             # lucide-react dependency
```

---

## Version History

**v2.0.0** (December 14, 2025)
- Complete design system documentation
- Comprehensive component library
- Animation guidelines
- Accessibility standards
- Responsive patterns

**v1.0.0** (Initial Release)
- Basic glass morphism components
- Brand colors established
- Core animations

---

## Maintainers

**Magic Mirror AI Design Team**
Contact: design@magicmirror.ai

For questions, suggestions, or contributions to this design system, please create an issue in the repository.

---

**End of Design System Documentation**
