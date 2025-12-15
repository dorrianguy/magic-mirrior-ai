'use client'

import React, { useState } from 'react'
import {
  GitBranch,
  Clock,
  ArrowRight,
  Plus,
  Trash2,
  Eye,
  AlertTriangle,
  SplitSquareVertical,
  Maximize2,
  ChevronDown,
  ChevronUp,
  Edit2,
  Copy,
} from 'lucide-react'
import type {
  FuturesTimeline,
  FutureBranch,
  TimelineScenario,
} from '../types/features'

interface FuturesTimelineProps {
  timeline: FuturesTimeline
  onUpdateTimeline?: (timeline: FuturesTimeline) => void
  onCreateBranch?: (branch: Partial<FutureBranch>) => void
  onDeleteBranch?: (branchId: string) => void
  onToggleComparison?: (branchId: string) => void
}

const SCENARIO_LABELS: Record<TimelineScenario, string> = {
  baseline: 'Current State',
  aging_natural: 'Natural Aging',
  aging_with_procedure: 'With Procedure',
  weight_change: 'Weight Change',
  lifestyle_optimized: 'Optimized Lifestyle',
}

const SCENARIO_COLORS: Record<TimelineScenario, string> = {
  baseline: 'bg-gray-500',
  aging_natural: 'bg-blue-500',
  aging_with_procedure: 'bg-purple-500',
  weight_change: 'bg-orange-500',
  lifestyle_optimized: 'bg-green-500',
}

export default function FuturesTimeline({
  timeline,
  onUpdateTimeline,
  onCreateBranch,
  onDeleteBranch,
  onToggleComparison,
}: FuturesTimelineProps) {
  const [expandedBranches, setExpandedBranches] = useState<Set<string>>(new Set())
  const [showCreateBranch, setShowCreateBranch] = useState(false)
  const [newBranchData, setNewBranchData] = useState<Partial<FutureBranch>>({
    name: '',
    description: '',
    yearsAhead: 5,
    scenarios: ['baseline', 'aging_natural'],
    modifications: {
      procedures: [],
      lifestyle: [],
      styling: [],
    },
  })

  const toggleBranchExpansion = (branchId: string) => {
    const newExpanded = new Set(expandedBranches)
    if (newExpanded.has(branchId)) {
      newExpanded.delete(branchId)
    } else {
      newExpanded.add(branchId)
    }
    setExpandedBranches(newExpanded)
  }

  const handleCreateBranch = () => {
    if (onCreateBranch && newBranchData.name) {
      onCreateBranch(newBranchData)
      setShowCreateBranch(false)
      setNewBranchData({
        name: '',
        description: '',
        yearsAhead: 5,
        scenarios: ['baseline', 'aging_natural'],
        modifications: {
          procedures: [],
          lifestyle: [],
          styling: [],
        },
      })
    }
  }

  const activeBranches = timeline.branches.filter((b) =>
    timeline.activeBranches.includes(b.id)
  )

  return (
    <div className="w-full space-y-6">
      {/* Header with Disclaimer */}
      <div className="bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl p-6 shadow-glow-blue">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 rounded-lg p-3">
              <GitBranch className="h-8 w-8 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">
                Aesthetic Futures Timeline
              </h2>
              <p className="text-blue-100 mt-1">
                Visualize and compare different paths side by side
              </p>
            </div>
          </div>
        </div>

        {/* Critical Disclaimer */}
        <div className="bg-yellow-500/20 border border-yellow-400/50 rounded-lg p-4 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-yellow-300 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-white">
            <p className="font-semibold mb-1">Visual Education Only</p>
            <p className="text-yellow-100">
              These projections are AI-generated visualizations for educational
              purposes. They are NOT medical predictions, guarantees, or professional
              advice. Always consult qualified medical professionals for actual
              procedures and outcomes.
            </p>
          </div>
        </div>
      </div>

      {/* Baseline Reference */}
      <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
        <div className="flex items-center gap-3 mb-4">
          <div className="bg-gray-100 rounded-lg p-2">
            <Clock className="h-5 w-5 text-gray-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Baseline Reference</h3>
            <p className="text-sm text-gray-500">
              Starting point: {new Date(timeline.baselineDate).toLocaleDateString()}
            </p>
          </div>
        </div>
        <div className="relative w-full max-w-sm">
          <img
            src={timeline.baselineImageUrl}
            alt="Baseline"
            className="w-full rounded-lg shadow-md"
          />
          <div className="absolute top-3 left-3 bg-gray-900/80 backdrop-blur-sm px-3 py-1.5 rounded-full">
            <span className="text-xs font-medium text-white">Current State</span>
          </div>
        </div>
      </div>

      {/* Comparison View */}
      {activeBranches.length > 0 && (
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <SplitSquareVertical className="h-5 w-5 text-blue-600" />
              <h3 className="font-semibold text-gray-900">
                Side-by-Side Comparison
              </h3>
              <span className="text-sm text-gray-500">
                ({activeBranches.length} paths)
              </span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() =>
                  onUpdateTimeline?.({
                    ...timeline,
                    comparisonMode: 'split',
                  })
                }
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  timeline.comparisonMode === 'split'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Split
              </button>
              <button
                onClick={() =>
                  onUpdateTimeline?.({
                    ...timeline,
                    comparisonMode: 'slider',
                  })
                }
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  timeline.comparisonMode === 'slider'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Slider
              </button>
              <button
                onClick={() =>
                  onUpdateTimeline?.({
                    ...timeline,
                    comparisonMode: 'carousel',
                  })
                }
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  timeline.comparisonMode === 'carousel'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Carousel
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeBranches.map((branch) => (
              <div
                key={branch.id}
                className="border-2 border-blue-200 rounded-lg p-4 bg-blue-50/50"
              >
                <div className="mb-3">
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-semibold text-gray-900">{branch.name}</h4>
                    <button
                      onClick={() => onToggleComparison?.(branch.id)}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-sm text-gray-600">{branch.description}</p>
                  <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                    <Clock className="h-3 w-3" />
                    <span>{branch.yearsAhead} years ahead</span>
                  </div>
                </div>

                {branch.previews.length > 0 && (
                  <div className="relative mb-3">
                    <img
                      src={branch.previews[0].imageUrl}
                      alt={branch.name}
                      className="w-full rounded-lg shadow-md"
                    />
                    <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-full">
                      <span className="text-xs font-medium text-gray-700">
                        {branch.confidenceScore}% confidence
                      </span>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {branch.scenarios.map((scenario) => (
                    <div
                      key={scenario}
                      className="flex items-center gap-2 text-xs"
                    >
                      <div
                        className={`w-2 h-2 rounded-full ${SCENARIO_COLORS[scenario]}`}
                      />
                      <span className="text-gray-700">
                        {SCENARIO_LABELS[scenario]}
                      </span>
                    </div>
                  ))}
                </div>

                {branch.aiNotes && (
                  <div className="mt-3 p-3 bg-white rounded-lg border border-gray-200">
                    <p className="text-xs text-gray-600 italic">{branch.aiNotes}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Branch Tree Visualization */}
      <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <GitBranch className="h-5 w-5 text-blue-600" />
            <h3 className="font-semibold text-gray-900">Future Branches</h3>
            <span className="text-sm text-gray-500">
              ({timeline.branches.length} scenarios)
            </span>
          </div>
          <button
            onClick={() => setShowCreateBranch(!showCreateBranch)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span className="text-sm font-medium">New Branch</span>
          </button>
        </div>

        {/* Create Branch Form */}
        {showCreateBranch && (
          <div className="mb-6 p-6 bg-blue-50 rounded-lg border-2 border-blue-200">
            <h4 className="font-semibold text-gray-900 mb-4">
              Create New Future Branch
            </h4>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Branch Name
                </label>
                <input
                  type="text"
                  value={newBranchData.name || ''}
                  onChange={(e) =>
                    setNewBranchData({ ...newBranchData, name: e.target.value })
                  }
                  placeholder="e.g., No Surgery + Posture + Styling"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={newBranchData.description || ''}
                  onChange={(e) =>
                    setNewBranchData({
                      ...newBranchData,
                      description: e.target.value,
                    })
                  }
                  placeholder="What makes this path unique?"
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Years Ahead: {newBranchData.yearsAhead}
                </label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={newBranchData.yearsAhead || 5}
                  onChange={(e) =>
                    setNewBranchData({
                      ...newBranchData,
                      yearsAhead: parseInt(e.target.value),
                    })
                  }
                  className="w-full"
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleCreateBranch}
                  disabled={!newBranchData.name}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Create Branch
                </button>
                <button
                  onClick={() => setShowCreateBranch(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Branch List */}
        <div className="space-y-4">
          {timeline.branches.map((branch) => {
            const isExpanded = expandedBranches.has(branch.id)
            const isActive = timeline.activeBranches.includes(branch.id)

            return (
              <div
                key={branch.id}
                className={`border-2 rounded-lg transition-all ${
                  isActive
                    ? 'border-blue-400 bg-blue-50/50'
                    : 'border-gray-200 bg-white'
                }`}
              >
                {/* Branch Header */}
                <div className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <button
                          onClick={() => toggleBranchExpansion(branch.id)}
                          className="text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-5 w-5" />
                          ) : (
                            <ChevronDown className="h-5 w-5" />
                          )}
                        </button>
                        <h4 className="font-semibold text-gray-900">
                          {branch.name}
                        </h4>
                        {branch.parentBranchId && (
                          <div className="flex items-center gap-1 text-xs text-gray-500">
                            <ArrowRight className="h-3 w-3" />
                            <span>branched from parent</span>
                          </div>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 ml-8">
                        {branch.description}
                      </p>
                      <div className="flex items-center gap-4 mt-2 ml-8">
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          <Clock className="h-3 w-3" />
                          <span>{branch.yearsAhead} years</span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          <span className="font-medium">
                            {branch.confidenceScore}%
                          </span>
                          <span>confidence</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onToggleComparison?.(branch.id)}
                        className={`p-2 rounded-lg transition-colors ${
                          isActive
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                        title={
                          isActive ? 'Remove from comparison' : 'Add to comparison'
                        }
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors"
                        title="Duplicate branch"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => onDeleteBranch?.(branch.id)}
                        className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                        title="Delete branch"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="border-t border-gray-200 p-4 bg-gray-50/50">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Modifications */}
                      <div className="space-y-4">
                        <div>
                          <h5 className="text-sm font-semibold text-gray-700 mb-2">
                            Procedures
                          </h5>
                          {branch.modifications.procedures.length > 0 ? (
                            <ul className="space-y-1">
                              {branch.modifications.procedures.map((proc, idx) => (
                                <li
                                  key={idx}
                                  className="text-sm text-gray-600 flex items-start gap-2"
                                >
                                  <span className="text-purple-500 mt-1">•</span>
                                  <span>{proc}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-sm text-gray-400 italic">
                              No procedures
                            </p>
                          )}
                        </div>

                        <div>
                          <h5 className="text-sm font-semibold text-gray-700 mb-2">
                            Lifestyle Changes
                          </h5>
                          {branch.modifications.lifestyle.length > 0 ? (
                            <ul className="space-y-1">
                              {branch.modifications.lifestyle.map((change, idx) => (
                                <li
                                  key={idx}
                                  className="text-sm text-gray-600 flex items-start gap-2"
                                >
                                  <span className="text-green-500 mt-1">•</span>
                                  <span>{change}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-sm text-gray-400 italic">
                              No lifestyle changes
                            </p>
                          )}
                        </div>

                        <div>
                          <h5 className="text-sm font-semibold text-gray-700 mb-2">
                            Styling Adjustments
                          </h5>
                          {branch.modifications.styling.length > 0 ? (
                            <ul className="space-y-1">
                              {branch.modifications.styling.map((style, idx) => (
                                <li
                                  key={idx}
                                  className="text-sm text-gray-600 flex items-start gap-2"
                                >
                                  <span className="text-blue-500 mt-1">•</span>
                                  <span>{style}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-sm text-gray-400 italic">
                              No styling changes
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Previews */}
                      <div>
                        <h5 className="text-sm font-semibold text-gray-700 mb-2">
                          Preview Gallery
                        </h5>
                        {branch.previews.length > 0 ? (
                          <div className="space-y-3">
                            {branch.previews.map((preview, idx) => (
                              <div key={idx} className="relative">
                                <img
                                  src={preview.imageUrl}
                                  alt={`Preview ${idx + 1}`}
                                  className="w-full rounded-lg shadow-md"
                                />
                                <div className="absolute bottom-2 left-2 bg-black/70 backdrop-blur-sm px-2 py-1 rounded">
                                  <span className="text-xs text-white">
                                    {preview.expression} • {preview.lightingPreset}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="bg-gray-100 rounded-lg p-8 text-center">
                            <Maximize2 className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                            <p className="text-sm text-gray-500">
                              No previews generated yet
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* AI Notes */}
                    {branch.aiNotes && (
                      <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="flex items-start gap-3">
                          <div className="bg-blue-200 rounded p-1">
                            <Edit2 className="h-4 w-4 text-blue-700" />
                          </div>
                          <div className="flex-1">
                            <h5 className="text-sm font-semibold text-gray-900 mb-1">
                              AI Analysis
                            </h5>
                            <p className="text-sm text-gray-700">{branch.aiNotes}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Scenarios */}
                    <div className="mt-4">
                      <h5 className="text-sm font-semibold text-gray-700 mb-2">
                        Included Scenarios
                      </h5>
                      <div className="flex flex-wrap gap-2">
                        {branch.scenarios.map((scenario) => (
                          <div
                            key={scenario}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium text-white ${SCENARIO_COLORS[scenario]}`}
                          >
                            {SCENARIO_LABELS[scenario]}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}

          {timeline.branches.length === 0 && (
            <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
              <GitBranch className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 font-medium mb-2">
                No future branches yet
              </p>
              <p className="text-sm text-gray-500 mb-4">
                Create your first scenario to explore different aesthetic paths
              </p>
              <button
                onClick={() => setShowCreateBranch(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Create First Branch
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Educational Footer */}
      <div className="bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl p-6 border border-gray-200">
        <h4 className="font-semibold text-gray-900 mb-3">
          How to Use the Futures Timeline
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-700">
          <div className="flex items-start gap-3">
            <div className="bg-blue-100 rounded-lg p-2 flex-shrink-0">
              <GitBranch className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <p className="font-medium mb-1">Create Branches</p>
              <p className="text-gray-600">
                Explore different combinations of procedures, lifestyle, and styling
                changes
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="bg-purple-100 rounded-lg p-2 flex-shrink-0">
              <SplitSquareVertical className="h-4 w-4 text-purple-600" />
            </div>
            <div>
              <p className="font-medium mb-1">Compare Side-by-Side</p>
              <p className="text-gray-600">
                View multiple paths together to see differences and make informed
                decisions
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="bg-green-100 rounded-lg p-2 flex-shrink-0">
              <Clock className="h-4 w-4 text-green-600" />
            </div>
            <div>
              <p className="font-medium mb-1">Think Long-Term</p>
              <p className="text-gray-600">
                Visualize outcomes over 5-10 years to reduce impulsive decisions
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
