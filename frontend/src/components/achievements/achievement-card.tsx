'use client'

import { Progress } from '@/components/ui/progress'
import { Achievement } from './achievements-page'
import { CheckCircle2, Circle } from 'lucide-react'

interface AchievementCardProps {
  achievement: Achievement
}

export function AchievementCard({ achievement }: AchievementCardProps) {
  const Icon = achievement.icon

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  return (
    <div
      className={`rounded-xl border p-5 flex flex-col justify-between transition-colors ${
        achievement.earned
          ? 'border-secondary-300/90 bg-white shadow-[0_1px_2px_rgba(17,19,24,0.03)]'
          : 'border-secondary-200/80 bg-secondary-50/40'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-3.5">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
                achievement.earned
                  ? 'bg-primary-50 border-primary-200/80 text-primary-700'
                  : 'bg-white border-secondary-200 text-secondary-400'
              }`}
            >
              <Icon className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-secondary-100 text-secondary-700 capitalize">
                {achievement.rarity}
              </span>
              <span className="font-mono text-[11px] text-secondary-500">
                {achievement.points} pts
              </span>
            </div>
          </div>

          {achievement.earned ? (
            <CheckCircle2 className="h-4 w-4 text-primary-600 flex-shrink-0" />
          ) : (
            <Circle className="h-4 w-4 text-secondary-300 flex-shrink-0" />
          )}
        </div>

        <h3
          className={`text-sm font-semibold leading-snug ${
            achievement.earned ? 'text-secondary-900' : 'text-secondary-600'
          }`}
        >
          {achievement.title}
        </h3>
        <p className="text-xs text-secondary-500 mt-1 leading-relaxed">
          {achievement.description}
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-secondary-200/70 space-y-2.5">
        {!achievement.earned &&
          achievement.progress !== undefined &&
          achievement.maxProgress && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] font-mono text-secondary-500">
                <span>Progress</span>
                <span>
                  {achievement.progress}/{achievement.maxProgress}
                </span>
              </div>
              <Progress
                value={(achievement.progress / achievement.maxProgress) * 100}
                className="h-1.5"
              />
            </div>
          )}

        <div className="flex items-center justify-between text-[11px] text-secondary-500">
          <span className="capitalize">{achievement.category}</span>
          {achievement.earned && achievement.earnedAt ? (
            <span className="font-mono text-primary-700">
              Unlocked {formatDate(achievement.earnedAt)}
            </span>
          ) : (
            <span>{achievement.requirement}</span>
          )}
        </div>
      </div>
    </div>
  )
}
