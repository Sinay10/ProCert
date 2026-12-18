'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  RecommendationDisplay,
  StudyPathVisualization,
  RecommendationFeedback,
  PersonalizedSuggestions,
  StudyScheduler,
  GoalSetting,
  ActiveStudyPaths
} from '@/components/recommendations'
import { DemoBanner } from '@/components/demo'
import { apiClient, API_ENDPOINTS } from '@/lib/api-client'
import { 
  StudyRecommendation, 
  StudyPath, 
  UserAnalytics,
  RecommendationResponse 
} from '@/types/api'

interface PersonalizedSuggestion {
  id: string
  type: 'weakness_focus' | 'strength_build' | 'certification_prep' | 'time_optimization'
  title: string
  description: string
  reasoning: string
  estimatedTime: number
  priority: number
  actionItems: string[]
  relatedContent?: string[]
}

// Helper function to convert frontend certification names to backend format
const getCertificationType = (certification: string): string => {
  const certMap: Record<string, string> = {
    'aws-solutions-architect-associate': 'SAA',
    'aws-developer-associate': 'DVA',
    'aws-sysops-administrator': 'SOA',
    'aws-solutions-architect-professional': 'SAP'
  }
  return certMap[certification] || 'SAA'
}

import { mockDataStore } from '@/lib/mock-data-store'

export default function StudyPathPage() {
  const { data: session } = useSession()
  const [recommendations, setRecommendations] = useState<StudyRecommendation[]>([])
  const [studyPath, setStudyPath] = useState<StudyPath | null>(null)
  const [analytics, setAnalytics] = useState<UserAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedCertification, setSelectedCertification] = useState('aws-solutions-architect-associate')
  const [showFeedback, setShowFeedback] = useState<string | null>(null)
  const [usingMockData, setUsingMockData] = useState(false)
  
  // Use centralized mock data store for demo mode
  const [activePaths, setActivePaths] = useState<any[]>([])
  const [studySessions, setStudySessions] = useState<any[]>([])
  const [goals, setGoals] = useState<any[]>([])

  // Subscribe to mock data updates
  useEffect(() => {
    const unsubscribe = mockDataStore.subscribe(() => {
      if (usingMockData || mockDataStore.demoMode) {
        setActivePaths(mockDataStore.activePaths)
        setStudySessions(mockDataStore.studySessions)
        setGoals(mockDataStore.goals)
        setAnalytics(mockDataStore.analytics)
        setRecommendations(mockDataStore.recommendations)
        setStudyPath(mockDataStore.studyPath)
      }
    })
    
    // Initialize with current mock data if using mock data
    if (usingMockData || mockDataStore.demoMode) {
      setActivePaths(mockDataStore.activePaths)
      setStudySessions(mockDataStore.studySessions)
      setGoals(mockDataStore.goals)
    }
    
    return unsubscribe
  }, [usingMockData])

  const loadData = useCallback(async () => {
    if (!session?.userId) return

    setLoading(true)

    try {
      const certType = getCertificationType(selectedCertification)
      const [recommendationsData, studyPathData, analyticsData] = await Promise.all([
        apiClient.get<RecommendationResponse>(
          `${API_ENDPOINTS.RECOMMENDATIONS(session.userId)}?certification_type=${certType}&limit=10`
        ),
        apiClient.get<StudyPath>(API_ENDPOINTS.STUDY_PATH(session.userId, selectedCertification)),
        apiClient.get<UserAnalytics>(API_ENDPOINTS.ANALYTICS(session.userId)),
      ])
      if (recommendationsData?.recommendations && studyPathData?.path && analyticsData?.performance) {
        setRecommendations(recommendationsData.recommendations)
        setStudyPath(studyPathData)
        setAnalytics(analyticsData)
        const demo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true'
        setUsingMockData(demo)
        if (demo) {
          setActivePaths(mockDataStore.activePaths)
          setStudySessions(mockDataStore.studySessions)
          setGoals(mockDataStore.goals)
        }
      } else {
        throw new Error('Incomplete API response')
      }
    } catch {
      setRecommendations(mockDataStore.recommendations)
      setStudyPath(mockDataStore.studyPath)
      setAnalytics(mockDataStore.analytics)
      setUsingMockData(true)
      mockDataStore.setDemoMode(true)
    } finally {
      setLoading(false)
    }
  }, [session?.userId, selectedCertification])

  useEffect(() => {
    if (session?.userId) {
      loadData()
    }
  }, [session?.userId, loadData])

  const handleRecommendationClick = (recommendation: StudyRecommendation) => {
    // Navigate to appropriate section based on recommendation type
    switch (recommendation.type) {
      case 'quiz':
        window.location.href = '/quizzes'
        break
      case 'content':
        window.location.href = '/chat'
        break
      case 'review':
        // Could navigate to a review section or open content
        break
      default:
        console.log('Starting recommendation:', recommendation)
    }
  }

  const handleRecommendationFeedback = async (
    recommendationId: string, 
    feedback: 'helpful' | 'not_helpful' | 'completed'
  ) => {
    if (!session?.userId) return

    try {
      await apiClient.post(API_ENDPOINTS.RECOMMENDATION_FEEDBACK, {
        user_id: session.userId,
        recommendation_id: recommendationId,
        action: feedback
      })
      
      // Refresh recommendations
      loadData()
    } catch (error) {
      console.error('Failed to submit feedback:', error)
    }
  }

  const handleDetailedFeedback = async (feedback: {
    recommendationId: string
    rating: number
    helpful: boolean
    comments?: string
    categories: string[]
  }) => {
    if (!session?.userId) return

    try {
      await apiClient.post(API_ENDPOINTS.RECOMMENDATION_FEEDBACK, {
        user_id: session.userId,
        recommendation_id: feedback.recommendationId,
        action: feedback.helpful ? 'helpful' : 'not_helpful',
        rating: feedback.rating,
        comments: feedback.comments,
        categories: feedback.categories
      })
      
      setShowFeedback(null)
      loadData()
    } catch (error) {
      console.error('Failed to submit detailed feedback:', error)
    }
  }

  const handleTopicClick = (topicIndex: number) => {
    if (!studyPath || !studyPath.path || topicIndex >= studyPath.path.length) return
    
    const topic = studyPath.path[topicIndex]
    if (topic && topic.status === 'current') {
      // Navigate to study the current topic
      window.location.href = '/chat'
    }
  }

  const handleStartStudyPathFromVisualization = () => {
    if (!studyPath || !studyPath.path || studyPath.path.length === 0) return
    
    const pathData = {
      certification: getCertificationType(selectedCertification),
      totalTopics: studyPath.path.length,
      firstTopic: studyPath.path.find(topic => topic.status === 'current')?.topic || studyPath.path[0]?.topic,
      estimatedTime: studyPath.path.reduce((total, topic) => total + topic.estimated_time, 0),
      topics: studyPath.path.map((topic, index) => ({
        id: `topic-${index}`,
        title: topic.topic,
        status: index === 0 ? 'current' : 'locked'
      }))
    }
    
    handleStartStudyPath(pathData)
  }

  const handleSuggestionClick = (suggestion: PersonalizedSuggestion) => {
    // Handle different suggestion types
    switch (suggestion.type) {
      case 'weakness_focus':
      case 'strength_build':
        window.location.href = '/quizzes'
        break
      case 'certification_prep':
        window.location.href = '/progress'
        break
      case 'time_optimization':
        // Could open study tips or scheduling
        break
    }
  }

  // Session management functions (these would connect to backend in production)
  const handleScheduleSession = async (session: any) => {
    console.log('Scheduling session:', session)
    
    if (usingMockData) {
      mockDataStore.addStudySession(session)
    } else {
      // Real API call would go here
      const newSession = {
        ...session,
        id: `session-${Date.now()}`,
        completed: false
      }
      setStudySessions(prev => [...prev, newSession])
    }
  }

  const handleUpdateSession = async (sessionId: string, updates: any) => {
    console.log('Updating session:', sessionId, updates)
    
    if (usingMockData) {
      mockDataStore.updateStudySession(sessionId, updates)
    } else {
      // Real API call would go here
      setStudySessions(prev => prev.map(session => 
        session.id === sessionId 
          ? { ...session, ...updates }
          : session
      ))
    }
  }

  const handleDeleteSession = async (sessionId: string) => {
    console.log('Deleting session:', sessionId)
    
    if (usingMockData) {
      mockDataStore.deleteStudySession(sessionId)
    } else {
      // Real API call would go here
      setStudySessions(prev => prev.filter(session => session.id !== sessionId))
    }
  }

  const handleCreateGoal = async (goal: any) => {
    console.log('Creating goal:', goal)
    
    if (usingMockData) {
      mockDataStore.addGoal(goal)
    } else {
      // Real API call would go here
      const newGoal = {
        ...goal,
        id: `goal-${Date.now()}`,
        createdAt: new Date().toISOString()
      }
      setGoals(prev => [...prev, newGoal])
    }
  }

  const handleUpdateGoal = async (goalId: string, updates: any) => {
    console.log('Updating goal:', goalId, updates)
    
    if (usingMockData) {
      mockDataStore.updateGoal(goalId, updates)
    } else {
      // Real API call would go here
      setGoals(prev => prev.map(goal => 
        goal.id === goalId 
          ? { ...goal, ...updates }
          : goal
      ))
    }
  }

  const handleDeleteGoal = async (goalId: string) => {
    console.log('Deleting goal:', goalId)
    
    if (usingMockData) {
      mockDataStore.deleteGoal(goalId)
    } else {
      // Real API call would go here
      setGoals(prev => prev.filter(goal => goal.id !== goalId))
    }
  }

  // Active Study Path handlers
  const handleStartStudyPath = async (pathData: any) => {
    console.log('Starting new study path:', pathData)
    
    if (usingMockData) {
      mockDataStore.startStudyPath(pathData)
    } else {
      // Real API call would go here
      const newPath = {
        id: `path-${Date.now()}`,
        title: `${pathData.certification} Study Path`,
        certification: pathData.certification,
        startedAt: new Date().toISOString(),
        lastAccessedAt: new Date().toISOString(),
        totalTopics: pathData.totalTopics || 8,
        completedTopics: 0,
        currentTopic: pathData.firstTopic || 'Getting Started',
        estimatedTimeRemaining: pathData.estimatedTime || 240,
        status: 'active' as const,
        progressPercentage: 0,
        topics: pathData.topics || []
      }
      setActivePaths(prev => [newPath, ...prev])
    }
    
    // Navigate to the study content (could be chat, quiz, or dedicated study page)
    window.location.href = '/chat'
  }

  const handleContinuePath = async (pathId: string) => {
    console.log('Continuing study path:', pathId)
    
    const updates = {
      lastAccessedAt: new Date().toISOString(),
      status: 'active' as const,
    }
    
    if (usingMockData) {
      mockDataStore.updateActivePath(pathId, updates)
    } else {
      // Real API call would go here
      setActivePaths(prev => prev.map(path => 
        path.id === pathId ? { ...path, ...updates } : path
      ))
    }
    
    // Navigate to appropriate study content
    window.location.href = '/chat'
  }

  const handlePausePath = async (pathId: string) => {
    console.log('Pausing study path:', pathId)
    
    const updates = { status: 'paused' as const }
    
    if (usingMockData) {
      mockDataStore.updateActivePath(pathId, updates)
    } else {
      // Real API call would go here
      setActivePaths(prev => prev.map(path => 
        path.id === pathId ? { ...path, ...updates } : path
      ))
    }
  }

  const handleCompletePath = async (pathId: string) => {
    console.log('Completing study path:', pathId)
    
    const updates = {
      status: 'completed' as const,
      progressPercentage: 100,
      completedTopics: activePaths.find(p => p.id === pathId)?.totalTopics || 0,
    }
    
    if (usingMockData) {
      mockDataStore.updateActivePath(pathId, updates)
    } else {
      // Real API call would go here
      setActivePaths(prev => prev.map(path => 
        path.id === pathId ? { ...path, ...updates } : path
      ))
    }
  }

  if (!session) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-sm border p-8 text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Sign In Required</h2>
          <p className="text-gray-600">Please sign in to access your personalized study path.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {usingMockData && <DemoBanner />}

      {/* Header + Certification Selector */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-secondary-900">
            Study Path &amp; Recommendations
          </h1>
          <p className="text-sm text-secondary-500 mt-1">
            Follow your structured certification roadmap and prioritized domain drills
          </p>
        </div>

        <div className="sm:w-72">
          <label htmlFor="study-path-cert" className="sr-only">
            Select Certification
          </label>
          <select
            id="study-path-cert"
            value={selectedCertification}
            onChange={(e) => setSelectedCertification(e.target.value)}
            className="input h-9 text-xs font-medium"
          >
            <option value="aws-solutions-architect-associate">AWS Solutions Architect Associate</option>
            <option value="aws-developer-associate">AWS Developer Associate</option>
            <option value="aws-sysops-administrator">AWS SysOps Administrator</option>
            <option value="aws-solutions-architect-professional">AWS Solutions Architect Professional</option>
          </select>
        </div>
      </div>

      {/* Active Study Paths Section */}
      <ActiveStudyPaths
        onContinuePath={handleContinuePath}
        onPausePath={handlePausePath}
        onCompletePath={handleCompletePath}
        activePaths={activePaths}
        loading={loading}
      />

      <Tabs defaultValue="recommendations" className="space-y-5">
        <TabsList className="w-full overflow-x-auto justify-start">
          <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
          <TabsTrigger value="study-path">Study Path</TabsTrigger>
          <TabsTrigger value="suggestions">Suggestions</TabsTrigger>
          <TabsTrigger value="scheduler">Schedule</TabsTrigger>
          <TabsTrigger value="goals">Goals</TabsTrigger>
          <TabsTrigger value="feedback">Feedback</TabsTrigger>
        </TabsList>

        <TabsContent value="recommendations" className="space-y-6">
          <RecommendationDisplay
            recommendations={recommendations}
            onRecommendationClick={handleRecommendationClick}
            onFeedback={handleRecommendationFeedback}
            loading={loading}
          />
        </TabsContent>

        <TabsContent value="study-path" className="space-y-6">
          {studyPath ? (
            <StudyPathVisualization
              studyPath={studyPath}
              onTopicClick={handleTopicClick}
              onStartPath={handleStartStudyPathFromVisualization}
              loading={loading}
            />
          ) : (
            <div className="bg-white rounded-lg shadow-sm border p-8 text-center">
              <p className="text-gray-600">
                {loading ? 'Loading study path...' : 'No study path available for this certification.'}
              </p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="suggestions" className="space-y-6">
          {analytics ? (
            <PersonalizedSuggestions
              analytics={analytics}
              recommendations={recommendations}
              onSuggestionClick={handleSuggestionClick}
              loading={loading}
            />
          ) : (
            <div className="bg-white rounded-lg shadow-sm border p-8 text-center">
              <p className="text-gray-600">
                {loading ? 'Loading suggestions...' : 'Complete some activities to receive personalized suggestions.'}
              </p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="scheduler" className="space-y-6">
          <StudyScheduler
            onScheduleSession={handleScheduleSession}
            onUpdateSession={handleUpdateSession}
            onDeleteSession={handleDeleteSession}
            existingSessions={studySessions}
          />
        </TabsContent>

        <TabsContent value="goals" className="space-y-6">
          <GoalSetting
            onCreateGoal={handleCreateGoal}
            onUpdateGoal={handleUpdateGoal}
            onDeleteGoal={handleDeleteGoal}
            existingGoals={goals}
            userProgress={{
              totalStudyTime: 120,
              quizzesCompleted: 15,
              averageScore: 78,
              streakDays: 5
            }}
          />
        </TabsContent>

        <TabsContent value="feedback" className="space-y-6">
          {showFeedback ? (
            <RecommendationFeedback
              recommendationId={showFeedback}
              onSubmitFeedback={handleDetailedFeedback}
              onClose={() => setShowFeedback(null)}
            />
          ) : (
            <div className="bg-white rounded-lg shadow-sm border p-8 text-center">
              <h3 className="text-lg font-medium text-gray-900 mb-2">Recommendation Feedback</h3>
              <p className="text-gray-600 mb-4">
                Select a recommendation from the Recommendations tab to provide detailed feedback.
              </p>
              <button
                onClick={() => setShowFeedback('demo-recommendation')}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Try Demo Feedback
              </button>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}