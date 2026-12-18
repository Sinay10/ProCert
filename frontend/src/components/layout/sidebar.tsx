'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { useSession, signOut } from 'next-auth/react'
import { clsx } from 'clsx'
import {
  LayoutDashboard,
  MessageSquare,
  Brain,
  TrendingUp,
  Map,
  BookOpen,
  Award,
  LogOut,
} from 'lucide-react'

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'AI Tutor', href: '/chat', icon: MessageSquare },
  { name: 'Practice Quizzes', href: '/quizzes', icon: Brain },
  { name: 'Progress', href: '/progress', icon: TrendingUp },
  { name: 'Study Path', href: '/study-path', icon: Map },
  { name: 'Resources', href: '/resources', icon: BookOpen },
  { name: 'Achievements', href: '/achievements', icon: Award },
]

interface SidebarProps {
  className?: string
  onNavigate?: () => void
}

export function BrandMark({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="28" height="28" rx="7" fill="#111318" />
      <path
        d="M7.5 11.25L14 7.5L20.5 11.25L14 15L7.5 11.25Z"
        fill="#FFFFFF"
      />
      <path
        d="M7.5 15.25L14 19L20.5 15.25"
        stroke="#94A3B8"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 19L20.5 15.25"
        stroke="#14B8A6"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="20.5" cy="11.25" r="1.75" fill="#14B8A6" />
    </svg>
  )
}

export function Sidebar({ className, onNavigate }: SidebarProps) {
  const pathname = usePathname()
  const { data: session } = useSession()
  const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true'

  const displayName = session?.user?.name || 'Alex Morgan'
  const displayEmail = session?.user?.email || 'demo@procert.dev'
  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div
      className={clsx(
        'flex flex-col h-full bg-white border-r border-secondary-200/90',
        className
      )}
    >
      {/* Brand Header */}
      <div className="h-14 px-5 flex items-center justify-between border-b border-secondary-200/70">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5 group"
        >
          <BrandMark className="w-7 h-7 transition-transform duration-150 group-hover:scale-[1.03]" />
          <span className="text-[15px] font-semibold tracking-tight text-secondary-900">
            ProCert
          </span>
          <span className="font-mono text-[10px] font-medium px-1.5 py-0.5 rounded bg-secondary-100 text-secondary-600">
            AWS
          </span>
        </Link>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto" aria-label="Workspace">
        {navigation.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`)

          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={onNavigate}
              className={clsx(
                'relative group flex items-center px-3 py-2 text-[13.5px] rounded-lg transition-colors duration-150',
                isActive
                  ? 'bg-secondary-100/90 text-secondary-900 font-medium'
                  : 'text-secondary-600 hover:text-secondary-900 hover:bg-secondary-50 font-normal'
              )}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r-full bg-primary-600"
                />
              )}
              <Icon
                strokeWidth={1.75}
                className={clsx(
                  'mr-3 h-[17px] w-[17px] flex-shrink-0 transition-colors',
                  isActive
                    ? 'text-primary-600'
                    : 'text-secondary-400 group-hover:text-secondary-600'
                )}
              />
              <span className="truncate">{item.name}</span>
            </Link>
          )
        })}
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-secondary-200/80">
        {isDemo && (
          <div className="mb-2.5 px-2.5 py-1.5 rounded-lg bg-secondary-50 border border-secondary-200/70 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary-600" />
              <span className="text-[11px] font-medium text-secondary-700">
                Demo workspace
              </span>
            </div>
            <span className="font-mono text-[10px] text-secondary-400">
              SAA-C03
            </span>
          </div>
        )}
        <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-7 w-7 rounded-full bg-secondary-900 text-white text-[11px] font-medium flex items-center justify-center flex-shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-secondary-900 truncate">
                {displayName}
              </p>
              <p className="text-[11px] text-secondary-500 truncate">
                {displayEmail}
              </p>
            </div>
          </div>
          {session && (
            <button
              type="button"
              onClick={() => signOut()}
              title="Sign out"
              aria-label="Sign out"
              className="p-1.5 rounded-md text-secondary-400 hover:text-secondary-700 hover:bg-secondary-100 transition-colors flex-shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
