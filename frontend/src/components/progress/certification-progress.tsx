'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Award, Calendar } from 'lucide-react'

interface CertificationProgressProps {
  data?: Record<
    string,
    {
      progress_percentage: number
      topics_completed: number
      total_topics: number
      last_activity: string
    }
  >
  loading: boolean
}

export function CertificationProgress({ data, loading }: CertificationProgressProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Award className="h-4 w-4 text-secondary-500" />
            Certification Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-4 bg-secondary-100 rounded w-1/3 mb-2"></div>
                <div className="h-2 bg-secondary-100 rounded w-full mb-1"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!data || Object.keys(data).length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Award className="h-4 w-4 text-secondary-500" />
            Certification Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Award className="h-9 w-9 text-secondary-300 mx-auto mb-3" strokeWidth={1.5} />
            <p className="text-sm text-secondary-600">No certification progress yet</p>
            <p className="text-xs text-secondary-500 mt-1">
              Start taking quizzes to track your progress
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const formatLastActivity = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))

    if (diffInHours < 1) return 'Just now'
    if (diffInHours < 24) return `${diffInHours}h ago`

    const diffInDays = Math.floor(diffInHours / 24)
    if (diffInDays < 7) return `${diffInDays}d ago`

    return date.toLocaleDateString()
  }

  return (
    <Card>
      <CardHeader className="pb-4 border-b border-secondary-200/70 mb-5">
        <CardTitle className="text-base font-semibold text-secondary-900 flex items-center gap-2">
          <Award className="h-4 w-4 text-secondary-500" strokeWidth={1.75} />
          Certification Progress
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="divide-y divide-secondary-200/70">
          {Object.entries(data).map(([certification, progress]) => (
            <div key={certification} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h4 className="text-sm font-semibold text-secondary-900">
                    {certification.replace(/-/g, ' ').toUpperCase()}
                  </h4>
                  <p className="text-xs text-secondary-500 mt-0.5">
                    {progress.topics_completed} of {progress.total_topics} topics completed
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-sm font-mono font-semibold text-secondary-900 tabular-nums">
                    {Math.round(progress.progress_percentage)}%
                  </div>
                  <div className="flex items-center justify-end gap-1 text-[11px] text-secondary-400 mt-0.5">
                    <Calendar className="h-3 w-3" />
                    <span>{formatLastActivity(progress.last_activity)}</span>
                  </div>
                </div>
              </div>

              <div className="h-1.5 rounded-full bg-secondary-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary-600 transition-all duration-300"
                  style={{ width: `${Math.min(progress.progress_percentage, 100)}%` }}
                />
              </div>

              <div className="flex justify-between text-[11px] font-mono text-secondary-400">
                <span className={progress.progress_percentage >= 25 ? 'text-secondary-700' : ''}>
                  25%
                </span>
                <span className={progress.progress_percentage >= 50 ? 'text-secondary-700' : ''}>
                  50%
                </span>
                <span className={progress.progress_percentage >= 75 ? 'text-secondary-700' : ''}>
                  75%
                </span>
                <span className={progress.progress_percentage >= 100 ? 'text-primary-700 font-medium' : ''}>
                  Complete
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
