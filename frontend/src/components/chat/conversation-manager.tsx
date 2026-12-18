'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { Conversation } from '@/types/api'
import { History, Trash2, ChevronDown } from 'lucide-react'

interface ConversationManagerProps {
  conversations: Conversation[]
  currentConversationId: string | null
  onLoadConversation: (conversation: Conversation) => void
  onDeleteConversation: (conversationId: string) => void
  onConversationsChange: (conversations: Conversation[]) => void
}

export function ConversationManager({
  conversations,
  currentConversationId,
  onLoadConversation,
  onDeleteConversation,
  onConversationsChange,
}: ConversationManagerProps) {
  const { data: session } = useSession()
  const [isExpanded, setIsExpanded] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const loadConversations = useCallback(async () => {
    if (!session?.user) return

    setIsLoading(true)
    try {
      const userConversations: Conversation[] = []
      onConversationsChange(userConversations)
    } catch (error) {
      console.error('Failed to load conversations:', error)
    } finally {
      setIsLoading(false)
    }
  }, [session?.user, onConversationsChange])

  useEffect(() => {
    if (session?.user) {
      loadConversations()
    }
  }, [session?.user, loadConversations])

  const formatConversationTitle = (conversation: Conversation): string => {
    if (conversation.messages.length === 0) return 'Empty conversation'
    const firstUserMessage = conversation.messages.find((m) => m.role === 'user')
    if (!firstUserMessage) return 'New conversation'
    const title = firstUserMessage.content.slice(0, 48)
    return title.length < firstUserMessage.content.length ? `${title}...` : title
  }

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60)

    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } else if (diffInHours < 24 * 7) {
      return date.toLocaleDateString([], { weekday: 'short' })
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
    }
  }

  if (!session?.user) return null

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="h-8 px-3 rounded-lg border border-secondary-200 bg-white hover:bg-secondary-50 text-xs font-medium text-secondary-700 inline-flex items-center gap-1.5 transition-colors"
      >
        <History className="w-3.5 h-3.5 text-secondary-400" />
        <span>History ({conversations.length})</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-secondary-400 transition-transform ${
            isExpanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isExpanded && (
        <div className="absolute right-0 mt-2 w-80 rounded-xl border border-secondary-200 bg-white shadow-lg z-30 overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-secondary-200/80 text-xs font-medium text-secondary-700">
            Recent Conversations ({conversations.length})
          </div>
          {isLoading ? (
            <div className="p-4 text-center text-xs text-secondary-500">
              Loading conversations...
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-4 text-center text-xs text-secondary-500">
              No previous conversations found
            </div>
          ) : (
            <div className="max-h-64 overflow-y-auto divide-y divide-secondary-200/70">
              {conversations.map((conversation) => (
                <div
                  key={conversation.conversation_id}
                  className={`flex items-center gap-2 p-3 hover:bg-secondary-50 transition-colors ${
                    currentConversationId === conversation.conversation_id
                      ? 'bg-primary-50/50 border-l-2 border-primary-600'
                      : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onLoadConversation(conversation)
                      setIsExpanded(false)
                    }}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="text-xs font-medium text-secondary-900 truncate">
                      {formatConversationTitle(conversation)}
                    </div>
                    <div className="text-[11px] text-secondary-500 flex items-center gap-1.5 mt-0.5">
                      <span>{formatDate(conversation.created_at)}</span>
                      {conversation.certification_context && (
                        <>
                          <span>·</span>
                          <span className="truncate">{conversation.certification_context}</span>
                        </>
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteConversation(conversation.conversation_id)}
                    aria-label="Delete conversation"
                    className="p-1.5 rounded text-secondary-400 hover:text-error-600 hover:bg-error-50 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
