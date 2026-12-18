'use client'

import { useState } from 'react'
import { Play, Pause, CheckCircle2, Clock, BookOpen, Target, Calendar, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

interface ActiveStudyPath {
  id: string
  title: string
  certification: string
  startedAt: string
  lastAccessedAt: string
  totalTopics: number
  completedTopics: number
  currentTopic: string
  estimatedTimeRemaining: number
  status: 'active' | 'paused' | 'completed'
  progressPercentage: number
  topics: Array<{
    id: string
    title: string
    status: 'completed' | 'current' | 'locked'
    completedAt?: string
    timeSpent?: number
  }>
}

interface ActiveStudyPathsProps {
  onContinuePath: (pathId: string) => void
  onPausePath: (pathId: string) => void
  onCompletePath: (pathId: string) => void
  activePaths?: ActiveStudyPath[]
  loading?: boolean
}

const mockActivePaths: ActiveStudyPath[] = [
  {
    id: 'path-1',
    title: 'AWS Solutions Architect Associate Study Path',
    certification: 'SAA',
    startedAt: '2025-08-10T10:00:00Z',
    lastAccessedAt: '2025-08-18T14:30:00Z',
    totalTopics: 8,
    completedTopics: 3,
    currentTopic: 'VPC Networking Fundamentals',
    estimatedTimeRemaining: 180,
    status: 'active',
    progressPercentage: 37.5,
    topics: [
      { id: 'topic-1', title: 'EC2 Fundamentals', status: 'completed', completedAt: '2025-08-10T12:00:00Z', timeSpent: 45 },
      { id: 'topic-2', title: 'S3 Storage Basics', status: 'completed', completedAt: '2025-08-12T11:00:00Z', timeSpent: 60 },
      { id: 'topic-3', title: 'IAM Security', status: 'completed', completedAt: '2025-08-15T15:00:00Z', timeSpent: 50 },
      { id: 'topic-4', title: 'VPC Networking Fundamentals', status: 'current' },
      { id: 'topic-5', title: 'Lambda Functions', status: 'locked' },
      { id: 'topic-6', title: 'RDS Databases', status: 'locked' },
      { id: 'topic-7', title: 'CloudFormation', status: 'locked' },
      { id: 'topic-8', title: 'Final Review', status: 'locked' },
    ],
  },
]

export function ActiveStudyPaths({
  onContinuePath,
  onPausePath,
  activePaths = mockActivePaths,
  loading = false,
}: ActiveStudyPathsProps) {
  const [expandedPath, setExpandedPath] = useState<string | null>(null)

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))

    if (diffInHours < 1) return 'Just now'
    if (diffInHours < 24) return `${diffInHours}h ago`
    const diffInDays = Math.floor(diffInHours / 24)
    if (diffInDays < 7) return `${diffInDays}d ago`
    return date.toLocaleDateString()
  }

  const formatEstimatedTime = (minutes: number) => {
    if (minutes === 0) return 'Completed'
    if (minutes < 60) return `${minutes}m remaining`
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60
    return `${hours}h ${remainingMinutes}m remaining`
  }

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-primary-50 text-primary-700 border-primary-200/80'
      case 'paused':
        return 'bg-warning-50 text-warning-700 border-warning-200/80'
      case 'completed':
        return 'bg-success-50 text-success-700 border-success-200/80'
      default:
        return 'bg-secondary-100 text-secondary-700 border-secondary-200'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <Play className="w-3 h-3" />
      case 'paused':
        return <Pause className="w-3 h-3" />
      case 'completed':
        return <CheckCircle2 className="w-3 h-3" />
      default:
        return <Clock className="w-3 h-3" />
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {[1].map((i) => (
          <Card key={i} className="p-6">
            <div className="animate-pulse">
              <div className="flex items-center justify-between mb-4">
                <div className="h-5 bg-secondary-100 rounded w-1/3"></div>
                <div className="h-6 bg-secondary-100 rounded w-20"></div>
              </div>
              <div className="h-4 bg-secondary-100 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-secondary-100 rounded w-1/2"></div>
            </div>
          </Card>
        ))}
      </div>
    )
  }

  if (activePaths.length === 0) {
    return (
      <Card className="p-8 text-center">
        <BookOpen className="w-9 h-9 text-secondary-300 mx-auto mb-3" strokeWidth={1.5} />
        <h3 className="text-base font-semibold text-secondary-900 mb-1">No Active Study Paths</h3>
        <p className="text-sm text-secondary-500">
          Start a study path from the recommendations below to begin tracking your progress.
        </p>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-secondary-900">Active Study Paths</h2>
        <div className="text-xs font-mono text-secondary-500">
          {activePaths.filter((p) => p.status === 'active').length} active,{' '}
          {activePaths.filter((p) => p.status === 'completed').length} completed
        </div>
      </div>

      {activePaths.map((path) => {
        const isExpanded = expandedPath === path.id

        return (
          <Card key={path.id} className="p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5 mb-2">
                  <h3 className="text-base font-semibold tracking-tight text-secondary-900">
                    {path.title}
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md border ${getStatusStyle(
                      path.status
                    )}`}
                  >
                    {getStatusIcon(path.status)}
                    <span className="capitalize">{path.status}</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-secondary-500 mb-3">
                  <span className="inline-flex items-center gap-1 font-mono text-secondary-700">
                    <Target className="w-3.5 h-3.5 text-secondary-400" />
                    {path.certification}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-secondary-400" />
                    Started {formatTimeAgo(path.startedAt)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-secondary-400" />
                    Last accessed {formatTimeAgo(path.lastAccessedAt)}
                  </span>
                </div>

                {path.status !== 'completed' && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className="font-medium text-secondary-800">
                      Current: {path.currentTopic}
                    </span>
                    <span className="text-secondary-300">·</span>
                    <span className="font-mono text-secondary-500">
                      {formatEstimatedTime(path.estimatedTimeRemaining)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                {path.status === 'active' && (
                  <>
                    <Button onClick={() => onContinuePath(path.id)} size="sm">
                      Continue
                    </Button>
                    <Button
                      onClick={() => onPausePath(path.id)}
                      variant="outline"
                      size="sm"
                    >
                      Pause
                    </Button>
                  </>
                )}
                {path.status === 'paused' && (
                  <Button onClick={() => onContinuePath(path.id)} size="sm">
                    Resume
                  </Button>
                )}
                {path.status === 'completed' && (
                  <Button
                    onClick={() => setExpandedPath(isExpanded ? null : path.id)}
                    variant="outline"
                    size="sm"
                  >
                    View Details
                  </Button>
                )}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-5">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-secondary-600">Progress</span>
                <span className="font-mono text-secondary-700 tabular-nums">
                  {path.completedTopics} / {path.totalTopics} topics (
                  {Math.round(path.progressPercentage)}%)
                </span>
              </div>
              <div className="w-full bg-secondary-100 rounded-full h-1.5 overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary-600 transition-all duration-300"
                  style={{ width: `${path.progressPercentage}%` }}
                />
              </div>
            </div>

            {/* Expandable Topic Details */}
            {isExpanded && (
              <div className="mt-4 pt-4 border-t border-secondary-200/80">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-semibold text-secondary-800">Topic Progress</h4>
                  <button
                    type="button"
                    onClick={() => setExpandedPath(null)}
                    className="text-xs text-secondary-500 hover:text-secondary-900"
                  >
                    Hide details
                  </button>
                </div>
                <div className="divide-y divide-secondary-200/70 rounded-lg border border-secondary-200/80 bg-secondary-50/40">
                  {path.topics.map((topic) => (
                    <div
                      key={topic.id}
                      className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        {topic.status === 'completed' && (
                          <CheckCircle2 className="w-4 h-4 text-primary-600 flex-shrink-0" />
                        )}
                        {topic.status === 'current' && (
                          <span className="w-4 h-4 rounded-full border-2 border-primary-600 flex items-center justify-center flex-shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary-600" />
                          </span>
                        )}
                        {topic.status === 'locked' && (
                          <span className="w-4 h-4 rounded-full border border-secondary-300 flex-shrink-0" />
                        )}
                        <div>
                          <div className="font-medium text-secondary-900">{topic.title}</div>
                          {topic.completedAt && (
                            <div className="text-[11px] text-secondary-500">
                              Completed {formatTimeAgo(topic.completedAt)}
                              {topic.timeSpent && ` · ${topic.timeSpent}m`}
                            </div>
                          )}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-secondary-500 capitalize">
                        {topic.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!isExpanded && path.topics.length > 0 && (
              <div className="mt-4 pt-3 border-t border-secondary-200/70 flex justify-start">
                <button
                  type="button"
                  onClick={() => setExpandedPath(path.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-secondary-600 hover:text-secondary-900 transition-colors"
                >
                  <span>View Topic Details</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </Card>
        )
      })}
    </div>
  )
}
