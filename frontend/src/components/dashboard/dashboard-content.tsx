'use client'

import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import {
  MessageSquare,
  Brain,
  TrendingUp,
  BookOpen,
  Map,
  ChevronRight,
  CheckCircle2,
  Clock,
  ArrowUpRight,
} from 'lucide-react'
import Link from 'next/link'

const metrics = [
  {
    label: 'Quiz average',
    value: '85%',
    detail: '+5% vs last week',
    accent: true,
  },
  {
    label: 'Study streak',
    value: '7 days',
    detail: '+2 days this week',
    accent: false,
  },
  {
    label: 'Weekly study time',
    value: '12.5h',
    detail: 'Target: 15h / week',
    accent: false,
  },
  {
    label: 'Active tracks',
    value: '2',
    detail: 'SAA-C03, DVA-C02',
    accent: false,
  },
]

const recentActivities = [
  {
    id: 'act-1',
    title: 'Completed Solutions Architect Practice Quiz #5',
    code: 'SAA-C03',
    meta: 'Score 92% · 2h ago',
    icon: CheckCircle2,
    href: '/quizzes',
  },
  {
    id: 'act-2',
    title: 'Reviewed VPC Gateway Endpoints vs NAT Gateway',
    code: 'AI Tutor',
    meta: 'Curated RAG · 5h ago',
    icon: MessageSquare,
    href: '/chat',
  },
  {
    id: 'act-3',
    title: 'Completed IAM Policy Evaluation & STS AssumeRole',
    code: 'SAA-C03',
    meta: '45m study · Yesterday',
    icon: BookOpen,
    href: '/study-path',
  },
  {
    id: 'act-4',
    title: 'Logged Developer Associate Lambda Cold Starts',
    code: 'DVA-C02',
    meta: '35m study · 2d ago',
    icon: Clock,
    href: '/progress',
  },
]

const workspaceTools = [
  {
    title: 'AI Tutor',
    description: 'Ask grounded questions against AWS docs',
    href: '/chat',
    icon: MessageSquare,
  },
  {
    title: 'Practice Quizzes',
    description: 'Timed exam-style drills by domain',
    href: '/quizzes',
    icon: Brain,
  },
  {
    title: 'Progress Analytics',
    description: 'Score trends and topic readiness',
    href: '/progress',
    icon: TrendingUp,
  },
  {
    title: 'Exam Resources',
    description: 'Curated guides across 12 AWS tracks',
    href: '/resources',
    icon: BookOpen,
  },
]

export function DashboardContent() {
  const { data: session } = useSession()
  const firstName =
    session?.user?.name?.split(' ')[0] ||
    session?.user?.email?.split('@')[0] ||
    'Alex'

  return (
    <div className="space-y-7">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-secondary-900">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-secondary-500 mt-1">
            Preparing for AWS Certified Solutions Architect Associate with 3 of 5 core domains complete.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link href="/chat">
            <Button variant="outline" size="md">
              Open AI Tutor
            </Button>
          </Link>
          <Link href="/quizzes">
            <Button size="md">Start Practice Quiz</Button>
          </Link>
        </div>
      </div>

      {/* Unified Hairline Metrics Strip */}
      <section
        aria-label="Study metrics"
        className="rounded-xl border border-secondary-200/90 bg-white grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-secondary-200/80 shadow-[0_1px_2px_rgba(17,19,24,0.03)]"
      >
        {metrics.map((metric) => (
          <div key={metric.label} className="px-5 py-4">
            <p className="text-xs font-medium text-secondary-500">{metric.label}</p>
            <p
              className={`mt-1.5 text-2xl font-semibold tracking-tight tabular-nums ${
                metric.accent ? 'text-primary-700' : 'text-secondary-900'
              }`}
            >
              {metric.value}
            </p>
            <p className="mt-1 text-xs text-secondary-500 font-mono">{metric.detail}</p>
          </div>
        ))}
      </section>

      {/* Asymmetric Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Primary Column (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Active Track Focus Panel */}
          <section className="rounded-xl border border-secondary-200/90 bg-white p-6 shadow-[0_1px_2px_rgba(17,19,24,0.03)]">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-medium px-2 py-0.5 rounded bg-primary-50 text-primary-700 border border-primary-200/70">
                    SAA-C03
                  </span>
                  <span className="text-xs text-secondary-500">Active study track</span>
                </div>
                <h2 className="mt-2.5 text-lg font-semibold tracking-tight text-secondary-900">
                  AWS Solutions Architect Associate
                </h2>
                <p className="mt-1 text-sm text-secondary-600">
                  Up next: <span className="font-medium text-secondary-900">VPC Networking &amp; Private Endpoints</span> · 1h 45m remaining
                </p>
              </div>
              <div className="text-right">
                <span className="font-mono text-2xl font-semibold text-secondary-900 tabular-nums">
                  60%
                </span>
                <p className="text-xs text-secondary-500">3 of 5 domains</p>
              </div>
            </div>

            {/* Domain Segmented Progress */}
            <div className="mt-5">
              <div className="h-2 w-full rounded-full bg-secondary-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary-600 transition-all duration-300"
                  style={{ width: '60%' }}
                />
              </div>
              <div className="mt-3 grid grid-cols-5 gap-2 text-[11px] text-secondary-500">
                <span className="text-secondary-800 font-medium truncate">1. EC2 &amp; Compute</span>
                <span className="text-secondary-800 font-medium truncate">2. S3 &amp; Storage</span>
                <span className="text-secondary-800 font-medium truncate">3. IAM Security</span>
                <span className="text-primary-700 font-medium truncate">4. VPC Networking</span>
                <span className="text-secondary-400 truncate">5. Serverless</span>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-secondary-200/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-secondary-500">
                <Map className="w-3.5 h-3.5 text-secondary-400" />
                <span>Estimated exam readiness: 82% (passing threshold 72%)</span>
              </div>
              <div className="flex items-center gap-2">
                <Link href="/study-path">
                  <Button variant="primary" size="sm">
                    Resume Study Path
                  </Button>
                </Link>
              </div>
            </div>
          </section>

          {/* Recent Activity Ledger */}
          <section className="rounded-xl border border-secondary-200/90 bg-white shadow-[0_1px_2px_rgba(17,19,24,0.03)]">
            <div className="px-6 py-4 border-b border-secondary-200/80 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-secondary-900">Recent activity</h2>
              <Link
                href="/progress"
                className="text-xs font-medium text-secondary-500 hover:text-secondary-900 transition-colors inline-flex items-center gap-1"
              >
                <span>View analytics</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <ul className="divide-y divide-secondary-200/70">
              {recentActivities.map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      className="flex items-center justify-between gap-4 px-6 py-3.5 hover:bg-secondary-50/80 transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <Icon className="w-4 h-4 text-secondary-400 flex-shrink-0" strokeWidth={1.75} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-secondary-900 truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-secondary-500 mt-0.5">{item.meta}</p>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-secondary-100 text-secondary-600 flex-shrink-0">
                        {item.code}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>

        {/* Secondary Rail (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Recommended Next Actions */}
          <section className="rounded-xl border border-secondary-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(17,19,24,0.03)]">
            <h2 className="text-sm font-semibold text-secondary-900">Recommended next</h2>
            <p className="text-xs text-secondary-500 mt-0.5">
              Prioritized from your recent domain accuracy
            </p>

            <div className="mt-4 space-y-3">
              <div className="rounded-lg border border-secondary-200/80 border-l-2 border-l-primary-600 p-3.5 bg-secondary-50/40">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-secondary-900">
                    Focus on Lambda &amp; EventBridge
                  </p>
                  <span className="font-mono text-[11px] text-primary-700">High</span>
                </div>
                <p className="text-xs text-secondary-600 mt-1 leading-relaxed">
                  Serverless questions averaged 74% across your last 3 drills. Review cold starts and concurrency limits.
                </p>
                <div className="mt-3">
                  <Link href="/chat">
                    <Button size="sm" variant="outline">
                      Review with AI Tutor
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="rounded-lg border border-secondary-200/80 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-secondary-900">
                    Timed SAA-C03 Practice Set
                  </p>
                  <span className="font-mono text-[11px] text-secondary-500">15m</span>
                </div>
                <p className="text-xs text-secondary-600 mt-1 leading-relaxed">
                  Your storage and IAM scores are above 88%. Run a mixed 10-question timed check.
                </p>
                <div className="mt-3">
                  <Link href="/quizzes">
                    <Button size="sm" variant="outline">
                      Take Quiz
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* Compact Workspace Tools */}
          <section className="rounded-xl border border-secondary-200/90 bg-white shadow-[0_1px_2px_rgba(17,19,24,0.03)]">
            <div className="px-5 py-3.5 border-b border-secondary-200/80">
              <h2 className="text-sm font-semibold text-secondary-900">Workspace tools</h2>
            </div>
            <div className="divide-y divide-secondary-200/70">
              {workspaceTools.map((tool) => {
                const Icon = tool.icon
                return (
                  <Link
                    key={tool.title}
                    href={tool.href}
                    className="group flex items-center justify-between gap-3 px-5 py-3 hover:bg-secondary-50/80 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon
                        className="w-4 h-4 text-secondary-500 group-hover:text-primary-600 transition-colors flex-shrink-0"
                        strokeWidth={1.75}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-secondary-900 truncate">
                          {tool.title}
                        </p>
                        <p className="text-xs text-secondary-500 truncate">
                          {tool.description}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-secondary-300 group-hover:text-secondary-600 flex-shrink-0 transition-colors" />
                  </Link>
                )
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
