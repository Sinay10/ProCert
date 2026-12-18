import { Metadata } from 'next'
import { ChatInterface } from '@/components/chat/chat-interface'

export const metadata: Metadata = {
  title: 'AI Tutor - ProCert Learning Platform',
  description: 'Ask grounded AWS certification questions with curated RAG citations',
}

export default function ChatPage() {
  return (
    <div className="h-[calc(100vh-112px)] min-h-[600px] flex flex-col">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-secondary-900">
            AI Tutor
          </h1>
          <p className="text-sm text-secondary-500 mt-0.5">
            Grounded answers from curated AWS certification guides, with optional expanded context.
          </p>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <ChatInterface
          className="h-full"
          initialCertification="aws-solutions-architect-associate"
        />
      </div>
    </div>
  )
}
