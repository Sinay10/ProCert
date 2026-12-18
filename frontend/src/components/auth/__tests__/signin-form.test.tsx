import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { SignInForm } from '../signin-form'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => ({ get: () => null }),
}))

describe('SignInForm', () => {
  it('renders sign in button', () => {
    render(<SignInForm />)
    expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument()
  })

  it('shows create account link', () => {
    render(<SignInForm />)
    expect(screen.getByText('New to ProCert?')).toBeInTheDocument()
    expect(screen.getByText('Create an account')).toBeInTheDocument()
  })
})