import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { BrandMark } from '@/components/layout/sidebar'
import { MessageSquare, Brain, TrendingUp, BookOpen, CheckCircle2 } from 'lucide-react'

const capabilities = [
  {
    name: 'Grounded AI Tutor',
    description: 'Ask AWS architecture questions and get cited answers strictly from curated exam guides or expanded context.',
    icon: MessageSquare,
  },
  {
    name: 'Adaptive Practice Quizzes',
    description: 'Timed drills across 12 AWS tracks that surface weak domains and explain every distractor.',
    icon: Brain,
  },
  {
    name: 'Readiness Analytics',
    description: 'Track score velocity against the 720 passing threshold alongside daily study habits.',
    icon: TrendingUp,
  },
  {
    name: 'Structured Roadmaps',
    description: 'Follow prioritized study paths mapped directly to AWS exam blueprints and whitepapers.',
    icon: BookOpen,
  },
]

const highlights = [
  'Curated RAG citations linked to indexed AWS guides',
  'Coverage across Foundational, Associate, Professional, and Specialty exams',
  'Domain-level readiness tracking and score history',
  'Adaptive difficulty tuning from beginner to exam-day scenarios',
]

export function LandingPage() {
  return (
    <div className="min-h-screen bg-secondary-50 text-secondary-900">
      <header className="bg-white border-b border-secondary-200/80">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8 h-16 flex justify-between items-center">
          <div className="flex items-center gap-2.5">
            <BrandMark className="w-7 h-7" />
            <span className="text-[15px] font-semibold tracking-tight text-secondary-900">
              ProCert
            </span>
          </div>
          <Link href="/auth/signin">
            <Button size="sm">Sign In</Button>
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8 py-20 space-y-24">
        <section className="max-w-3xl">
          <p className="font-mono text-xs text-primary-700 font-medium mb-4">
            AWS Certification Workbench
          </p>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-secondary-900 leading-[1.1]">
            Structured preparation for AWS certification exams.
          </h1>
          <p className="mt-5 text-base text-secondary-600 leading-relaxed max-w-2xl">
            Combine citation-grounded RAG tutoring, adaptive practice quizzes, and domain readiness analytics in one quiet engineering workspace.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/auth/signin">
              <Button size="lg">Open Workspace</Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="outline" size="lg">
                View Dashboard
              </Button>
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {capabilities.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.name}
                className="rounded-xl border border-secondary-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(17,19,24,0.03)]"
              >
                <Icon className="w-4 h-4 text-primary-600 mb-3.5" strokeWidth={1.75} />
                <h2 className="text-sm font-semibold text-secondary-900">{item.name}</h2>
                <p className="mt-1.5 text-xs text-secondary-500 leading-relaxed">
                  {item.description}
                </p>
              </div>
            )
          })}
        </section>

        <section className="rounded-xl border border-secondary-200/90 bg-white p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-secondary-900">
              Built for exam accuracy, not generic trivia.
            </h2>
            <p className="text-sm text-secondary-600 leading-relaxed">
              Every answer and study recommendation is grounded in indexed AWS exam blueprints and architectural best practices.
            </p>
            <ul className="space-y-2.5 pt-2">
              {highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-secondary-700">
                  <CheckCircle2 className="w-4 h-4 text-primary-600 mt-0.5 flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-secondary-200/80 bg-secondary-50/70 p-5 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-secondary-500">
              <span>SAA-C03 · Readiness</span>
              <span className="text-primary-700 font-medium">82%</span>
            </div>
            <div className="h-1.5 bg-secondary-200 rounded-full overflow-hidden">
              <div className="h-full w-[82%] bg-primary-600 rounded-full" />
            </div>
            <div className="pt-2 space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-secondary-200/70">
                <span className="text-secondary-600">Design Resilient Architectures</span>
                <span className="font-mono text-secondary-900">88%</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-secondary-200/70">
                <span className="text-secondary-600">Design Secure Architectures</span>
                <span className="font-mono text-secondary-900">91%</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-secondary-600">VPC &amp; Private Connectivity</span>
                <span className="font-mono text-primary-700">In progress</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-secondary-200/80 bg-white py-8">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8 flex items-center justify-between text-xs text-secondary-500">
          <div className="flex items-center gap-2">
            <BrandMark className="w-5 h-5" />
            <span className="font-medium text-secondary-800">ProCert</span>
          </div>
          <span>AWS Certification Study Workbench</span>
        </div>
      </footer>
    </div>
  )
}
