'use client'

/**
 * Expression Mirror Component
 * See transformations under different expressions (neutral, smile, speaking, laughing)
 */

'use client'

import { useState, useEffect } from 'react'
import {
  Smile,
  Meh,
  Laugh,
  MessageCircle,
  Sparkles,
  Play,
  Pause,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Grid,
  SplitSquareVertical,
} from 'lucide-react'
import {
  ExpressionType,
  ExpressionMirror as ExpressionMirrorType,
} from '../types/features'

interface ExpressionMirrorProps {
  sourceImageUrl?: string
  transformedImageUrl?: string
  onExpressionChange?: (expression: ExpressionType) => void
}

const EXPRESSIONS: {
  type: ExpressionType
  label: string
  icon: React.ElementType
  description: string
}[] = [
  {
    type: 'neutral',
    label: 'Neutral',
    icon: Meh,
    description: 'Relaxed, natural expression',
  },
  {
    type: 'soft_smile',
    label: 'Soft Smile',
    icon: Smile,
    description: 'Gentle, approachable smile',
  },
  {
    type: 'full_smile',
    label: 'Full Smile',
    icon: Smile,
    description: 'Genuine, teeth-showing smile',
  },
  {
    type: 'speaking',
    label: 'Speaking',
    icon: MessageCircle,
    description: 'Mid-conversation expression',
  },
  {
    type: 'laughing',
    label: 'Laughing',
    icon: Laugh,
    description: 'Natural laughter',
  },
  {
    type: 'serious',
    label: 'Serious',
    icon: Meh,
    description: 'Professional, focused look',
  },
  {
    type: 'relaxed',
    label: 'Relaxed',
    icon: Sparkles,
    description: 'Calm, at-ease expression',
  },
]

// Animated expressions that loop
const ANIMATED_EXPRESSIONS: ExpressionType[] = ['speaking', 'laughing']

export default function ExpressionMirror({
  sourceImageUrl,
  transformedImageUrl,
  onExpressionChange,
}: ExpressionMirrorProps) {
  const [currentExpression, setCurrentExpression] = useState<ExpressionType>('neutral')
  const [comparisonExpressions, setComparisonExpressions] = useState<ExpressionType[]>([])
  const [viewMode, setViewMode] = useState<'single' | 'comparison' | 'carousel'>('single')
  const [isAnimating, setIsAnimating] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)
  const [carouselIndex, setCarouselIndex] = useState(0)
  const [expressionPreviews, setExpressionPreviews] = useState<Record<ExpressionType, string>>({} as Record<ExpressionType, string>)

  // Handle expression change
  const handleExpressionChange = (expression: ExpressionType) => {
    setCurrentExpression(expression)
    onExpressionChange?.(expression)

    // Simulate generating expression preview
    if (!expressionPreviews[expression]) {
      setIsGenerating(true)
      setTimeout(() => {
        setExpressionPreviews(prev => ({
          ...prev,
          [expression]: transformedImageUrl || sourceImageUrl || '',
        }))
        setIsGenerating(false)
      }, 1000)
    }
  }

  // Toggle expression in comparison view
  const toggleComparisonExpression = (expression: ExpressionType) => {
    setComparisonExpressions(prev => {
      if (prev.includes(expression)) {
        return prev.filter(e => e !== expression)
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), expression]
      }
      return [...prev, expression]
    })
  }

  // Carousel navigation
  const nextCarouselItem = () => {
    setCarouselIndex(prev => (prev + 1) % EXPRESSIONS.length)
    setCurrentExpression(EXPRESSIONS[(carouselIndex + 1) % EXPRESSIONS.length].type)
  }

  const prevCarouselItem = () => {
    setCarouselIndex(prev => (prev - 1 + EXPRESSIONS.length) % EXPRESSIONS.length)
    setCurrentExpression(EXPRESSIONS[(carouselIndex - 1 + EXPRESSIONS.length) % EXPRESSIONS.length].type)
  }

  // Auto-advance carousel
  useEffect(() => {
    let interval: NodeJS.Timeout
    if (viewMode === 'carousel' && isAnimating) {
      interval = setInterval(nextCarouselItem, 3000)
    }
    return () => clearInterval(interval)
  }, [viewMode, isAnimating, carouselIndex])

  const isAnimatedExpression = ANIMATED_EXPRESSIONS.includes(currentExpression)

  return (
    <div className="bg-gray-900 rounded-2xl overflow-hidden border border-gray-800">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-lg">
              <Smile className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Expression Mirror</h2>
              <p className="text-sm text-white/80">See your look in action</p>
            </div>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 bg-white/10 rounded-lg p-1">
            <button
              onClick={() => setViewMode('single')}
              className={`p-2 rounded-md transition-colors ${
                viewMode === 'single'
                  ? 'bg-white/20 text-white'
                  : 'text-white/60 hover:text-white'
              }`}
              title="Single view"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('comparison')}
              className={`p-2 rounded-md transition-colors ${
                viewMode === 'comparison'
                  ? 'bg-white/20 text-white'
                  : 'text-white/60 hover:text-white'
              }`}
              title="Comparison view"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('carousel')}
              className={`p-2 rounded-md transition-colors ${
                viewMode === 'carousel'
                  ? 'bg-white/20 text-white'
                  : 'text-white/60 hover:text-white'
              }`}
              title="Carousel view"
            >
              <SplitSquareVertical className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="p-4">
        {/* Expression Selector */}
        <div className="mb-4">
          <div className="text-sm text-gray-400 mb-3">Select Expression:</div>
          <div className="flex flex-wrap gap-2">
            {EXPRESSIONS.map(({ type, label, icon: Icon }) => (
              <button
                key={type}
                onClick={() => handleExpressionChange(type)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                  currentExpression === type
                    ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/25'
                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-sm">{label}</span>
                {ANIMATED_EXPRESSIONS.includes(type) && (
                  <span className="text-xs bg-white/20 px-1.5 py-0.5 rounded">
                    animated
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Single View */}
        {viewMode === 'single' && (
          <div className="relative aspect-[3/4] bg-gray-800 rounded-xl overflow-hidden">
            {sourceImageUrl || transformedImageUrl ? (
              <>
                <img
                  src={expressionPreviews[currentExpression] || transformedImageUrl || sourceImageUrl}
                  alt={`${currentExpression} expression`}
                  className={`w-full h-full object-cover transition-all duration-300 ${
                    isGenerating ? 'opacity-50 blur-sm' : ''
                  }`}
                />

                {/* Animated expression indicator */}
                {isAnimatedExpression && (
                  <div className="absolute bottom-4 left-4 right-4">
                    <div className="bg-gray-900/90 backdrop-blur-sm rounded-lg p-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                        <span className="text-sm text-gray-300">
                          {currentExpression === 'speaking' ? 'Speaking animation' : 'Laughing animation'}
                        </span>
                      </div>
                      <button
                        onClick={() => setIsAnimating(!isAnimating)}
                        className="p-1.5 rounded-md bg-gray-700 hover:bg-gray-600 text-white"
                      >
                        {isAnimating ? (
                          <Pause className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Expression label */}
                <div className="absolute top-4 left-4 bg-gray-900/80 backdrop-blur-sm rounded-lg px-3 py-1.5">
                  <span className="text-white font-medium capitalize">
                    {currentExpression.replace('_', ' ')}
                  </span>
                </div>

                {/* Generating indicator */}
                {isGenerating && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="bg-gray-900/90 px-4 py-2 rounded-lg flex items-center gap-2">
                      <RefreshCw className="w-5 h-5 text-purple-400 animate-spin" />
                      <span className="text-white">Generating expression...</span>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500">
                <Smile className="w-16 h-16 mb-2 opacity-50" />
                <p className="text-sm">Upload an image to see expressions</p>
              </div>
            )}
          </div>
        )}

        {/* Comparison View */}
        {viewMode === 'comparison' && (
          <div className="space-y-4">
            {/* Comparison selector */}
            <div className="bg-gray-800/50 rounded-lg p-3">
              <div className="text-sm text-gray-400 mb-2">
                Select up to 4 expressions to compare:
              </div>
              <div className="flex flex-wrap gap-2">
                {EXPRESSIONS.map(({ type, label, icon: Icon }) => (
                  <button
                    key={type}
                    onClick={() => toggleComparisonExpression(type)}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md text-sm transition-all ${
                      comparisonExpressions.includes(type)
                        ? 'bg-purple-500/30 border border-purple-500 text-purple-300'
                        : 'bg-gray-700/50 border border-gray-600 text-gray-400 hover:bg-gray-700'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Comparison grid */}
            <div className={`grid gap-3 ${
              comparisonExpressions.length <= 2 ? 'grid-cols-2' : 'grid-cols-2'
            }`}>
              {comparisonExpressions.length > 0 ? (
                comparisonExpressions.map(expression => (
                  <div key={expression} className="relative aspect-square bg-gray-800 rounded-xl overflow-hidden">
                    <img
                      src={expressionPreviews[expression] || transformedImageUrl || sourceImageUrl || ''}
                      alt={`${expression} expression`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 left-2 right-2 bg-gray-900/80 backdrop-blur-sm rounded-lg px-2 py-1 text-center">
                      <span className="text-sm text-white capitalize">
                        {expression.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-2 aspect-video bg-gray-800/50 rounded-xl flex items-center justify-center">
                  <p className="text-gray-500 text-sm">Select expressions above to compare</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Carousel View */}
        {viewMode === 'carousel' && (
          <div className="relative">
            <div className="aspect-[3/4] bg-gray-800 rounded-xl overflow-hidden">
              {sourceImageUrl || transformedImageUrl ? (
                <>
                  <img
                    src={expressionPreviews[EXPRESSIONS[carouselIndex].type] || transformedImageUrl || sourceImageUrl}
                    alt={`${EXPRESSIONS[carouselIndex].label} expression`}
                    className="w-full h-full object-cover transition-all duration-500"
                  />

                  {/* Expression info */}
                  <div className="absolute bottom-4 left-4 right-4">
                    <div className="bg-gray-900/90 backdrop-blur-sm rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          {(() => {
                            const Icon = EXPRESSIONS[carouselIndex].icon
                            return <Icon className="w-5 h-5 text-purple-400" />
                          })()}
                          <span className="text-lg font-semibold text-white">
                            {EXPRESSIONS[carouselIndex].label}
                          </span>
                        </div>
                        <button
                          onClick={() => setIsAnimating(!isAnimating)}
                          className="p-1.5 rounded-md bg-gray-700 hover:bg-gray-600 text-white"
                        >
                          {isAnimating ? (
                            <Pause className="w-4 h-4" />
                          ) : (
                            <Play className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      <p className="text-sm text-gray-400">
                        {EXPRESSIONS[carouselIndex].description}
                      </p>

                      {/* Progress dots */}
                      <div className="flex items-center justify-center gap-1.5 mt-3">
                        {EXPRESSIONS.map((_, index) => (
                          <button
                            key={index}
                            onClick={() => {
                              setCarouselIndex(index)
                              setCurrentExpression(EXPRESSIONS[index].type)
                            }}
                            className={`w-2 h-2 rounded-full transition-all ${
                              index === carouselIndex
                                ? 'bg-purple-500 w-6'
                                : 'bg-gray-600 hover:bg-gray-500'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500">
                  <Smile className="w-16 h-16 mb-2 opacity-50" />
                  <p className="text-sm">Upload an image to see expressions</p>
                </div>
              )}
            </div>

            {/* Navigation arrows */}
            <button
              onClick={prevCarouselItem}
              className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-gray-900/80 hover:bg-gray-800 text-white transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={nextCarouselItem}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-gray-900/80 hover:bg-gray-800 text-white transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Use Case Hint */}
        <div className="mt-4 bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-xl p-4 border border-purple-500/20">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-purple-400 mt-0.5" />
            <div>
              <h4 className="text-sm font-medium text-purple-300 mb-1">
                See Your Look in Real Life
              </h4>
              <p className="text-xs text-gray-400">
                Photos are static, but life isn't. See how your transformation looks when
                you're on a video call, laughing with friends, or giving a presentation.
                This helps set realistic expectations.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-gray-800/50 px-4 py-3 border-t border-gray-700">
        <p className="text-xs text-gray-500 text-center">
          Expression previews are AI-generated simulations for visualization purposes only.
        </p>
      </div>
    </div>
  )
}
