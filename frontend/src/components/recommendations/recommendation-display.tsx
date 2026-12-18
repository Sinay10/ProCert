'use client'

import { useState } from 'react'
import {
  Clock,
  BookOpen,
  Target,
  TrendingUp,
  Star,
  ChevronRight,
  ThumbsUp,
  ThumbsDown,
  Check,
} from 'lucide-react'
import { StudyRecommendation } from '@/types/api'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

interface RecommendationDisplayProps {
  recommendations: StudyRecommendation[]
  onRecommendationClick: (recommendation: StudyRecommendation) => void
  onFeedback: (recommendationId: string, feedback: 'helpful' | 'not_helpful' | 'completed') => void
  loading?: boolean
}

const getRecommendationIcon = (type: string) => {
  switch (type) {
    case 'content':
      return <BookOpen className="w-4 h-4 text-secondary-500" strokeWidth={1.75} />
    case 'quiz':
      return <Target className="w-4 h-4 text-secondary-500" strokeWidth={1.75} />
    case 'review':
      return <TrendingUp className="w-4 h-4 text-secondary-500" strokeWidth={1.75} />
    default:
      return <Star className="w-4 h-4 text-secondary-500" strokeWidth={1.75} />
  }
}

const getPriorityColor = (priority: number) => {
  if (priority >= 8) return 'bg-primary-50 text-primary-700 border-primary-200/80'
  if (priority >= 6) return 'bg-secondary-100 text-secondary-700 border-secondary-200'
  return 'bg-white text-secondary-600 border-secondary-200'
}

const getPriorityLabel = (priority: number) => {
  if (priority >= 8) return 'High Priority'
  if (priority >= 6) return 'Medium Priority'
  if (priority >= 4) return 'Low Priority'
  return 'Optional'
}

export function RecommendationDisplay({
  recommendations,
  onRecommendationClick,
  onFeedback,
  loading = false,
}: RecommendationDisplayProps) {
  const [expandedRecommendations, setExpandedRecommendations] = useState<Set<string>>(new Set())

  const toggleExpanded = (recommendationId: string) => {
    const newExpanded = new Set(expandedRecommendations)
    if (newExpanded.has(recommendationId)) {
      newExpanded.delete(recommendationId)
    } else {
      newExpanded.add(recommendationId)
    }
    setExpandedRecommendations(newExpanded)
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="p-5" data-testid="loading-skeleton">
            <div className="animate-pulse">
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-4 h-4 bg-secondary-200 rounded"></div>
                <div className="h-4 bg-secondary-200 rounded w-1/4"></div>
              </div>
              <div className="h-4 bg-secondary-100 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-secondary-100 rounded w-1/2"></div>
            </div>
          </Card>
        ))}
      </div>
    )
  }

  if (recommendations.length === 0) {
    return (
      <Card className="p-8 text-center">
        <Star className="w-9 h-9 text-secondary-300 mx-auto mb-3" strokeWidth={1.5} />
        <h3 className="text-base font-semibold text-secondary-900 mb-1">
          No Recommendations Available
        </h3>
        <p className="text-sm text-secondary-500">
          Complete some quizzes or interact with the chatbot to get personalized study recommendations.
        </p>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-secondary-900">Study Recommendations</h2>
        <div className="text-xs font-mono text-secondary-500">
          {recommendations.length} recommendation{recommendations.length !== 1 ? 's' : ''} available
        </div>
      </div>

      {recommendations.map((recommendation) => {
        const isExpanded = expandedRecommendations.has(recommendation.recommendation_id)

        return (
          <Card key={recommendation.recommendation_id} className="p-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5 mb-2">
                  {getRecommendationIcon(recommendation.type)}
                  <span className="text-sm font-semibold text-secondary-900 capitalize">
                    {recommendation.type} Recommendation
                  </span>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-medium rounded-md border ${getPriorityColor(
                      recommendation.priority
                    )}`}
                  >
                    {getPriorityLabel(recommendation.priority)}
                  </span>
                </div>

                <p className="text-sm text-secondary-700 leading-relaxed mb-3">
                  {recommendation.reasoning}
                </p>

                <div className="flex items-center gap-4 text-xs font-mono text-secondary-500">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-secondary-400" />
                    {recommendation.estimated_time} min
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Target className="w-3.5 h-3.5 text-secondary-400" />
                    Priority: {recommendation.priority}/10
                  </span>
                </div>

                {isExpanded && (
                  <div className="mt-4 p-3.5 bg-secondary-50/70 border border-secondary-200/70 rounded-lg">
                    <h4 className="text-xs font-semibold text-secondary-900 mb-1">
                      Why this recommendation?
                    </h4>
                    <p className="text-xs text-secondary-600 leading-relaxed mb-2">
                      This recommendation is based on your recent performance patterns and learning goals.
                      It targets domains with the highest score lift before exam day.
                    </p>
                    {recommendation.content_id && (
                      <div className="text-xs text-secondary-500 font-mono">
                        <strong className="font-sans text-secondary-700">Content ID:</strong>{' '}
                        {recommendation.content_id}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex sm:flex-col gap-2 flex-shrink-0">
                <Button
                  onClick={() => onRecommendationClick(recommendation)}
                  size="sm"
                  className="text-xs gap-1"
                >
                  Start <ChevronRight className="w-3.5 h-3.5" />
                </Button>
                <Button
                  onClick={() => toggleExpanded(recommendation.recommendation_id)}
                  variant="outline"
                  size="sm"
                  className="text-xs"
                >
                  {isExpanded ? 'Less Info' : 'More Info'}
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3.5 border-t border-secondary-200/70">
              <div className="text-xs font-mono text-secondary-400">
                Created {new Date(recommendation.created_at).toLocaleDateString()}
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  onClick={() => onFeedback(recommendation.recommendation_id, 'helpful')}
                  variant="ghost"
                  size="sm"
                  className="text-xs gap-1.5 h-7 px-2.5"
                >
                  <ThumbsUp className="w-3 h-3" />
                  Helpful
                </Button>
                <Button
                  onClick={() => onFeedback(recommendation.recommendation_id, 'not_helpful')}
                  variant="ghost"
                  size="sm"
                  className="text-xs gap-1.5 h-7 px-2.5"
                >
                  <ThumbsDown className="w-3 h-3" />
                  Not Helpful
                </Button>
                <Button
                  onClick={() => onFeedback(recommendation.recommendation_id, 'completed')}
                  variant="ghost"
                  size="sm"
                  className="text-xs gap-1.5 h-7 px-2.5"
                >
                  <Check className="w-3 h-3" />
                  Completed
                </Button>
              </div>
            </div>
          </Card>
        )
      })}
    </div>
  )
}
