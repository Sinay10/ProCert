'use client'

import { ChatMessage } from '@/types/api'
import { MessageBubble } from './message-bubble'
import { TypingIndicator } from './typing-indicator'
import { BookOpen } from 'lucide-react'

interface MessageListProps {
  messages: ChatMessage[]
  isTyping?: boolean
  className?: string
  onSuggestionSelect?: (prompt: string) => void
}

const STARTER_PROMPTS = [
  'How can EC2 instances in a private subnet access Amazon S3 without a NAT gateway?',
  'Compare SQS Standard vs FIFO queues for decoupled Lambda processing.',
  'When should I choose DynamoDB Global Tables over Aurora Global Database?',
]

export function MessageList({
  messages,
  isTyping = false,
  className,
  onSuggestionSelect,
}: MessageListProps) {
  if (messages.length === 0 && !isTyping) {
    return (
      <div className={`flex items-center justify-center h-full px-6 py-10 ${className}`}>
        <div className="max-w-xl w-full">
          <div className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-secondary-100 text-secondary-700 mb-4">
            <BookOpen className="w-4 h-4" strokeWidth={1.75} />
          </div>
          <h3 className="text-base font-semibold text-secondary-900">
            Start a conversation
          </h3>
          <p className="text-sm text-secondary-500 mt-1 max-w-md">
            Ask anything about AWS exam domains. Curated mode answers strictly from indexed certification guides and cites every document.
          </p>

          {onSuggestionSelect && (
            <div className="mt-5 space-y-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSuggestionSelect(prompt)}
                  className="w-full text-left px-3.5 py-2.5 rounded-lg border border-secondary-200/90 bg-secondary-50/50 hover:bg-secondary-100/70 hover:border-secondary-300 text-xs text-secondary-700 transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className={`p-5 sm:p-6 space-y-5 max-w-4xl mx-auto ${className}`}>
      {messages.map((message, index) => (
        <MessageBubble key={`${message.timestamp}-${index}`} message={message} />
      ))}

      {isTyping && <TypingIndicator />}
    </div>
  )
}
