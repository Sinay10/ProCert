import type {
  StudyPath,
  StudyRecommendation,
  UserAnalytics,
  UserProgress,
} from '@/types/api'

export interface EarnedAchievement {
  id: string
  title: string
  description: string
  earned_date: string
}

export interface DemoStudySession {
  id: string
  title: string
  certification: string
  date: string
  startTime: string
  duration: number
  type: 'study' | 'quiz' | 'review' | 'practice'
  priority: 'low' | 'medium' | 'high'
  completed: boolean
  reminders: boolean
  description?: string
}

export interface DemoGoal {
  id: string
  title: string
  description?: string
  targetDate: string
  certification?: string
  type: 'certification' | 'score' | 'study_time' | 'quizzes'
  targetValue: number
  currentValue: number
  unit: string
  status: 'active' | 'completed' | 'paused'
  createdAt: string
}

export interface DemoActivePath {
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
  }>
}

type Listener = () => void

const daysAgoIso = (days: number): string => {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toISOString().slice(0, 10)
}

const hoursAgoTimestamp = (hours: number): string =>
  new Date(Date.now() - hours * 3_600_000).toISOString()

class MockDataStore {
  private listeners = new Set<Listener>()
  demoMode = true

  progress: UserProgress = {
    overall: {
      total_study_time: 180,
      quizzes_completed: 8,
      average_score: 87,
      streak_days: 5,
    },
    by_certification: {
      'aws-solutions-architect': {
        progress_percentage: 68,
        topics_completed: 15,
        total_topics: 22,
        last_activity: new Date().toISOString(),
      },
      'aws-developer': {
        progress_percentage: 42,
        topics_completed: 8,
        total_topics: 19,
        last_activity: new Date(Date.now() - 86_400_000).toISOString(),
      },
    },
    trends: [
      { date: daysAgoIso(6), score: 74, study_time: 30 },
      { date: daysAgoIso(5), score: 78, study_time: 25 },
      { date: daysAgoIso(4), score: 82, study_time: 40 },
      { date: daysAgoIso(3), score: 86, study_time: 35 },
      { date: daysAgoIso(2), score: 89, study_time: 45 },
      { date: daysAgoIso(1), score: 92, study_time: 30 },
    ],
  }

  analytics: UserAnalytics = {
    performance: {
      strengths: ['EC2', 'S3', 'IAM'],
      weaknesses: ['VPC Networking', 'Lambda Concurrency'],
      improvement_rate: 0.14,
    },
    predictions: {
      certification_readiness: {
        'aws-solutions-architect': 0.78,
        'aws-developer': 0.56,
      },
      estimated_study_time: {
        'aws-solutions-architect': 24,
        'aws-developer': 38,
      },
    },
    recommendations: [
      'Review VPC peering, Transit Gateway, and private endpoint routing.',
      'Practice Lambda cold-start mitigation and reserved concurrency patterns.',
      'Take a timed 25-question mixed SAA practice quiz.',
    ],
  }

  recommendations: StudyRecommendation[] = [
    {
      recommendation_id: 'rec-1',
      type: 'quiz',
      priority: 9,
      content_id: 'saa-vpc-quiz',
      reasoning: 'VPC networking questions accounted for most missed answers in recent quizzes.',
      estimated_time: 20,
      created_at: hoursAgoTimestamp(6),
    },
    {
      recommendation_id: 'rec-2',
      type: 'content',
      priority: 7,
      content_id: 'saa-iam-policies',
      reasoning: 'Strengthen cross-account IAM role assumption and permission boundaries.',
      estimated_time: 30,
      created_at: hoursAgoTimestamp(18),
    },
  ]

  studyPath: StudyPath = {
    path: [
      {
        topic: 'AWS Fundamentals',
        status: 'completed',
        estimated_time: 45,
        content_ids: ['saa-fundamentals-1'],
      },
      {
        topic: 'EC2 & Auto Scaling',
        status: 'completed',
        estimated_time: 60,
        content_ids: ['saa-ec2-1'],
      },
      {
        topic: 'S3 Storage Classes & Security',
        status: 'completed',
        estimated_time: 45,
        content_ids: ['saa-s3-1'],
      },
      {
        topic: 'VPC Networking',
        status: 'current',
        estimated_time: 60,
        content_ids: ['saa-vpc-1'],
      },
      {
        topic: 'IAM & Organizations',
        status: 'locked',
        estimated_time: 45,
        content_ids: ['saa-iam-1'],
      },
    ],
    progress: {
      completed_topics: 3,
      total_topics: 5,
      estimated_completion: '2025-09-01',
    },
    next_steps: [
      'Complete the VPC Networking study guide',
      'Take a targeted networking practice quiz',
    ],
  }

  achievements: EarnedAchievement[] = [
    {
      id: 'first-quiz',
      title: 'First Quiz Completed',
      description: 'Completed your first practice quiz',
      earned_date: '2025-08-12T09:00:00Z',
    },
    {
      id: 'study-streak-3',
      title: '3-Day Study Streak',
      description: 'Studied for 3 consecutive days',
      earned_date: '2025-08-15T18:00:00Z',
    },
    {
      id: 'score-improvement',
      title: 'Score Improver',
      description: 'Improved average quiz score by over 10%',
      earned_date: '2025-08-17T16:30:00Z',
    },
  ]

  activePaths: DemoActivePath[] = [
    {
      id: 'path-saa-1',
      title: 'AWS Solutions Architect Associate Study Path',
      certification: 'SAA',
      startedAt: hoursAgoTimestamp(24 * 5),
      lastAccessedAt: hoursAgoTimestamp(3),
      totalTopics: 5,
      completedTopics: 3,
      currentTopic: 'VPC Networking',
      estimatedTimeRemaining: 105,
      status: 'active',
      progressPercentage: 60,
      topics: [
        { id: 't-1', title: 'AWS Fundamentals', status: 'completed' },
        { id: 't-2', title: 'EC2 & Auto Scaling', status: 'completed' },
        { id: 't-3', title: 'S3 Storage Classes & Security', status: 'completed' },
        { id: 't-4', title: 'VPC Networking', status: 'current' },
        { id: 't-5', title: 'IAM & Organizations', status: 'locked' },
      ],
    },
  ]

  studySessions: DemoStudySession[] = [
    {
      id: 'session-1',
      title: 'VPC Peering & Endpoints Review',
      certification: 'SAA',
      date: '2025-08-20',
      startTime: '18:00',
      duration: 45,
      type: 'study',
      priority: 'high',
      completed: false,
      reminders: true,
      description: 'Review private connectivity patterns for SAA exam.',
    },
  ]

  goals: DemoGoal[] = [
    {
      id: 'goal-1',
      title: 'Pass AWS Solutions Architect Associate',
      description: 'Reach 85%+ consistently on practice exams.',
      targetDate: '2025-09-15',
      certification: 'SAA',
      type: 'score',
      targetValue: 85,
      currentValue: 87,
      unit: '%',
      status: 'active',
      createdAt: '2025-08-10T10:00:00Z',
    },
  ]

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private notify(): void {
    this.listeners.forEach((listener) => listener())
  }

  setDemoMode(enabled: boolean): void {
    this.demoMode = enabled
    this.notify()
  }

  completeQuiz(result: {
    certification: string
    score: number
    total_questions: number
    correct_answers: number
    topics?: string[]
  }): void {
    const completed = this.progress.overall.quizzes_completed + 1
    const prevTotal =
      this.progress.overall.average_score * this.progress.overall.quizzes_completed
    const average = Math.round((prevTotal + result.score) / completed)

    this.progress = {
      ...this.progress,
      overall: {
        ...this.progress.overall,
        quizzes_completed: completed,
        average_score: average,
      },
      trends: [
        ...this.progress.trends,
        {
          date: new Date().toISOString().slice(0, 10),
          score: result.score,
          study_time: 15,
        },
      ],
    }
    this.notify()
  }

  addStudyTime(minutes: number): void {
    this.progress = {
      ...this.progress,
      overall: {
        ...this.progress.overall,
        total_study_time: this.progress.overall.total_study_time + minutes,
      },
    }
    this.notify()
  }

  addStudySession(session: Omit<DemoStudySession, 'id' | 'completed'>): void {
    this.studySessions = [
      ...this.studySessions,
      {
        ...session,
        id: `session-${Date.now()}`,
        completed: false,
      },
    ]
    this.notify()
  }

  updateStudySession(
    sessionId: string,
    updates: Partial<DemoStudySession>
  ): void {
    this.studySessions = this.studySessions.map((session) =>
      session.id === sessionId ? { ...session, ...updates } : session
    )
    this.notify()
  }

  deleteStudySession(sessionId: string): void {
    this.studySessions = this.studySessions.filter(
      (session) => session.id !== sessionId
    )
    this.notify()
  }

  addGoal(goal: Omit<DemoGoal, 'id' | 'createdAt'>): void {
    this.goals = [
      ...this.goals,
      {
        ...goal,
        id: `goal-${Date.now()}`,
        createdAt: new Date().toISOString(),
      },
    ]
    this.notify()
  }

  updateGoal(goalId: string, updates: Partial<DemoGoal>): void {
    this.goals = this.goals.map((goal) =>
      goal.id === goalId ? { ...goal, ...updates } : goal
    )
    this.notify()
  }

  deleteGoal(goalId: string): void {
    this.goals = this.goals.filter((goal) => goal.id !== goalId)
    this.notify()
  }

  startStudyPath(pathData: {
    certification: string
    totalTopics?: number
    firstTopic?: string
    estimatedTime?: number
    topics?: Array<{
      id: string
      title: string
      status: 'completed' | 'current' | 'locked'
    }>
  }): void {
    const newPath: DemoActivePath = {
      id: `path-${Date.now()}`,
      title: `${pathData.certification} Study Path`,
      certification: pathData.certification,
      startedAt: new Date().toISOString(),
      lastAccessedAt: new Date().toISOString(),
      totalTopics: pathData.totalTopics || 8,
      completedTopics: 0,
      currentTopic: pathData.firstTopic || 'Getting Started',
      estimatedTimeRemaining: pathData.estimatedTime || 240,
      status: 'active',
      progressPercentage: 0,
      topics: pathData.topics || [],
    }
    this.activePaths = [newPath, ...this.activePaths]
    this.notify()
  }

  updateActivePath(pathId: string, updates: Partial<DemoActivePath>): void {
    this.activePaths = this.activePaths.map((path) =>
      path.id === pathId ? { ...path, ...updates } : path
    )
    this.notify()
  }
}

export const mockDataStore = new MockDataStore()
