'use client'

import { useState, useRef, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { ChatMessage, ChatRequest, ChatResponse, Conversation } from '@/types/api'
import { apiClient, API_ENDPOINTS, isDemoMode } from '@/lib/api-client'
import { MessageList } from './message-list'
import { MessageInput } from './message-input'
import { ModeSelector } from './mode-selector'
import { ConversationManager } from './conversation-manager'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Plus, MessageSquare } from 'lucide-react'

interface ChatInterfaceProps {
  className?: string
  initialCertification?: string
}

export function ChatInterface({ className, initialCertification = '' }: ChatInterfaceProps) {
  const { data: session } = useSession()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [currentMode, setCurrentMode] = useState<'rag' | 'enhanced'>('rag')
  const [selectedCertification, setSelectedCertification] = useState<string>(initialCertification)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    if (messagesEndRef.current && typeof messagesEndRef.current.scrollIntoView === 'function') {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = async (content: string) => {
    if (!content.trim() || isLoading) return

    const userMessage: ChatMessage = {
      role: 'user',
      content: content.trim(),
      timestamp: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, userMessage])
    setIsLoading(true)
    setIsTyping(true)

    try {
      const request: ChatRequest = {
        message: content.trim(),
        mode: currentMode,
        conversation_id: conversationId || undefined,
        certification: selectedCertification || undefined,
      }

      const response = await apiClient.post<ChatResponse>(
        API_ENDPOINTS.CHAT_MESSAGE,
        request
      )

      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: response.response,
        timestamp: new Date().toISOString(),
        sources: response.sources,
        mode_used: response.mode_used as 'rag' | 'enhanced',
      }

      setMessages((prev) => [...prev, assistantMessage])

      if (!conversationId && response.conversation_id) {
        setConversationId(response.conversation_id)
      }
    } catch (error: any) {
      console.error('Failed to send message:', error)

      let errorContent = 'Sorry, I encountered an error while processing your message. Please try again.'

      if (error?.response?.status === 401) {
        errorContent = 'Authentication required. Please sign in to use the chat feature.'
      } else if (error?.response?.status === 403) {
        errorContent = 'Your session has expired. Please sign out and sign back in to continue.'
      } else if (error?.response?.status === 429) {
        errorContent = 'Rate limit exceeded. Please wait a moment before sending another message.'
      } else if (error?.response?.status >= 500) {
        errorContent = 'The AI service is temporarily unavailable. Please try again in a few moments.'
      } else if (error?.code === 'NETWORK_ERROR' || error?.message?.includes('Network Error')) {
        errorContent = 'Network connection error. Please check your internet connection and try again.'
      }

      const errorMessage: ChatMessage = {
        role: 'assistant',
        content: errorContent,
        timestamp: new Date().toISOString(),
      }

      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
      setIsTyping(false)
    }
  }

  const handleNewConversation = () => {
    setMessages([])
    setConversationId(null)
  }

  const handleLoadConversation = async (conversation: Conversation) => {
    setMessages(conversation.messages)
    setConversationId(conversation.conversation_id)
    if (conversation.certification_context) {
      setSelectedCertification(conversation.certification_context)
    }
  }

  const handleDeleteConversation = async (deletedConversationId: string) => {
    try {
      await apiClient.delete(API_ENDPOINTS.CHAT_CONVERSATION(deletedConversationId))
      setConversations((prev) => prev.filter((c) => c.conversation_id !== deletedConversationId))

      if (deletedConversationId === conversationId) {
        handleNewConversation()
      }
    } catch (error) {
      console.error('Failed to delete conversation:', error)
    }
  }

  const certificationOptions = [
    { value: '', label: 'All Certifications' },
    { value: 'aws-cloud-practitioner', label: 'AWS Cloud Practitioner' },
    { value: 'aws-solutions-architect-associate', label: 'AWS Solutions Architect Associate' },
    { value: 'aws-developer-associate', label: 'AWS Developer Associate' },
    { value: 'aws-sysops-administrator-associate', label: 'AWS SysOps Administrator Associate' },
    { value: 'aws-solutions-architect-professional', label: 'AWS Solutions Architect Professional' },
    { value: 'aws-devops-engineer-professional', label: 'AWS DevOps Engineer Professional' },
    { value: 'aws-machine-learning-specialty', label: 'AWS Machine Learning Specialty' },
    { value: 'aws-security-specialty', label: 'AWS Security Specialty' },
    { value: 'aws-advanced-networking-specialty', label: 'AWS Advanced Networking Specialty' },
    { value: 'aws-ai-practitioner', label: 'AWS AI Practitioner' },
    { value: 'aws-machine-learning-engineer-associate', label: 'AWS Machine Learning Engineer Associate' },
    { value: 'aws-data-engineer-associate', label: 'AWS Data Engineer Associate' },
  ]

  if (!session) {
    return (
      <Card className="p-8 text-center">
        <div className="max-w-md mx-auto">
          <MessageSquare className="mx-auto h-10 w-10 text-secondary-400 mb-3" strokeWidth={1.5} />
          <h3 className="text-base font-semibold text-secondary-900 mb-1.5">
            Sign in to chat
          </h3>
          <p className="text-sm text-secondary-600">
            Please sign in to access the AI chat assistant for personalized AWS certification help.
          </p>
        </div>
      </Card>
    )
  }

  return (
    <div
      className={`flex flex-col h-full rounded-xl border border-secondary-200/90 bg-white shadow-[0_1px_2px_rgba(17,19,24,0.03)] overflow-hidden ${className}`}
    >
      {/* Unified Top Control Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-4 py-3 border-b border-secondary-200/80 bg-secondary-50/60">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
          <div className="min-w-0 sm:w-72">
            <label htmlFor="certification-select" className="sr-only">
              Certification Focus
            </label>
            <select
              id="certification-select"
              value={selectedCertification}
              onChange={(e) => setSelectedCertification(e.target.value)}
              className="w-full h-9 px-3 text-xs font-medium text-secondary-800 bg-white border border-secondary-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600/20 focus:border-primary-600"
            >
              {certificationOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:w-72">
            <ModeSelector currentMode={currentMode} onModeChange={setCurrentMode} compact />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ConversationManager
            conversations={conversations}
            currentConversationId={conversationId}
            onLoadConversation={handleLoadConversation}
            onDeleteConversation={handleDeleteConversation}
            onConversationsChange={setConversations}
          />
          <Button
            onClick={handleNewConversation}
            variant="outline"
            size="sm"
            className="whitespace-nowrap gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            New Chat
          </Button>
        </div>
      </div>

      {/* Sample Demo Disclosure */}
      {isDemoMode() && (
        <div className="px-4 py-2 border-b border-secondary-200/80 bg-warning-50/70 text-xs text-warning-900 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-warning-600 flex-shrink-0" />
          <span>
            <strong className="font-medium">Sample demo mode:</strong> Answers and document
            citations below are pre-written examples running locally in your browser—no live Bedrock
            model or OpenSearch index is called.
          </span>
        </div>
      )}

      {/* Message Stream */}
      <div className="flex-1 overflow-y-auto bg-white">
        <MessageList
          messages={messages}
          isTyping={isTyping}
          onSuggestionSelect={handleSendMessage}
          className="h-full"
        />
        <div ref={messagesEndRef} />
      </div>

      {/* Composer */}
      <div className="border-t border-secondary-200/80 bg-secondary-50/40 px-4 py-3">
        <MessageInput
          onSendMessage={handleSendMessage}
          disabled={isLoading}
          placeholder={`Ask about ${certificationOptions.find((o) => o.value === selectedCertification)?.label || 'AWS certifications'}...`}
        />
      </div>
    </div>
  )
}
