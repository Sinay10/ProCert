'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface PerformanceTrendsProps {
  data?: Array<{
    date: string
    score: number
    study_time: number
  }>
  loading: boolean
  timeframe: 'week' | 'month' | 'quarter' | 'year'
}

export function PerformanceTrends({ data, loading, timeframe }: PerformanceTrendsProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Performance Trends</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse">
            <div className="h-64 bg-secondary-100 rounded-lg"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Performance Trends</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-14">
            <TrendingUp className="h-9 w-9 text-secondary-300 mx-auto mb-3" strokeWidth={1.5} />
            <p className="text-sm font-medium text-secondary-700">No performance data yet</p>
            <p className="text-xs text-secondary-500 mt-1">
              Complete some quizzes to see your trends
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const getFilteredData = () => {
    const now = new Date()
    const filtered = data.filter((item) => {
      const itemDate = new Date(item.date)
      const diffInDays = Math.floor((now.getTime() - itemDate.getTime()) / (1000 * 60 * 60 * 24))
      if (diffInDays < 0) return false

      switch (timeframe) {
        case 'week':
          return diffInDays <= 7
        case 'month':
          return diffInDays <= 30
        case 'quarter':
          return diffInDays <= 90
        case 'year':
          return diffInDays <= 365
        default:
          return true
      }
    })

    return filtered.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  }

  const filteredData = getFilteredData()

  const calculateTrend = () => {
    if (filteredData.length < 2) return 'neutral'
    const recent = filteredData.slice(-3)
    const older = filteredData.slice(0, -3)
    if (recent.length === 0 || older.length === 0) return 'neutral'
    const recentAvg = recent.reduce((sum, item) => sum + item.score, 0) / recent.length
    const olderAvg = older.reduce((sum, item) => sum + item.score, 0) / older.length
    const difference = recentAvg - olderAvg
    if (difference > 3) return 'up'
    if (difference < -3) return 'down'
    return 'neutral'
  }

  const trend = calculateTrend()
  const maxStudyTime = Math.max(...filteredData.map((d) => d.study_time), 60)

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    switch (timeframe) {
      case 'week':
        return date.toLocaleDateString('en-US', { weekday: 'short' })
      case 'month':
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      case 'quarter':
      case 'year':
        return date.toLocaleDateString('en-US', { month: 'short' })
      default:
        return date.toLocaleDateString()
    }
  }

  const getTrendIcon = () => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-3.5 w-3.5 text-primary-600" />
      case 'down':
        return <TrendingDown className="h-3.5 w-3.5 text-error-600" />
      default:
        return <Minus className="h-3.5 w-3.5 text-secondary-500" />
    }
  }

  const getTrendText = () => {
    switch (trend) {
      case 'up':
        return 'Improving performance'
      case 'down':
        return 'Declining performance'
      default:
        return 'Stable performance'
    }
  }

  const getTrendColor = () => {
    switch (trend) {
      case 'up':
        return 'text-primary-700'
      case 'down':
        return 'text-error-600'
      default:
        return 'text-secondary-600'
    }
  }

  const chartLeft = 36
  const chartRight = 386
  const chartTop = 14
  const chartBottom = 114
  const chartWidth = chartRight - chartLeft
  const chartHeight = chartBottom - chartTop

  const scorePoints = filteredData.map((item, index) => {
    const x =
      filteredData.length > 1
        ? chartLeft + (index / (filteredData.length - 1)) * chartWidth
        : chartLeft + chartWidth / 2
    const y = chartBottom - (item.score / 100) * chartHeight
    return { x, y, ...item }
  })

  const polylinePoints = scorePoints.map((p) => `${p.x},${p.y}`).join(' ')
  const areaPoints =
    scorePoints.length > 1
      ? `${scorePoints[0].x},${chartBottom} ${polylinePoints} ${scorePoints[scorePoints.length - 1].x},${chartBottom}`
      : ''

  const avgScore =
    filteredData.length > 0
      ? Math.round(filteredData.reduce((sum, item) => sum + item.score, 0) / filteredData.length)
      : 0
  const avgStudy =
    filteredData.length > 0
      ? Math.round(
          filteredData.reduce((sum, item) => sum + item.study_time, 0) / filteredData.length
        )
      : 0

  return (
    <Card>
      <CardHeader className="pb-4 border-b border-secondary-200/70 mb-5">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base font-semibold text-secondary-900">
            Performance Trends
          </CardTitle>
          <div className={`inline-flex items-center gap-1.5 text-xs font-medium ${getTrendColor()}`}>
            {getTrendIcon()}
            <span>{getTrendText()}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-7">
          {/* Score Trend Chart */}
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <h4 className="text-xs font-medium text-secondary-600">Quiz Scores</h4>
              {scorePoints.length > 0 && (
                <span className="font-mono text-xs text-primary-700 font-medium">
                  Latest: {scorePoints[scorePoints.length - 1].score}%
                </span>
              )}
            </div>
            <div className="relative h-36">
              <svg className="w-full h-full" viewBox="0 0 420 132">
                <defs>
                  <linearGradient id="scoreAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0f766e" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#0f766e" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Horizontal grid lines */}
                {[0, 50, 72, 100].map((value) => {
                  const y = chartBottom - (value / 100) * chartHeight
                  const isPass = value === 72
                  return (
                    <g key={value}>
                      <line
                        x1={chartLeft}
                        y1={y}
                        x2={chartRight}
                        y2={y}
                        stroke={isPass ? '#cbd5e1' : '#eef0f4'}
                        strokeWidth="1"
                        strokeDasharray={isPass ? '3 3' : undefined}
                      />
                      <text
                        x={chartLeft - 6}
                        y={y + 3}
                        textAnchor="end"
                        className="text-[9px] font-mono fill-secondary-400"
                      >
                        {value}%
                      </text>
                    </g>
                  )
                })}

                {/* Area fill */}
                {areaPoints && <polygon points={areaPoints} fill="url(#scoreAreaFill)" />}

                {/* Score line */}
                {scorePoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#0f766e"
                    strokeWidth="2.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polylinePoints}
                  />
                )}

                {/* Score points */}
                {scorePoints.map((pt, index) => {
                  const isLast = index === scorePoints.length - 1
                  return (
                    <g key={index}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isLast ? 4 : 3}
                        fill={isLast ? '#0f766e' : '#ffffff'}
                        stroke="#0f766e"
                        strokeWidth="2"
                      >
                        <title>{`${formatDate(pt.date)}: ${pt.score}%`}</title>
                      </circle>
                      <text
                        x={pt.x}
                        y={chartBottom + 14}
                        textAnchor="middle"
                        className="text-[9px] font-mono fill-secondary-400"
                      >
                        {formatDate(pt.date)}
                      </text>
                    </g>
                  )
                })}
              </svg>
            </div>
          </div>

          {/* Study Time Chart */}
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <h4 className="text-xs font-medium text-secondary-600">Study Time (minutes)</h4>
              <span className="font-mono text-xs text-secondary-500">
                Avg {avgStudy}m / session
              </span>
            </div>
            <div className="relative h-36">
              <svg className="w-full h-full" viewBox="0 0 420 136">
                {[0, 30, 60].map((value) => {
                  const y = chartBottom - (value / Math.max(maxStudyTime, 60)) * chartHeight
                  return (
                    <g key={value}>
                      <line
                        x1={chartLeft}
                        y1={y}
                        x2={chartRight}
                        y2={y}
                        stroke="#eef0f4"
                        strokeWidth="1"
                      />
                      <text
                        x={chartLeft - 6}
                        y={y + 3}
                        textAnchor="end"
                        className="text-[9px] font-mono fill-secondary-400"
                      >
                        {value}m
                      </text>
                    </g>
                  )
                })}

                {filteredData.map((item, index) => {
                  const slotWidth = chartWidth / Math.max(filteredData.length, 1)
                  const barWidth = Math.min(34, slotWidth * 0.56)
                  const x = chartLeft + index * slotWidth + (slotWidth - barWidth) / 2
                  const barHeight = Math.max(
                    4,
                    (item.study_time / Math.max(maxStudyTime, 60)) * chartHeight
                  )
                  const y = chartBottom - barHeight
                  const isPeak = item.study_time === Math.max(...filteredData.map((d) => d.study_time))

                  return (
                    <g key={index}>
                      <rect
                        x={x}
                        y={y}
                        width={barWidth}
                        height={barHeight}
                        fill={isPeak ? '#0f766e' : '#20242c'}
                        rx="3"
                      >
                        <title>{`${formatDate(item.date)}: ${item.study_time} minutes`}</title>
                      </rect>

                      <text
                        x={x + barWidth / 2}
                        y={Math.max(y - 5, 10)}
                        textAnchor="middle"
                        className="text-[9px] font-mono fill-secondary-600 font-medium"
                      >
                        {item.study_time}m
                      </text>

                      <text
                        x={x + barWidth / 2}
                        y={chartBottom + 14}
                        textAnchor="middle"
                        className="text-[9px] font-mono fill-secondary-400"
                      >
                        {formatDate(item.date)}
                      </text>
                    </g>
                  )
                })}
              </svg>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 divide-x divide-secondary-200/80 pt-4 border-t border-secondary-200/80">
            <div className="pr-4">
              <div className="text-lg font-semibold font-mono text-secondary-900 tabular-nums">
                {avgScore}%
              </div>
              <div className="text-xs text-secondary-500">Average Score</div>
            </div>
            <div className="pl-4">
              <div className="text-lg font-semibold font-mono text-secondary-900 tabular-nums">
                {avgStudy}m
              </div>
              <div className="text-xs text-secondary-500">Avg Study Time</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
