'use client'

import { useState } from 'react'
import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BrandMark } from './sidebar'
import { clsx } from 'clsx'

const navigation = [
  { name: 'Dashboard', href: '/dashboard' },
  { name: 'AI Tutor', href: '/chat' },
  { name: 'Practice Quizzes', href: '/quizzes' },
  { name: 'Progress', href: '/progress' },
  { name: 'Study Path', href: '/study-path' },
  { name: 'Resources', href: '/resources' },
  { name: 'Achievements', href: '/achievements' },
]

const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === 'true'

const PAGE_META: Record<string, { title: string; code?: string }> = {
  '/dashboard': { title: 'Overview' },
  '/chat': { title: 'AI Tutor', code: IS_DEMO_MODE ? 'Sample Demo' : 'RAG + Bedrock' },
  '/quizzes': { title: 'Practice Quizzes', code: IS_DEMO_MODE ? 'Sample Demo' : 'Adaptive' },
  '/progress': { title: 'Learning Progress' },
  '/study-path': { title: 'Study Path' },
  '/resources': { title: 'Certification Resources' },
  '/achievements': { title: 'Achievements' },
}

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { data: session } = useSession()
  const pathname = usePathname()

  const activeMeta =
    Object.entries(PAGE_META).find(([prefix]) => pathname?.startsWith(prefix))?.[1] || {
      title: 'Workspace',
    }

  return (
    <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-sm border-b border-secondary-200/80">
      <nav className="h-full px-4 sm:px-6 lg:px-8" aria-label="Top">
        <div className="flex h-full w-full items-center justify-between gap-4">
          {/* Left: Mobile brand / Desktop route context */}
          <div className="flex items-center gap-2 text-sm min-w-0">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 text-secondary-400 hover:text-secondary-700 transition-colors"
            >
              <BrandMark className="w-6 h-6 lg:hidden" />
              <span className="text-[15px] lg:text-sm font-semibold lg:font-medium tracking-tight text-secondary-900 lg:text-secondary-400">
                ProCert
              </span>
            </Link>

            <span className="hidden lg:inline text-secondary-300">/</span>
            <span className="hidden lg:inline font-medium text-secondary-900 truncate">
              {activeMeta.title}
            </span>
            {activeMeta.code && (
              <span className="hidden lg:inline ml-1 font-mono text-[11px] px-1.5 py-0.5 rounded bg-secondary-100 text-secondary-600">
                {activeMeta.code}
              </span>
            )}
          </div>

          {/* Right: Active track context + Auth / Mobile menu */}
          <div className="flex items-center gap-3">
            {session ? (
              <>
                <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-md border border-secondary-200/80 bg-secondary-50/80">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-600" />
                  <span className="font-mono text-[11px] font-medium text-secondary-800">
                    SAA-C03
                  </span>
                  <span className="text-xs text-secondary-500 hidden md:inline">
                    Solutions Architect Associate
                  </span>
                </div>

                <div className="lg:hidden">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    className="p-2"
                    aria-label="Toggle navigation menu"
                  >
                    {mobileMenuOpen ? (
                      <X className="h-5 w-5" />
                    ) : (
                      <Menu className="h-5 w-5" />
                    )}
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/auth/signin">
                  <Button variant="outline" size="sm">
                    Sign In
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {session && mobileMenuOpen && (
          <div className="lg:hidden absolute inset-x-0 top-14 bg-white border-b border-secondary-200 shadow-sm px-4 py-3 z-40">
            <div className="space-y-1">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={clsx(
                    'block px-3 py-2 text-sm font-medium rounded-lg transition-colors',
                    pathname === item.href
                      ? 'bg-secondary-100 text-secondary-900'
                      : 'text-secondary-600 hover:text-secondary-900 hover:bg-secondary-50'
                  )}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {item.name}
                </Link>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  signOut()
                }}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium text-secondary-600 hover:text-secondary-900 hover:bg-secondary-50 rounded-lg"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        )}
      </nav>
    </header>
  )
}
