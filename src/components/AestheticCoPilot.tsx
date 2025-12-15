'use client'

import React, { useState } from 'react'
import { Scissors, Sparkles, Heart, ChevronDown, ChevronUp, Info } from 'lucide-react'
import { PathOption, AestheticGoal, PathType, CoPilotSession } from '../types/features'

interface AestheticCoPilotProps {
  session: CoPilotSession
  onPathSelect: (pathId: string) => void
  onCompare: (pathIds: string[]) => void
}

const PATH_ICONS: Record<PathType, React.ComponentType<{ className?: string }>> = {
  surgical: Scissors,
  non_surgical_procedure: Scissors,
  styling: Sparkles,
  lifestyle: Heart,
}

const COST_LABELS: Record<PathOption['costIndicator'], { label: string; color: string }> = {
  free: { label: 'Free', color: 'text-green-500' },
  low: { label: '$', color: 'text-green-400' },
  medium: { label: '$$', color: 'text-yellow-500' },
  high: { label: '$$$', color: 'text-orange-500' },
  very_high: { label: '$$$$', color: 'text-red-500' },
}

const PATH_TYPE_LABELS: Record<PathType, { label: string; description: string; color: string }> = {
  surgical: {
    label: 'Surgical',
    description: 'Procedural intervention',
    color: 'from-purple-500 to-pink-500',
  },
  non_surgical_procedure: {
    label: 'Non-Surgical Procedure',
    description: 'Fillers, botox, treatments',
    color: 'from-purple-400 to-purple-600',
  },
  styling: {
    label: 'Styling',
    description: 'Hair, makeup, accessories',
    color: 'from-cyan-500 to-blue-500',
  },
  lifestyle: {
    label: 'Lifestyle',
    description: 'Posture, expression, habits',
    color: 'from-green-500 to-emerald-500',
  },
}

const PathCard: React.FC<{
  path: PathOption
  isSelected: boolean
  onSelect: () => void
}> = ({ path, isSelected, onSelect }) => {
  const [showDetails, setShowDetails] = useState(false)
  const Icon = PATH_ICONS[path.pathType]
  const typeInfo = PATH_TYPE_LABELS[path.pathType]
  const costInfo = COST_LABELS[path.costIndicator]

  return (
    <div
      className={`
        relative rounded-2xl overflow-hidden border-2 transition-all duration-300
        ${
          isSelected
            ? 'border-brand-blue shadow-glow-blue scale-[1.02]'
            : 'border-gray-700 hover:border-gray-600'
        }
        bg-gradient-to-b from-gray-800 to-gray-900
      `}
      onClick={onSelect}
    >
      {/* Preview Image */}
      <div className="relative aspect-[4/5] overflow-hidden bg-gray-900">
        {path.previewImageUrl ? (
          <img
            src={path.previewImageUrl}
            alt={path.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Icon className="w-24 h-24 text-gray-700" />
          </div>
        )}

        {/* Path Type Badge */}
        <div className="absolute top-3 left-3 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-sm">
          <Icon className="w-4 h-4 text-white" />
          <span className="text-xs font-medium text-white">{typeInfo.label}</span>
        </div>

        {/* Effectiveness Score */}
        <div className="absolute top-3 right-3 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-sm">
          <span className="text-xs font-bold text-white">{path.effectivenessScore}% Match</span>
        </div>

        {/* Cost Indicator */}
        <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-sm">
          <span className={`text-sm font-bold ${costInfo.color}`}>{costInfo.label}</span>
        </div>
      </div>

      {/* Content */}
      <div className="p-5 space-y-4">
        {/* Title */}
        <div>
          <h3 className="text-xl font-bold text-white mb-1">{path.name}</h3>
          <p className="text-sm text-gray-400">{path.description}</p>
        </div>

        {/* AI Explanation */}
        <div className="flex gap-2 p-3 rounded-lg bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-blue-500/20">
          <Info className="w-5 h-5 text-brand-cyan flex-shrink-0 mt-0.5" />
          <p className="text-sm text-gray-300 leading-relaxed">{path.aiExplanation}</p>
        </div>

        {/* Quick Summary */}
        <div className="grid grid-cols-2 gap-3">
          {/* Pros Preview */}
          <div className="space-y-1">
            <h4 className="text-xs font-semibold text-green-400 uppercase tracking-wider">
              Pros
            </h4>
            <ul className="space-y-1">
              {path.pros.slice(0, 2).map((pro, idx) => (
                <li key={idx} className="text-xs text-gray-400 flex items-start gap-1">
                  <span className="text-green-500 mt-0.5">•</span>
                  <span className="line-clamp-1">{pro}</span>
                </li>
              ))}
              {path.pros.length > 2 && (
                <li className="text-xs text-gray-500">+{path.pros.length - 2} more</li>
              )}
            </ul>
          </div>

          {/* Cons Preview */}
          <div className="space-y-1">
            <h4 className="text-xs font-semibold text-red-400 uppercase tracking-wider">Cons</h4>
            <ul className="space-y-1">
              {path.cons.slice(0, 2).map((con, idx) => (
                <li key={idx} className="text-xs text-gray-400 flex items-start gap-1">
                  <span className="text-red-500 mt-0.5">•</span>
                  <span className="line-clamp-1">{con}</span>
                </li>
              ))}
              {path.cons.length > 2 && (
                <li className="text-xs text-gray-500">+{path.cons.length - 2} more</li>
              )}
            </ul>
          </div>
        </div>

        {/* Details Toggle */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            setShowDetails(!showDetails)
          }}
          className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-gray-800 hover:bg-gray-700 transition-colors text-gray-300 text-sm font-medium"
        >
          {showDetails ? (
            <>
              <span>Hide Details</span>
              <ChevronUp className="w-4 h-4" />
            </>
          ) : (
            <>
              <span>Show Full Details</span>
              <ChevronDown className="w-4 h-4" />
            </>
          )}
        </button>

        {/* Expanded Details */}
        {showDetails && (
          <div className="space-y-4 pt-4 border-t border-gray-700 animate-fade-in">
            {/* Path-specific details */}
            {path.details.procedureName && (
              <div>
                <h4 className="text-sm font-semibold text-gray-400 mb-2">Procedure</h4>
                <p className="text-sm text-white">{path.details.procedureName}</p>
              </div>
            )}

            {path.details.recoveryTime && (
              <div>
                <h4 className="text-sm font-semibold text-gray-400 mb-2">Recovery Time</h4>
                <p className="text-sm text-white">{path.details.recoveryTime}</p>
              </div>
            )}

            {path.details.permanence && (
              <div>
                <h4 className="text-sm font-semibold text-gray-400 mb-2">Duration</h4>
                <p className="text-sm text-white capitalize">
                  {path.details.permanence.replace('_', ' ')}
                </p>
              </div>
            )}

            {path.details.stylingChanges && path.details.stylingChanges.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-gray-400 mb-2">Styling Changes</h4>
                <ul className="space-y-1">
                  {path.details.stylingChanges.map((change, idx) => (
                    <li key={idx} className="text-sm text-white flex items-start gap-2">
                      <Sparkles className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                      {change}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {path.details.productsNeeded && path.details.productsNeeded.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-gray-400 mb-2">Products Needed</h4>
                <ul className="space-y-1">
                  {path.details.productsNeeded.map((product, idx) => (
                    <li key={idx} className="text-sm text-white">
                      • {product}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {path.details.habitChanges && path.details.habitChanges.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-gray-400 mb-2">Habit Changes</h4>
                <ul className="space-y-1">
                  {path.details.habitChanges.map((habit, idx) => (
                    <li key={idx} className="text-sm text-white flex items-start gap-2">
                      <Heart className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
                      {habit}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {path.details.timeToResults && (
              <div>
                <h4 className="text-sm font-semibold text-gray-400 mb-2">Time to Results</h4>
                <p className="text-sm text-white">{path.details.timeToResults}</p>
              </div>
            )}

            {/* Full Pros List */}
            <div>
              <h4 className="text-sm font-semibold text-green-400 mb-2">All Benefits</h4>
              <ul className="space-y-2">
                {path.pros.map((pro, idx) => (
                  <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                    <span className="text-green-500 font-bold mt-0.5">✓</span>
                    {pro}
                  </li>
                ))}
              </ul>
            </div>

            {/* Full Cons List */}
            <div>
              <h4 className="text-sm font-semibold text-red-400 mb-2">All Considerations</h4>
              <ul className="space-y-2">
                {path.cons.map((con, idx) => (
                  <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                    <span className="text-red-500 font-bold mt-0.5">⚠</span>
                    {con}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Selection Overlay */}
      {isSelected && (
        <div className="absolute inset-0 pointer-events-none border-4 border-brand-blue rounded-2xl animate-pulse-glow" />
      )}
    </div>
  )
}

export const AestheticCoPilot: React.FC<AestheticCoPilotProps> = ({
  session,
  onPathSelect,
  onCompare,
}) => {
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(
    session.goals[0]?.id || null
  )
  const [selectedPathIds, setSelectedPathIds] = useState<string[]>(session.selectedPaths || [])

  const currentGoal = session.goals.find((g) => g.id === selectedGoalId)
  const pathsForGoal = session.pathOptions.filter((p) => p.goalId === selectedGoalId)

  // Group paths by type for the current goal
  const pathsByType = {
    surgical: pathsForGoal.filter(
      (p) => p.pathType === 'surgical' || p.pathType === 'non_surgical_procedure'
    )[0],
    styling: pathsForGoal.find((p) => p.pathType === 'styling'),
    lifestyle: pathsForGoal.find((p) => p.pathType === 'lifestyle'),
  }

  const handlePathSelect = (pathId: string) => {
    const newSelection = selectedPathIds.includes(pathId)
      ? selectedPathIds.filter((id) => id !== pathId)
      : [...selectedPathIds, pathId]

    setSelectedPathIds(newSelection)
    onPathSelect(pathId)
  }

  const handleCompare = () => {
    onCompare(selectedPathIds)
  }

  return (
    <div className="w-full min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900">
      {/* Header */}
      <div className="px-6 py-8 border-b border-gray-700">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-4xl font-bold text-white mb-3 bg-gradient-to-r from-brand-blue via-brand-cyan to-brand-purple bg-clip-text text-transparent">
            Aesthetic Co-Pilot
          </h1>
          <p className="text-gray-400 text-lg">
            Same goal, different paths. Explore surgical, styling, and lifestyle approaches.
          </p>
        </div>
      </div>

      {/* Goal Selection */}
      <div className="px-6 py-6 border-b border-gray-700 bg-gray-800/50">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Select Your Goal
          </h2>
          <div className="flex flex-wrap gap-3">
            {session.goals.map((goal) => (
              <button
                key={goal.id}
                onClick={() => setSelectedGoalId(goal.id)}
                className={`
                  px-5 py-3 rounded-xl font-medium transition-all duration-200
                  ${
                    selectedGoalId === goal.id
                      ? 'bg-gradient-to-r from-brand-blue to-brand-cyan text-white shadow-glow-blue'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }
                `}
              >
                <div className="flex items-center gap-2">
                  <span>{goal.description}</span>
                  {goal.userPriority > 3 && (
                    <span className="px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-400 text-xs font-bold">
                      High Priority
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Path Comparison Cards */}
      {currentGoal && (
        <div className="px-6 py-12">
          <div className="max-w-7xl mx-auto">
            {/* Section Title */}
            <div className="mb-8 text-center">
              <h2 className="text-3xl font-bold text-white mb-2">
                Three Paths to "{currentGoal.description}"
              </h2>
              <p className="text-gray-400">
                Each approach has unique benefits and considerations. Select paths to compare.
              </p>
            </div>

            {/* 3-Column Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {pathsByType.surgical && (
                <PathCard
                  path={pathsByType.surgical}
                  isSelected={selectedPathIds.includes(pathsByType.surgical!.id)}
                  onSelect={() => handlePathSelect(pathsByType.surgical!.id)}
                />
              )}

              {pathsByType.styling && (
                <PathCard
                  path={pathsByType.styling}
                  isSelected={selectedPathIds.includes(pathsByType.styling!.id)}
                  onSelect={() => handlePathSelect(pathsByType.styling!.id)}
                />
              )}

              {pathsByType.lifestyle && (
                <PathCard
                  path={pathsByType.lifestyle}
                  isSelected={selectedPathIds.includes(pathsByType.lifestyle!.id)}
                  onSelect={() => handlePathSelect(pathsByType.lifestyle!.id)}
                />
              )}
            </div>

            {/* Compare Button */}
            {selectedPathIds.length >= 2 && (
              <div className="flex justify-center animate-fade-in-up">
                <button
                  onClick={handleCompare}
                  className="px-8 py-4 rounded-xl bg-gradient-to-r from-brand-blue to-brand-cyan text-white font-bold text-lg shadow-glow-blue hover:shadow-glow-blue-lg transition-all duration-300 hover:scale-105"
                >
                  Compare {selectedPathIds.length} Selected Paths
                </button>
              </div>
            )}

            {/* Info Banner */}
            <div className="mt-12 p-6 rounded-2xl bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20">
              <div className="flex gap-4">
                <Info className="w-6 h-6 text-purple-400 flex-shrink-0 mt-0.5" />
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-white">
                    Visual Framing Only - Not Medical Advice
                  </h3>
                  <p className="text-gray-300 leading-relaxed">
                    Magic Mirror shows you how different approaches might look visually. This is
                    educational exploration, not medical guidance. Always consult licensed
                    professionals for any procedures or treatments.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!currentGoal && (
        <div className="px-6 py-24 text-center">
          <Sparkles className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-2xl font-bold text-gray-400 mb-2">No Goals Selected</h3>
          <p className="text-gray-500">Select a goal above to explore your options.</p>
        </div>
      )}
    </div>
  )
}

export default AestheticCoPilot
