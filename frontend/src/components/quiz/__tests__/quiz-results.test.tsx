import { render, screen, fireEvent } from '@testing-library/react'
import { vi } from 'vitest'
import { QuizResults } from '../quiz-results'
import { QuizResult, QuizResponse } from '@/types/api'

const mockQuiz: QuizResponse = {
  quiz_id: 'test-quiz-id',
  questions: [
    {
      question_id: 'q1',
      question_text: 'What is AWS Lambda?',
      options: ['A) Serverless compute', 'B) Database service', 'C) Storage service', 'D) Network service'],
      correct_answer: 'A',
      explanation: 'AWS Lambda is a serverless compute service.'
    },
    {
      question_id: 'q2',
      question_text: 'What is Amazon S3?',
      options: ['A) Compute service', 'B) Storage service', 'C) Database service', 'D) Network service'],
      correct_answer: 'B',
      explanation: 'Amazon S3 is an object storage service.'
    }
  ],
  metadata: {
    certification_type: 'CCP',
    difficulty: 'beginner',
    count: 2
  }
}

const mockResult: QuizResult = {
  quiz_id: 'test-quiz-id',
  score: 75,
  correct_answers: 1,
  total_questions: 2,
  percentage: 75,
  results: [
    {
      question_id: 'q1',
      question_text: 'What is AWS Lambda?',
      options: ['A) Serverless compute', 'B) Database service', 'C) Storage service', 'D) Network service'],
      user_answer: 'A',
      correct_answer: 'A',
      is_correct: true,
      explanation: 'AWS Lambda is a serverless compute service.',
      category: 'Compute'
    },
    {
      question_id: 'q2',
      question_text: 'What is Amazon S3?',
      options: ['A) Compute service', 'B) Storage service', 'C) Database service', 'D) Network service'],
      user_answer: 'C',
      correct_answer: 'B',
      is_correct: false,
      explanation: 'Amazon S3 is an object storage service.',
      category: 'Storage'
    }
  ],
  completed_at: '2025-08-18T12:00:00Z',
  performance_summary: {
    passed: true,
    grade: 'C',
    time_taken: '2m'
  }
}

const mockUserAnswers = ['A', 'C']

describe('QuizResults', () => {
  const mockOnRetakeQuiz = vi.fn()
  const mockOnViewHistory = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('displays overall score and performance', () => {
    render(
      <QuizResults
        result={mockResult}
        quiz={mockQuiz}
        userAnswers={mockUserAnswers}
        onRetakeQuiz={mockOnRetakeQuiz}
        onViewHistory={mockOnViewHistory}
      />
    )

    expect(screen.getByText('Quiz Complete!')).toBeInTheDocument()
    expect(screen.getByText('75%')).toBeInTheDocument()
    expect(screen.getByText('1 out of 2 correct')).toBeInTheDocument()
  })

  it('shows appropriate performance message based on score', () => {
    const highScoreResult = { ...mockResult, percentage: 95 }
    const { rerender } = render(
      <QuizResults
        result={highScoreResult}
        quiz={mockQuiz}
        userAnswers={mockUserAnswers}
        onRetakeQuiz={mockOnRetakeQuiz}
        onViewHistory={mockOnViewHistory}
      />
    )

    expect(screen.getByText(/Excellent work!/)).toBeInTheDocument()

    const lowScoreResult = { ...mockResult, percentage: 45 }
    rerender(
      <QuizResults
        result={lowScoreResult}
        quiz={mockQuiz}
        userAnswers={mockUserAnswers}
        onRetakeQuiz={mockOnRetakeQuiz}
        onViewHistory={mockOnViewHistory}
      />
    )

    expect(screen.getByText(/Keep studying!/)).toBeInTheDocument()
  })

  it('displays quiz metadata', () => {
    render(
      <QuizResults
        result={mockResult}
        quiz={mockQuiz}
        userAnswers={mockUserAnswers}
        onRetakeQuiz={mockOnRetakeQuiz}
        onViewHistory={mockOnViewHistory}
      />
    )

    expect(screen.getByText('Quiz Details')).toBeInTheDocument()
    expect(screen.getByText('CCP')).toBeInTheDocument()
    expect(screen.getByText('beginner')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('shows question-by-question review', () => {
    render(
      <QuizResults
        result={mockResult}
        quiz={mockQuiz}
        userAnswers={mockUserAnswers}
        onRetakeQuiz={mockOnRetakeQuiz}
        onViewHistory={mockOnViewHistory}
      />
    )

    expect(screen.getByText('Question Review')).toBeInTheDocument()

    expect(screen.getByText('Question 1')).toBeInTheDocument()
    expect(screen.getByText('What is AWS Lambda?')).toBeInTheDocument()
    expect(screen.getByText('Correct')).toBeInTheDocument()

    expect(screen.getByText('Question 2')).toBeInTheDocument()
    expect(screen.getByText('What is Amazon S3?')).toBeInTheDocument()
    expect(screen.getByText('Incorrect')).toBeInTheDocument()
  })

  it('shows user answers and correct answers', () => {
    render(
      <QuizResults
        result={mockResult}
        quiz={mockQuiz}
        userAnswers={mockUserAnswers}
        onRetakeQuiz={mockOnRetakeQuiz}
        onViewHistory={mockOnViewHistory}
      />
    )

    expect(screen.getAllByText('A: Serverless compute').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('C: Database service')).toBeInTheDocument()
    expect(screen.getByText('B: Storage service')).toBeInTheDocument()
  })

  it('calls onRetakeQuiz when Take Another Quiz is clicked', () => {
    render(
      <QuizResults
        result={mockResult}
        quiz={mockQuiz}
        userAnswers={mockUserAnswers}
        onRetakeQuiz={mockOnRetakeQuiz}
        onViewHistory={mockOnViewHistory}
      />
    )

    fireEvent.click(screen.getByText('Take Another Quiz'))
    expect(mockOnRetakeQuiz).toHaveBeenCalledTimes(1)
  })

  it('calls onViewHistory when View History is clicked', () => {
    render(
      <QuizResults
        result={mockResult}
        quiz={mockQuiz}
        userAnswers={mockUserAnswers}
        onRetakeQuiz={mockOnRetakeQuiz}
        onViewHistory={mockOnViewHistory}
      />
    )

    fireEvent.click(screen.getByText('View History'))
    expect(mockOnViewHistory).toHaveBeenCalledTimes(1)
  })

  it('applies correct styling for correct and incorrect answers', () => {
    render(
      <QuizResults
        result={mockResult}
        quiz={mockQuiz}
        userAnswers={mockUserAnswers}
        onRetakeQuiz={mockOnRetakeQuiz}
        onViewHistory={mockOnViewHistory}
      />
    )

    const successContainer = document.querySelector('.border-success-200.bg-success-50')
    const errorContainer = document.querySelector('.border-error-200.bg-error-50')

    expect(successContainer).toBeInTheDocument()
    expect(errorContainer).toBeInTheDocument()
  })

  it('uses appropriate score colors based on performance', () => {
    const { rerender } = render(
      <QuizResults
        result={{ ...mockResult, percentage: 90 }}
        quiz={mockQuiz}
        userAnswers={mockUserAnswers}
        onRetakeQuiz={mockOnRetakeQuiz}
        onViewHistory={mockOnViewHistory}
      />
    )

    expect(screen.getByText('90%')).toHaveClass('text-success-600')

    rerender(
      <QuizResults
        result={{ ...mockResult, percentage: 65 }}
        quiz={mockQuiz}
        userAnswers={mockUserAnswers}
        onRetakeQuiz={mockOnRetakeQuiz}
        onViewHistory={mockOnViewHistory}
      />
    )

    expect(screen.getByText('65%')).toHaveClass('text-warning-600')

    rerender(
      <QuizResults
        result={{ ...mockResult, percentage: 45 }}
        quiz={mockQuiz}
        userAnswers={mockUserAnswers}
        onRetakeQuiz={mockOnRetakeQuiz}
        onViewHistory={mockOnViewHistory}
      />
    )

    expect(screen.getByText('45%')).toHaveClass('text-error-600')
  })
})
