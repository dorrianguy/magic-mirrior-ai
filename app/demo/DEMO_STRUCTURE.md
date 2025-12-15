# Magic Mirror AI - Demo Structure

## File Organization

```
app/
└── demo/
    ├── page.tsx                    # Main slide deck (7 slides)
    ├── [step]/
    │   └── page.tsx               # Dynamic deep-dive pages
    ├── README.md                  # Usage documentation
    └── DEMO_STRUCTURE.md          # This file

DEMO_IMPLEMENTATION.md             # Implementation details (root)
```

## Slide Flow

```
┌─────────────────────────────────────────────────────────────┐
│                         DEMO FLOW                            │
│                      (~75 seconds total)                     │
└─────────────────────────────────────────────────────────────┘

   ┌──────────────┐
   │  1. HERO     │  (5s)  ← Particle animation, branding
   │  Slide       │         "Magic Mirror AI"
   └──────┬───────┘
          │
   ┌──────▼───────┐
   │  2. PROBLEM  │  (10s) ← Market stats, pain points
   │  Slide       │         $15B market, 72% regret
   └──────┬───────┘
          │
   ┌──────▼───────┐
   │  3. SOLUTION │  (15s) ← Transformation demo
   │  Slide       │         Feature showcase
   └──────┬───────┘
          │
   ┌──────▼────────────┐
   │  4. DIFFERENTIATORS│ (20s) ← Unique features
   │  Slide            │         ├─► Lighting Lens ──► /demo/lighting-lens
   │                   │         ├─► Futures Timeline ► /demo/futures-timeline
   │                   │         ├─► Co-Pilot ─────────► /demo/copilot
   │                   │         └─► Social ───────────► /demo/social
   └──────┬────────────┘
          │
   ┌──────▼───────┐
   │  5. MARKET   │  (10s) ← $15B TAM breakdown
   │  Slide       │         Link ► /demo/market-analysis
   └──────┬───────┘
          │
   ┌──────▼───────┐
   │  6. TRACTION │  (10s) ← Metrics, unit economics
   │  Slide       │         Link ► /demo/unit-economics
   └──────┬───────┘
          │
   ┌──────▼───────┐
   │  7. THE ASK  │  (5s)  ← $2.5M seed round
   │  Slide       │         Contact info
   └──────────────┘
```

## Navigation Map

### Main Demo Controls

```
┌─────────────────────────────────────────────────────────┐
│  [<] [►/‖] [>]     Progress: ████░░░░░ 5/7            │  Top Bar
│                                      [PDF] [⛶]         │
└─────────────────────────────────────────────────────────┘

                    [Current Slide Content]

┌─────────────────────────────────────────────────────────┐
│  Magic Mirror  1/7                          ● ● ● ○ ○  │  Bottom Bar
│  [Shortcuts: ← → P F]                                  │
└─────────────────────────────────────────────────────────┘
```

### Keyboard Shortcuts

```
┌──────────────┬─────────────────────────────────────┐
│ Key          │ Action                              │
├──────────────┼─────────────────────────────────────┤
│ → (Right)    │ Next slide                          │
│ ← (Left)     │ Previous slide                      │
│ Space        │ Next slide                          │
│ P            │ Play/Pause auto-advance             │
│ F            │ Toggle fullscreen                   │
│ ESC          │ Exit fullscreen                     │
└──────────────┴─────────────────────────────────────┘
```

## Deep-Dive Page Structure

Each deep-dive page follows this template:

```
┌─────────────────────────────────────────────────────────┐
│  [← Back to Demo]            Magic Mirror              │  Header
└─────────────────────────────────────────────────────────┘

    ┌────────────────────────────────────────────────┐
    │  [Icon]  Feature Title                         │
    │          Subtitle                              │     Hero
    └────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────┐
    │  The Problem                                    │
    │  [Problem description]                          │    Section 1
    └─────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────┐
    │  Our Solution                                   │
    │  [Solution description]                         │    Section 2
    └─────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────┐
    │  Use Cases                                      │
    │  ┌─────────┐ ┌─────────┐                      │    Section 3
    │  │ Case 1  │ │ Case 2  │                      │
    │  └─────────┘ └─────────┘                      │
    └─────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────┐
    │  Technology                                     │
    │  • Tech detail 1                                │    Section 4
    │  • Tech detail 2                                │
    └─────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────┐
    │  Competitive Advantage                          │
    │  [Why we're unique]                             │    Section 5
    └─────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────┐
    │  Want to Learn More?                            │
    │  [← Back to Demo]  [Contact Us →]              │    Footer CTA
    └─────────────────────────────────────────────────┘
```

## Deep-Dive Pages Available

### Feature Deep-Dives

1. **Lighting Lens** (`/demo/lighting-lens`)
   - Environmental lighting simulation
   - Problem: Appearance changes in different lighting
   - Solution: Real-time lighting preview
   - Tech: PBR, HDRI environments

2. **Futures Timeline** (`/demo/futures-timeline`)
   - Aging and maintenance visualization
   - Problem: Transformations change over time
   - Solution: 1, 5, 10+ year previews
   - Tech: Biomechanical aging models

3. **Aesthetic Co-Pilot** (`/demo/copilot`)
   - AI-guided transformation paths
   - Problem: Users don't know what's optimal
   - Solution: LLM-powered recommendations
   - Tech: Trained on 100K+ journeys

4. **Privacy-First Social** (`/demo/social`)
   - Ephemeral sharing with protection
   - Problem: Fear of screenshots and sharing
   - Solution: Private reaction rooms
   - Tech: Screenshot blocking, encryption

### Business Deep-Dives

5. **Market Analysis** (`/demo/market-analysis`)
   - Full TAM breakdown
   - Segments: B2C, B2B, Platform
   - Growth drivers
   - Market positioning

6. **Unit Economics** (`/demo/unit-economics`)
   - Detailed financial metrics
   - CAC, LTV, margins
   - Cohort retention curves
   - Breakeven analysis

## Data Flow

```
User Journey:
┌──────────────┐
│ Visit /demo  │
└──────┬───────┘
       │
       ▼
┌──────────────────┐
│ View main deck   │
│ (7 slides)       │
└──────┬───────────┘
       │
       ├─── Interested in feature? ──► /demo/[feature-name]
       │                                    │
       │                                    ├─ Read details
       │                                    ├─ View use cases
       │                                    └─ Return to demo
       │
       ├─── Want market data? ────────► /demo/market-analysis
       │                                    │
       │                                    └─ Deep dive into TAM
       │
       ├─── Need financials? ─────────► /demo/unit-economics
       │                                    │
       │                                    └─ Review metrics
       │
       └─── Ready to talk? ──────────► Contact (investors@magicmirror.ai)
```

## Investor Use Cases

### 1. Live Pitch Meeting
```
1. Navigate to /demo
2. Press F (fullscreen)
3. Press P (auto-play)
4. Deck runs through (~75s)
5. Pause for Q&A
6. Click deep-dives for specific questions
```

### 2. Email Follow-Up
```
1. Navigate to /demo
2. Click "Export PDF"
3. Send PDF + deep-dive links
   Example email:
   "Thanks for your time today. Attached is our deck.

   For more on our market opportunity:
   https://magicmirror.ai/demo/market-analysis

   For detailed unit economics:
   https://magicmirror.ai/demo/unit-economics"
```

### 3. Due Diligence
```
Share specific URLs based on investor focus:
- Product-focused: /demo/lighting-lens, /demo/copilot
- Market-focused: /demo/market-analysis
- Financial-focused: /demo/unit-economics
- Tech-focused: Deep-dive tech sections
```

## Component Architecture

### Main Demo Page
```typescript
DemoPage
├── Slide Container
│   ├── Progress Bar
│   ├── Current Slide (dynamic)
│   │   ├── HeroSlide
│   │   ├── ProblemSlide
│   │   ├── SolutionSlide
│   │   ├── DifferentiatorSlide (with links)
│   │   ├── MarketSlide (with link)
│   │   ├── TractionSlide (with link)
│   │   └── AskSlide
│   ├── Controls Bar
│   │   ├── Navigation (prev/play/next)
│   │   ├── Export PDF
│   │   └── Fullscreen
│   └── Slide Indicators
└── Keyboard Shortcuts Helper
```

### Deep-Dive Pages
```typescript
StepPage
├── Header (with back link)
├── Hero (icon + title)
├── Content Sections
│   ├── Problem
│   ├── Solution
│   ├── Use Cases (grid)
│   ├── Technology (list)
│   └── Competitive Advantage
└── Footer CTA (back + contact)
```

## Styling System

### Color Scheme
```css
Primary:   Cyan (#06B6D4) → Blue (#3B82F6)
Secondary: Purple (#A855F7)
Accent:    Green (#10B981)
Warning:   Yellow (#F59E0B)
Background: Slate (#020617)
Text:      White with opacity variants
```

### Key Classes
```css
.glass-card          → Frosted glass effect
.gradient-text       → Cyan-blue-purple gradient
.btn-primary         → Gradient button
.mirror-glow         → Glow effect
.card-hover          → Hover scale + shadow
```

## Performance Metrics

### Load Times
- Main demo page: < 2s
- Deep-dive pages: < 1s
- PDF export: 5-10s (full deck)

### Animation Performance
- Particle count: 100 (optimized)
- Frame rate target: 60 FPS
- GPU acceleration: Yes (transforms)

### Bundle Size Impact
- Demo pages: ~50KB (gzipped)
- Additional dependencies: html2canvas, jsPDF
- Total impact: ~150KB added to bundle

---

**Quick Start:** Navigate to `/demo` and press **F** then **P** for fullscreen auto-play presentation.
