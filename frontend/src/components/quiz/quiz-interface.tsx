'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { QuizResponse, QuizResult } from '@/types/api'
import { apiClient, API_ENDPOINTS } from '@/lib/api-client'
import { QuizSettings } from './quiz-settings'
import { QuestionDisplay } from './question-display'
import { QuizResults } from './quiz-results'
import { QuizHistory } from './quiz-history'
import { Clock, CheckCircle2, History } from 'lucide-react'

interface QuizInterfaceProps {
  initialCertification?: string
}

type QuizState = 'settings' | 'active' | 'results' | 'history'

const RECENT_BENCHMARKS = [
  { track: 'SAA-C03', topic: 'VPC & Storage', score: '92%', when: '2h ago' },
  { track: 'SAA-C03', topic: 'IAM & KMS', score: '86%', when: '2d ago' },
  { track: 'DVA-C02', topic: 'Lambda & API GW', score: '78%', when: '4d ago' },
]

export function QuizInterface({ initialCertification }: QuizInterfaceProps) {
  const { data: session } = useSession()
  const [state, setState] = useState<QuizState>('settings')
  const [currentQuiz, setCurrentQuiz] = useState<QuizResponse | null>(null)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [userAnswers, setUserAnswers] = useState<string[]>([])
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleStartQuiz = async (settings: {
    certification: string
    difficulty: string
    count: number
  }) => {
    if (!session?.userId) {
      setError('Please sign in to take quizzes')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const getCertificationCode = (frontendValue: string): string => {
        const certMap: Record<string, string> = {
          'aws-cloud-practitioner': 'CLF',
          'aws-solutions-architect-associate': 'SAA',
          'aws-developer-associate': 'DVA',
          'aws-sysops-administrator-associate': 'SOA',
          'aws-solutions-architect-professional': 'SAP',
          'aws-devops-engineer-professional': 'DOP',
          'aws-machine-learning-specialty': 'MLS',
          'aws-security-specialty': 'SCS',
          'aws-advanced-networking-specialty': 'ANS',
          'aws-ai-practitioner': 'AIP',
          'aws-machine-learning-engineer-associate': 'MLA',
          'aws-data-engineer-associate': 'DEA',
        }
        return certMap[frontendValue] || 'SAA'
      }

      const quiz = await apiClient.post<QuizResponse>(API_ENDPOINTS.QUIZ_GENERATE, {
        certification_type: getCertificationCode(settings.certification),
        difficulty: settings.difficulty,
        count: settings.count,
      })

      setCurrentQuiz(quiz)
      setUserAnswers(new Array(quiz.questions.length).fill(''))
      setCurrentQuestionIndex(0)
      setState('active')
    } catch (err: any) {
      console.error('Failed to generate quiz:', err)
      setError(err.response?.data?.message || 'Failed to generate quiz. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleAnswerSelect = (answer: string) => {
    const newAnswers = [...userAnswers]
    newAnswers[currentQuestionIndex] = answer
    setUserAnswers(newAnswers)

    if (currentQuiz && currentQuestionIndex < currentQuiz.questions.length - 1) {
      setTimeout(() => {
        setCurrentQuestionIndex(currentQuestionIndex + 1)
      }, 500)
    }
  }

  const handleNextQuestion = () => {
    if (currentQuiz && currentQuestionIndex < currentQuiz.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1)
      setState('active')
    }
  }

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1)
      setState('active')
    }
  }

  const handleSubmitQuiz = async () => {
    if (!currentQuiz || !session?.userId) return

    setLoading(true)
    setError(null)

    try {
      const formattedAnswers = currentQuiz.questions.map((question, index) => ({
        question_id: question.question_id,
        selected_answer: userAnswers[index] || '',
      }))

      const result = await apiClient.post<QuizResult>(API_ENDPOINTS.QUIZ_SUBMIT, {
        quiz_id: currentQuiz.quiz_id,
        answers: formattedAnswers,
      })

      setQuizResult(result)
      setState('results')
    } catch (err: any) {
      console.error('Failed to submit quiz:', err)
      setError(err.response?.data?.message || 'Failed to submit quiz. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleReturnToSettings = () => {
    setState('settings')
    setCurrentQuiz(null)
    setCurrentQuestionIndex(0)
    setUserAnswers([])
    setQuizResult(null)
    setError(null)
  }

  const handleViewHistory = () => {
    setState('history')
  }

  const currentQuestion = currentQuiz?.questions[currentQuestionIndex]
  const isLastQuestion = currentQuiz && currentQuestionIndex === currentQuiz.questions.length - 1
  const canProceed = userAnswers[currentQuestionIndex] !== ''

  if (state === 'history') {
    return (
      <div className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-secondary-900">
              Quiz History
            </h1>
            <p className="text-sm text-secondary-500 mt-1">
              Review past exam drills and domain accuracy
            </p>
          </div>
          <Button onClick={handleReturnToSettings} variant="outline" size="sm">
            New Quiz
          </Button>
        </div>
        <QuizHistory onStartNewQuiz={handleReturnToSettings} />
      </div>
    )
  }

  if (state === 'results' && quizResult && currentQuiz) {
    return (
      <div className="max-w-4xl mx-auto">
        <QuizResults
          result={quizResult}
          quiz={currentQuiz}
          userAnswers={userAnswers}
          onRetakeQuiz={handleReturnToSettings}
          onViewHistory={handleViewHistory}
        />
      </div>
    )
  }

  if (state === 'active' && currentQuiz && currentQuestion) {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-secondary-900">
                {currentQuiz.metadata.certification_type} Quiz
              </h1>
              <p className="text-xs font-mono text-secondary-500 mt-0.5">
                Question {currentQuestionIndex + 1} of {currentQuiz.questions.length}
              </p>
            </div>
            <Button onClick={handleReturnToSettings} variant="outline" size="sm">
              Exit Quiz
            </Button>
          </div>

          <div className="w-full bg-secondary-200 rounded-full h-1.5">
            <div
              className="bg-primary-600 h-1.5 rounded-full transition-all duration-300"
              style={{
                width: `${((currentQuestionIndex + 1) / currentQuiz.questions.length) * 100}%`,
              }}
            />
          </div>
        </div>

        <QuestionDisplay
          question={currentQuestion}
          selectedAnswer={userAnswers[currentQuestionIndex]}
          onAnswerSelect={handleAnswerSelect}
          questionNumber={currentQuestionIndex + 1}
          totalQuestions={currentQuiz.questions.length}
        />

        <div className="mt-6 flex justify-between">
          <Button
            onClick={handlePreviousQuestion}
            disabled={currentQuestionIndex === 0}
            variant="outline"
          >
            Previous
          </Button>

          {isLastQuestion ? (
            <Button onClick={handleSubmitQuiz} disabled={!canProceed || loading}>
              {loading ? 'Submitting...' : 'Finish Quiz'}
            </Button>
          ) : (
            <Button onClick={handleNextQuestion} disabled={!canProceed}>
              Next Question
            </Button>
          )}
        </div>

        {!isLastQuestion && (
          <div className="mt-4 text-center text-xs text-secondary-500">
            Select an answer to automatically continue, or use the Next button
          </div>
        )}

        {isLastQuestion && canProceed && (
          <div className="mt-4 text-center text-xs text-primary-700 bg-primary-50 border border-primary-200/70 p-3 rounded-lg">
            This is the last question. Click &quot;Finish Quiz&quot; to see your results!
          </div>
        )}

        {error && (
          <div className="mt-4 p-4 bg-error-50 border border-error-200 rounded-lg">
            <p className="text-sm text-error-700">{error}</p>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-secondary-900">
            Practice Quizzes
          </h1>
          <p className="text-sm text-secondary-500 mt-1">
            Generate adaptive exam-style questions tuned to your target certification
          </p>
        </div>
        <Button onClick={handleViewHistory} variant="outline" size="sm" className="gap-1.5">
          <History className="w-3.5 h-3.5" />
          View History
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <QuizSettings
            onStartQuiz={handleStartQuiz}
            loading={loading}
            error={error}
            initialCertification={initialCertification}
          />
        </div>

        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-xl border border-secondary-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(17,19,24,0.03)]">
            <h2 className="text-sm font-semibold text-secondary-900">Exam format</h2>
            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-secondary-100">
                <dt className="text-secondary-500 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-primary-600" />
                  Passing score
                </dt>
                <dd className="font-mono font-medium text-secondary-900">720 / 1000</dd>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-secondary-100">
                <dt className="text-secondary-500 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-secondary-400" />
                  Pacing guide
                </dt>
                <dd className="font-mono font-medium text-secondary-900">1.5 min / question</dd>
              </div>
              <div className="flex items-center justify-between pt-1.5">
                <dt className="text-secondary-500">Review mode</dt>
                <dd className="font-medium text-secondary-800">Cited explanations</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-secondary-200/90 bg-white shadow-[0_1px_2px_rgba(17,19,24,0.03)]">
            <div className="px-5 py-3.5 border-b border-secondary-200/80 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-secondary-900">Recent attempts</h2>
              <button
                type="button"
                onClick={handleViewHistory}
                className="text-xs text-secondary-500 hover:text-secondary-900 transition-colors"
              >
                All history
              </button>
            </div>
            <ul className="divide-y divide-secondary-100">
              {RECENT_BENCHMARKS.map((item, idx) => (
                <li key={idx} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-medium text-secondary-700">
                        {item.track}
                      </span>
                      <span className="text-xs text-secondary-500 truncate">{item.topic}</span>
                    </div>
                    <p className="text-[11px] text-secondary-400 mt-0.5">{item.when}</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-primary-700 tabular-nums">
                    {item.score}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}
