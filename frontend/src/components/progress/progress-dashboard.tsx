'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { apiClient, API_ENDPOINTS } from '@/lib/api-client'
import { UserProgress, UserAnalytics } from '@/types/api'
import { mockDataStore } from '@/lib/mock-data-store'
import { Card, CardContent } from '@/components/ui/card'
import { ProgressOverview } from './progress-overview'
import { CertificationProgress } from './certification-progress'
import { PerformanceTrends } from './performance-trends'
import { StudyTimeTracker } from './study-time-tracker'
import { AchievementDisplay } from './achievement-display'
import { AnalyticsInsights } from './analytics-insights'
import { DemoBanner } from '@/components/demo'

export function ProgressDashboard() {
  const { data: session } = useSession()
  const [selectedTimeframe, setSelectedTimeframe] = useState<'week' | 'month' | 'quarter' | 'year'>('month')

  const [progressData, setProgressData] = useState<UserProgress | null>(null)
  const [analyticsData, setAnalyticsData] = useState<UserAnalytics | null>(null)
  const [usingMockData, setUsingMockData] = useState(false)

  useEffect(() => {
    const loadData = async () => {
      if (!session?.userId) return

      try {
        const [progressResponse, analyticsResponse] = await Promise.all([
          apiClient.get<UserProgress>(API_ENDPOINTS.PROGRESS(session.userId)),
          apiClient.get<UserAnalytics>(API_ENDPOINTS.ANALYTICS(session.userId)),
        ])
        if (progressResponse?.overall && analyticsResponse?.performance) {
          setProgressData(progressResponse)
          setAnalyticsData(analyticsResponse)
          setUsingMockData(process.env.NEXT_PUBLIC_DEMO_MODE === 'true')
        } else {
          setProgressData(mockDataStore.progress)
          setAnalyticsData(mockDataStore.analytics)
          setUsingMockData(true)
        }
      } catch {
        setProgressData(mockDataStore.progress)
        setAnalyticsData(mockDataStore.analytics)
        setUsingMockData(true)
      }
    }

    loadData()

    const unsubscribe = mockDataStore.subscribe(() => {
      if (usingMockData) {
        setProgressData(mockDataStore.progress)
        setAnalyticsData(mockDataStore.analytics)
      }
    })

    return unsubscribe
  }, [session?.userId, usingMockData])

  if (!session?.userId) {
    return (
      <Card>
        <CardContent className="p-8">
          <p className="text-center text-sm text-secondary-600">
            Please sign in to view your progress.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {usingMockData && <DemoBanner />}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-secondary-900">
            Learning Progress
          </h1>
          <p className="text-sm text-secondary-500 mt-1">
            Track your performance and study analytics
          </p>
        </div>

        {/* Timeframe Selector */}
        <div className="inline-flex rounded-lg border border-secondary-200 bg-white p-0.5 self-start sm:self-auto">
          {(['week', 'month', 'quarter', 'year'] as const).map((timeframe) => (
            <button
              key={timeframe}
              type="button"
              onClick={() => setSelectedTimeframe(timeframe)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                selectedTimeframe === timeframe
                  ? 'bg-secondary-900 text-white'
                  : 'text-secondary-600 hover:text-secondary-900'
              }`}
            >
              {timeframe.charAt(0).toUpperCase() + timeframe.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Progress Overview */}
      <ProgressOverview data={progressData?.overall} loading={!progressData} />

      {/* Main Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <PerformanceTrends
            data={progressData?.trends}
            loading={!progressData}
            timeframe={selectedTimeframe}
          />

          <CertificationProgress
            data={progressData?.by_certification}
            loading={!progressData}
          />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <StudyTimeTracker
            data={progressData?.overall}
            loading={!progressData}
          />

          <AchievementDisplay
            progressData={progressData || undefined}
            loading={!progressData}
          />

          <AnalyticsInsights
            data={analyticsData || undefined}
            loading={!analyticsData}
          />
        </div>
      </div>
    </div>
  )
}
