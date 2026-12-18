'use client'

import { Progress } from '@/components/ui/progress'
import { Trophy, Star, Target, Award } from 'lucide-react'

interface AchievementStatsProps {
  totalAchievements: number
  earnedAchievements: number
  totalPoints: number
}

export function AchievementStats({
  totalAchievements,
  earnedAchievements,
  totalPoints,
}: AchievementStatsProps) {
  const completionPercentage =
    totalAchievements > 0 ? Math.round((earnedAchievements / totalAchievements) * 100) : 0

  const getCompletionLevel = (percentage: number) => {
    if (percentage >= 90) return { level: 'Master', icon: Trophy }
    if (percentage >= 70) return { level: 'Expert', icon: Award }
    if (percentage >= 50) return { level: 'Advanced', icon: Target }
    if (percentage >= 25) return { level: 'Intermediate', icon: Star }
    return { level: 'Beginner', icon: Star }
  }

  const levelInfo = getCompletionLevel(completionPercentage)
  const LevelIcon = levelInfo.icon

  return (
    <div className="rounded-xl border border-secondary-200/90 bg-white grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-secondary-200/80 shadow-[0_1px_2px_rgba(17,19,24,0.03)]">
      <div className="md:col-span-6 p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-semibold text-secondary-900">Overall Progress</h3>
            <p className="text-xs text-secondary-500 mt-0.5">
              {earnedAchievements} of {totalAchievements} milestones unlocked
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-secondary-100 text-xs font-medium text-secondary-800">
            <LevelIcon className="h-3.5 w-3.5 text-primary-600" />
            {levelInfo.level}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-secondary-500">
            <span>Completion</span>
            <span className="font-mono font-medium text-secondary-800 tabular-nums">
              {completionPercentage}%
            </span>
          </div>
          <Progress value={completionPercentage} className="h-1.5" />
        </div>
      </div>

      <div className="md:col-span-3 p-5 flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-secondary-500">Total Points</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono text-secondary-900 tabular-nums">
            {totalPoints}
          </p>
        </div>
        <Star className="h-4 w-4 text-secondary-400" strokeWidth={1.75} />
      </div>

      <div className="md:col-span-3 p-5 flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-secondary-500">Earned</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono text-primary-700 tabular-nums">
            {earnedAchievements}
          </p>
        </div>
        <Trophy className="h-4 w-4 text-secondary-400" strokeWidth={1.75} />
      </div>
    </div>
  )
}
