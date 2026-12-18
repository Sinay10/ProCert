# ProCert Frontend

Next.js 14 (App Router, TypeScript, Tailwind CSS, NextAuth) client for the ProCert study platform.

## Prerequisites

- Node.js 20+
- npm

## Run in standalone Demo Mode (no AWS backend)

Demo Mode serves pre-written sample answers, quizzes, progress metrics, and study paths locally in the browser with no live Bedrock model or AWS deployment:

```bash
npm ci
NEXT_PUBLIC_DEMO_MODE=true npm run dev
```

Open http://localhost:3000.

## Connect to a deployed AWS backend

```bash
cp .env.example .env.local
```

Set the API Gateway URL and NextAuth secret in `.env.local`:

```env
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_API_BASE_URL=https://<api-id>.execute-api.<region>.amazonaws.com/prod
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=<random-32-byte-secret>
```

Then start the dev server with `npm run dev`.

## Checks

```bash
npm run lint      # ESLint
npm run test:run  # 30 Vitest files (264 tests)
npm run build     # Next.js production build
```
