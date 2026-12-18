'use client'

import { useState } from 'react'
import { X, Plus, CheckCircle2 } from 'lucide-react'
import { mockDataStore } from '@/lib/mock-data-store'

interface DemoBannerProps {
  onDismiss?: () => void
}

export function DemoBanner({ onDismiss }: DemoBannerProps) {
  const [isVisible, setIsVisible] = useState(true)
  const [lastAction, setLastAction] = useState<string | null>(null)

  const handleDismiss = () => {
    setIsVisible(false)
    onDismiss?.()
  }

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'complete-quiz':
        mockDataStore.completeQuiz({
          certification: 'AWS Solutions Architect',
          score: Math.floor(Math.random() * 16) + 82,
          total_questions: 10,
          correct_answers: Math.floor(Math.random() * 2) + 8,
          topics: ['EC2', 'S3', 'VPC'],
        })
        setLastAction('Logged quiz attempt')
        break
      case 'add-study-time':
        mockDataStore.addStudyTime(30)
        setLastAction('Added 30m study time')
        break
    }
  }

  if (!isVisible) return null

  return (
    <div className="mb-6 rounded-xl border border-secondary-200/90 bg-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 text-xs text-secondary-600">
        <span className="h-2 w-2 rounded-full bg-primary-600 flex-shrink-0" />
        <span className="font-medium text-secondary-900">Interactive demo</span>
        <span className="hidden sm:inline text-secondary-300">|</span>
        <span className="hidden sm:inline">
          {lastAction ? (
            <span className="text-primary-700 font-medium">{lastAction} — metrics updated live.</span>
          ) : (
            'Sample study metrics update live as you log sessions or complete quizzes.'
          )}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => handleQuickAction('complete-quiz')}
          className="inline-flex items-center gap-1.5 rounded-md border border-secondary-200 bg-secondary-50 px-2.5 py-1 text-xs font-medium text-secondary-700 hover:bg-secondary-100 hover:text-secondary-900 transition-colors"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-primary-600" />
          <span>Simulate Quiz</span>
        </button>
        <button
          type="button"
          onClick={() => handleQuickAction('add-study-time')}
          className="inline-flex items-center gap-1.5 rounded-md border border-secondary-200 bg-secondary-50 px-2.5 py-1 text-xs font-medium text-secondary-700 hover:bg-secondary-100 hover:text-secondary-900 transition-colors"
        >
          <Plus className="w-3.5 h-3.5 text-secondary-500" />
          <span>30m Study</span>
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss demo notice"
          className="p-1 text-secondary-400 hover:text-secondary-700 rounded transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}
