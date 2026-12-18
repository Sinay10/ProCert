'use client'

import { Clock, Target, TrendingUp, Zap } from 'lucide-react'

interface ProgressOverviewProps {
  data?: {
    total_study_time: number
    quizzes_completed: number
    average_score: number
    streak_days: number
  }
  loading: boolean
}

export function ProgressOverview({ data, loading }: ProgressOverviewProps) {
  if (loading) {
    return (
      <div className="rounded-xl border border-secondary-200/90 bg-white grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-secondary-200/80">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="p-5">
            <div className="animate-pulse">
              <div className="h-3.5 bg-secondary-200 rounded w-1/2 mb-3"></div>
              <div className="h-7 bg-secondary-200 rounded w-2/3"></div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  const formatStudyTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return `${hours}h ${mins}m`
    }
    return `${mins}m`
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600'
    if (score >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getStreakColor = (days: number) => {
    if (days >= 7) return 'text-purple-600'
    if (days >= 3) return 'text-blue-600'
    return 'text-secondary-600'
  }

  const stats = [
    {
      title: 'Study Time',
      value: data ? formatStudyTime(data.total_study_time) : '0m',
      icon: Clock,
      valueClass: 'text-secondary-900',
    },
    {
      title: 'Quizzes Completed',
      value: data?.quizzes_completed?.toString() || '0',
      icon: Target,
      valueClass: 'text-secondary-900',
    },
    {
      title: 'Average Score',
      value: data ? `${Math.round(data.average_score)}%` : '0%',
      icon: TrendingUp,
      valueClass: data ? getScoreColor(data.average_score) : 'text-secondary-600',
    },
    {
      title: 'Study Streak',
      value: data ? `${data.streak_days} days` : '0 days',
      icon: Zap,
      valueClass: data ? getStreakColor(data.streak_days) : 'text-secondary-600',
    },
  ]

  return (
    <div className="rounded-xl border border-secondary-200/90 bg-white grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-secondary-200/80 shadow-[0_1px_2px_rgba(17,19,24,0.03)]">
      {stats.map((stat) => {
        const Icon = stat.icon
        return (
          <div key={stat.title} className="px-5 py-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-secondary-500">{stat.title}</p>
              <p className={`mt-1.5 text-2xl font-semibold tracking-tight tabular-nums ${stat.valueClass}`}>
                {stat.value}
              </p>
            </div>
            <Icon className="h-4 w-4 text-secondary-400 mt-0.5 flex-shrink-0" strokeWidth={1.75} />
          </div>
        )
      })}
    </div>
  )
}
