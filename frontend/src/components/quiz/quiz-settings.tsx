'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface QuizSettingsProps {
  onStartQuiz: (settings: {
    certification: string
    difficulty: string
    count: number
  }) => void
  loading: boolean
  error: string | null
  initialCertification?: string
}

const CERTIFICATIONS = [
  { value: 'aws-cloud-practitioner', label: 'AWS Cloud Practitioner', backendCode: 'CLF' },
  { value: 'aws-solutions-architect-associate', label: 'AWS Solutions Architect Associate', backendCode: 'SAA' },
  { value: 'aws-developer-associate', label: 'AWS Developer Associate', backendCode: 'DVA' },
  { value: 'aws-sysops-administrator-associate', label: 'AWS SysOps Administrator Associate', backendCode: 'SOA' },
  { value: 'aws-solutions-architect-professional', label: 'AWS Solutions Architect Professional', backendCode: 'SAP' },
  { value: 'aws-devops-engineer-professional', label: 'AWS DevOps Engineer Professional', backendCode: 'DOP' },
  { value: 'aws-machine-learning-specialty', label: 'AWS Machine Learning Specialty', backendCode: 'MLS' },
  { value: 'aws-security-specialty', label: 'AWS Security Specialty', backendCode: 'SCS' },
  { value: 'aws-advanced-networking-specialty', label: 'AWS Advanced Networking Specialty', backendCode: 'ANS' },
  { value: 'aws-ai-practitioner', label: 'AWS AI Practitioner', backendCode: 'AIP' },
  { value: 'aws-machine-learning-engineer-associate', label: 'AWS Machine Learning Engineer Associate', backendCode: 'MLA' },
  { value: 'aws-data-engineer-associate', label: 'AWS Data Engineer Associate', backendCode: 'DEA' },
]

const DIFFICULTIES = [
  { value: 'beginner', label: 'Beginner', description: 'Basic concepts and fundamentals' },
  { value: 'intermediate', label: 'Intermediate', description: 'Practical applications and scenarios' },
  { value: 'advanced', label: 'Advanced', description: 'Complex scenarios and best practices' },
  { value: 'mixed', label: 'Mixed', description: 'Variety of difficulty levels' },
]

const QUESTION_COUNTS = [5, 10, 15, 20, 25]

export function QuizSettings({
  onStartQuiz,
  loading,
  error,
  initialCertification,
}: QuizSettingsProps) {
  const [certification, setCertification] = useState(
    initialCertification || 'aws-advanced-networking-specialty'
  )
  const [difficulty, setDifficulty] = useState('mixed')
  const [count, setCount] = useState(10)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onStartQuiz({ certification, difficulty, count })
  }

  return (
    <Card>
      <CardHeader className="border-b border-secondary-200/70 pb-4 mb-5">
        <CardTitle className="text-base font-semibold text-secondary-900">
          Quiz Settings
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Certification Selection */}
          <div>
            <label className="block text-xs font-medium text-secondary-700 mb-2">
              Certification
            </label>
            <select
              value={certification}
              onChange={(e) => setCertification(e.target.value)}
              className="input w-full"
              required
            >
              {CERTIFICATIONS.map((cert) => (
                <option key={cert.value} value={cert.value}>
                  {cert.label}
                </option>
              ))}
            </select>
          </div>

          {/* Difficulty Selection */}
          <div>
            <label className="block text-xs font-medium text-secondary-700 mb-2">
              Difficulty Level
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {DIFFICULTIES.map((diff) => {
                const isSelected = difficulty === diff.value
                return (
                  <label
                    key={diff.value}
                    className={`relative flex cursor-pointer rounded-lg border p-3.5 transition-colors focus:outline-none ${
                      isSelected
                        ? 'border-primary-600 bg-primary-50/50'
                        : 'border-secondary-200 bg-white hover:border-secondary-300 hover:bg-secondary-50/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="difficulty"
                      value={diff.value}
                      checked={isSelected}
                      onChange={(e) => setDifficulty(e.target.value)}
                      className="sr-only"
                    />
                    <div className="flex flex-col pr-4">
                      <span className="block text-sm font-medium text-secondary-900">
                        {diff.label}
                      </span>
                      <span className="block text-xs text-secondary-500 mt-0.5">
                        {diff.description}
                      </span>
                    </div>
                    {isSelected && (
                      <div className="absolute top-3.5 right-3.5">
                        <div className="h-2 w-2 rounded-full bg-primary-600" />
                      </div>
                    )}
                  </label>
                )
              })}
            </div>
          </div>

          {/* Question Count Selection */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-medium text-secondary-700">
                Number of Questions
              </label>
              <span className="text-xs font-mono text-secondary-500">
                Estimated time: {Math.ceil(count * 1.5)} minutes
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {QUESTION_COUNTS.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setCount(num)}
                  className={`min-w-[48px] px-3.5 py-2 rounded-lg text-sm font-mono font-medium transition-colors ${
                    count === num
                      ? 'bg-primary-600 text-white'
                      : 'border border-secondary-200 bg-white text-secondary-700 hover:bg-secondary-50 hover:border-secondary-300'
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="p-3.5 bg-error-50 border border-error-200 rounded-lg">
              <p className="text-sm text-error-700">{error}</p>
            </div>
          )}

          <div className="pt-2 border-t border-secondary-200/70 flex justify-end">
            <Button type="submit" loading={loading} disabled={loading} size="lg">
              Start Quiz
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
