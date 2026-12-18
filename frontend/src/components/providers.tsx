'use client'

import { SessionProvider } from 'next-auth/react'
import type { Session } from 'next-auth'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { useState } from 'react'

const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === 'true'

const DEMO_SESSION: Session = {
  user: {
    id: 'demo-user',
    name: 'Alex Morgan',
    email: 'demo@procert.dev',
  },
  userId: 'demo-user',
  accessToken: 'demo-session-token',
  expires: '2099-01-01T00:00:00.000Z',
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 minute
            retry: (failureCount, error: any) => {
              if (error?.response?.status >= 400 && error?.response?.status < 500) {
                return false
              }
              return failureCount < 3
            },
          },
        },
      })
  )

  return (
    <SessionProvider
      session={IS_DEMO_MODE ? DEMO_SESSION : undefined}
      refetchOnWindowFocus={!IS_DEMO_MODE}
    >
      <QueryClientProvider client={queryClient}>
        {children}
        {process.env.NODE_ENV === 'development' && (
          <ReactQueryDevtools initialIsOpen={false} />
        )}
      </QueryClientProvider>
    </SessionProvider>
  )
}
