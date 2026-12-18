'use client'

import { ChatMessage } from '@/types/api'
import { SourceCitations } from './source-citations'
import { ModeIndicator } from './mode-indicator'

interface MessageBubbleProps {
  message: ChatMessage
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user'
  const timestamp = new Date(message.timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {/* Assistant avatar on left */}
      {!isUser && (
        <div className="flex-shrink-0 mt-0.5">
          <div className="w-7 h-7 rounded-lg bg-secondary-900 text-white flex items-center justify-center font-mono text-[11px] font-medium">
            AI
          </div>
        </div>
      )}

      <div className={`max-w-[78%] ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        {/* Message body */}
        <div
          className={`px-4 py-3 text-sm leading-relaxed ${
            isUser
              ? 'rounded-2xl rounded-tr-sm bg-secondary-900 text-white'
              : 'rounded-2xl rounded-tl-sm bg-secondary-50/90 border border-secondary-200/80 text-secondary-900'
          }`}
        >
          <div className="whitespace-pre-wrap break-words">{message.content}</div>
        </div>

        {/* Source citations for assistant messages */}
        {!isUser && message.sources && message.sources.length > 0 && (
          <div className="mt-2 w-full">
            <SourceCitations sources={message.sources} mode={message.mode_used} />
          </div>
        )}

        {/* Metadata row */}
        <div
          className={`mt-1.5 flex items-center gap-2 text-[11px] text-secondary-400 ${
            isUser ? 'justify-end' : 'justify-start'
          }`}
        >
          <span className="font-mono">{timestamp}</span>
          {!isUser && message.mode_used && <ModeIndicator mode={message.mode_used} />}
        </div>
      </div>

      {/* User avatar on right */}
      {isUser && (
        <div className="flex-shrink-0 mt-0.5">
          <div className="w-7 h-7 rounded-lg bg-secondary-200 text-secondary-700 flex items-center justify-center font-mono text-[11px] font-medium">
            U
          </div>
        </div>
      )}
    </div>
  )
}
