import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { LandingPage } from '@/components/landing/landing-page'

export default async function HomePage() {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
    redirect('/dashboard')
  }

  const session = await getServerSession(authOptions)

  if (session) {
    redirect('/dashboard')
  }

  return <LandingPage />
}
