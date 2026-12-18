'use client'

import { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Clock, Play, Pause, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { mockDataStore } from '@/lib/mock-data-store'

interface StudyTimeTrackerProps {
  data?: {
    total_study_time: number
    quizzes_completed: number
    average_score: number
    streak_days: number
  }
  loading: boolean
}

export function StudyTimeTracker({ data, loading }: StudyTimeTrackerProps) {
  const [isTracking, setIsTracking] = useState(false)
  const [sessionTime, setSessionTime] = useState(0)
  const [dailyGoal] = useState(60)
  const [todayStudyTime, setTodayStudyTime] = useState(25)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (data) {
      const today = new Date().toISOString().split('T')[0]
      const todayTrend = mockDataStore.progress.trends.find((t) => t.date === today)
      setTodayStudyTime(todayTrend?.study_time || 25)
    }
  }, [data])

  useEffect(() => {
    const unsubscribe = mockDataStore.subscribe(() => {
      const today = new Date().toISOString().split('T')[0]
      const todayTrend = mockDataStore.progress.trends.find((t) => t.date === today)
      setTodayStudyTime(todayTrend?.study_time || 25)
    })

    return unsubscribe
  }, [])

  useEffect(() => {
    if (isTracking) {
      intervalRef.current = setInterval(() => {
        setSessionTime((prev) => prev + 1)
      }, 1000)
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isTracking])

  const handleStartStop = () => {
    if (isTracking && sessionTime > 0) {
      const minutes = Math.ceil(sessionTime / 60)
      mockDataStore.addStudyTime(minutes)
    }
    setIsTracking(!isTracking)
  }

  const handleReset = () => {
    setIsTracking(false)
    setSessionTime(0)
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-4 w-4 text-secondary-500" />
            Study Time Tracker
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-14 bg-secondary-100 rounded-lg"></div>
            <div className="h-6 bg-secondary-100 rounded"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return `${hours}h ${mins}m`
    }
    return `${mins}m`
  }

  const formatSessionTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const dailyProgress = Math.min((todayStudyTime / dailyGoal) * 100, 100)
  const weeklyAverage = data ? Math.round(data.total_study_time / 7) : 0

  return (
    <Card>
      <CardHeader className="pb-4 border-b border-secondary-200/70 mb-5">
        <CardTitle className="text-base font-semibold text-secondary-900 flex items-center gap-2">
          <Clock className="h-4 w-4 text-secondary-500" strokeWidth={1.75} />
          Study Time Tracker
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Session Timer */}
        <div className="rounded-lg border border-secondary-200/80 bg-secondary-50/60 py-4 px-3 text-center space-y-3">
          <div className="text-3xl font-mono font-semibold tracking-tight text-secondary-900 tabular-nums">
            {formatSessionTime(sessionTime)}
          </div>
          <div className="flex justify-center gap-2">
            <Button
              onClick={handleStartStop}
              variant={isTracking ? 'outline' : 'primary'}
              size="sm"
              className="gap-1.5"
            >
              {isTracking ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Start
                </>
              )}
            </Button>
            <Button onClick={handleReset} variant="outline" size="sm" className="gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          </div>
        </div>

        {/* Daily Goal Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-secondary-700">Daily Goal</span>
            <span className="font-mono text-secondary-600 tabular-nums">
              {formatTime(todayStudyTime)} / {formatTime(dailyGoal)}
            </span>
          </div>

          <div className="h-1.5 bg-secondary-200/80 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary-600 rounded-full transition-all duration-300"
              style={{ width: `${dailyProgress}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <span
              className={`font-medium ${
                dailyProgress >= 100 ? 'text-primary-700' : 'text-secondary-500'
              }`}
            >
              {Math.round(dailyProgress)}% Complete
            </span>
            {dailyProgress >= 100 && (
              <span className="text-primary-700 font-medium">Goal reached</span>
            )}
          </div>
        </div>

        {/* Study Statistics */}
        <div className="pt-4 border-t border-secondary-200/80 space-y-2.5">
          <h4 className="text-xs font-medium text-secondary-500">Study Statistics</h4>
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-lg border border-secondary-200/70 bg-secondary-50/50">
              <div className="text-sm font-mono font-semibold text-secondary-900 tabular-nums">
                {data ? formatTime(data.total_study_time) : '0m'}
              </div>
              <div className="text-[11px] text-secondary-500 mt-0.5">Total Time</div>
            </div>
            <div className="p-2.5 rounded-lg border border-secondary-200/70 bg-secondary-50/50">
              <div className="text-sm font-mono font-semibold text-secondary-900 tabular-nums">
                {formatTime(weeklyAverage)}
              </div>
              <div className="text-[11px] text-secondary-500 mt-0.5">Daily Avg</div>
            </div>
            <div className="p-2.5 rounded-lg border border-secondary-200/70 bg-secondary-50/50">
              <div className="text-sm font-mono font-semibold text-primary-700 tabular-nums">
                {data?.streak_days || 0} days
              </div>
              <div className="text-[11px] text-secondary-500 mt-0.5">Study Streak</div>
            </div>
          </div>
        </div>

        {/* Focused Study Note */}
        <div className="rounded-lg border border-secondary-200/70 bg-secondary-50/40 p-3">
          <h5 className="text-xs font-medium text-secondary-800 mb-1">Study Tip</h5>
          <p className="text-xs text-secondary-600 leading-relaxed">
            {dailyProgress < 50
              ? 'Try studying in 25-minute focused sessions with 5-minute breaks.'
              : dailyProgress < 100
              ? 'Solid pace today. Finish your remaining minutes with a short timed quiz.'
              : 'Daily target reached. Review missed explanations before wrapping up.'}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
