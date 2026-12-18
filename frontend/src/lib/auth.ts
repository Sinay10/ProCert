import type { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'

const API_BASE_URL = (
  process.env.API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  ''
).replace(/\/$/, '')

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        if (!API_BASE_URL) {
          return null
        }

        const response = await fetch(`${API_BASE_URL}/auth/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            email: credentials.email,
            password: credentials.password,
          }),
        })

        if (!response.ok) {
          return null
        }

        const data = await response.json()
        const token = data.id_token || data.access_token || data.tokens?.id_token
        const userId = data.user_id || data.user?.user_id

        if (!token || !userId) {
          return null
        }

        return {
          id: userId,
          email: data.email || data.user?.email || credentials.email,
          name: data.name || data.user?.name || credentials.email.split('@')[0],
          accessToken: token,
        }
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 60 * 60, // 1 hour, matching Cognito ID token validity
  },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.userId = user.id
        token.accessToken = user.accessToken
      }
      return token
    },
    async session({ session, token }) {
      if (token.userId) {
        session.userId = token.userId
        if (session.user) {
          session.user.id = token.userId
        }
      }
      if (token.accessToken) {
        session.accessToken = token.accessToken
      }
      return session
    },
  },
}
