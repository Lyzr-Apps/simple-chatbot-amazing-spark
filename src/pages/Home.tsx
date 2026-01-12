import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { RefreshCw, Send, Loader2 } from 'lucide-react'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'

// Agent ID from test results
const AGENT_ID = "6964c06cee6d749fb303ae7d"

// TypeScript interfaces based on actual test response
interface ChatMessage {
  id: string
  role: 'user' | 'bot'
  content: string
  suggestions?: string[]
  timestamp: Date
}

interface ChatResult {
  message: string
  suggestions?: string[]
  context_retained?: boolean
}

// Message bubble component - defined outside to prevent re-creation
function MessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end mb-4">
        <div className="max-w-[70%] bg-[#4A90E2] text-white rounded-2xl px-4 py-3">
          <p className="text-base leading-relaxed whitespace-pre-wrap">{message.content}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex justify-start mb-4">
      <div className="max-w-[70%]">
        <Card className="bg-white border border-gray-200 rounded-2xl px-4 py-3 shadow-sm">
          <p className="text-base text-gray-800 leading-relaxed whitespace-pre-wrap">{message.content}</p>
        </Card>
        {message.suggestions && message.suggestions.length > 0 && (
          <div className="mt-2 space-y-1">
            {message.suggestions.map((suggestion, idx) => (
              <div
                key={idx}
                className="text-sm text-gray-500 italic pl-2 border-l-2 border-gray-300"
              >
                {suggestion}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// Typing indicator component
function TypingIndicator() {
  return (
    <div className="flex justify-start mb-4">
      <Card className="bg-white border border-gray-200 rounded-2xl px-4 py-3 shadow-sm">
        <div className="flex items-center space-x-2">
          <div className="flex space-x-1">
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
          </div>
        </div>
      </Card>
    </div>
  )
}

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleSendMessage = async () => {
    if (!inputValue.trim() || loading) return

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: inputValue.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    const currentInput = inputValue.trim()
    setInputValue('')
    setLoading(true)

    try {
      const result = await callAIAgent(currentInput, AGENT_ID)

      if (result.success && result.response) {
        const response = result.response as NormalizedAgentResponse

        if (response.status === 'success' && response.result) {
          const chatResult = response.result as ChatResult

          const botMessage: ChatMessage = {
            id: `bot-${Date.now()}`,
            role: 'bot',
            content: chatResult.message || 'I received your message but could not generate a response.',
            suggestions: chatResult.suggestions,
            timestamp: new Date()
          }

          setMessages(prev => [...prev, botMessage])
        } else {
          // Error response from agent
          const errorMessage: ChatMessage = {
            id: `bot-${Date.now()}`,
            role: 'bot',
            content: response.message || 'Sorry, I encountered an error processing your request.',
            timestamp: new Date()
          }
          setMessages(prev => [...prev, errorMessage])
        }
      } else {
        // API call failed
        const errorMessage: ChatMessage = {
          id: `bot-${Date.now()}`,
          role: 'bot',
          content: result.error || 'Sorry, I could not connect to the chat service. Please try again.',
          timestamp: new Date()
        }
        setMessages(prev => [...prev, errorMessage])
      }
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'bot',
        content: 'An unexpected error occurred. Please try again.',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleNewChat = () => {
    setMessages([])
    setInputValue('')
    inputRef.current?.focus()
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex flex-col">
      {/* Header Bar */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shadow-sm">
        <h1 className="text-xl font-semibold text-gray-800">Chat Assistant</h1>
        <Button
          variant="outline"
          size="sm"
          onClick={handleNewChat}
          className="flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          New Chat
        </Button>
      </header>

      {/* Chat Container */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-4xl mx-auto">
          {messages.length === 0 && !loading && (
            <div className="flex items-center justify-center h-full min-h-[400px]">
              <div className="text-center">
                <p className="text-2xl text-gray-400 font-light">
                  Hi! How can I help you today?
                </p>
              </div>
            </div>
          )}

          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}

          {loading && <TypingIndicator />}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Bar - Fixed Bottom */}
      <div className="bg-white border-t border-gray-200 px-6 py-4 shadow-lg">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <Input
            ref={inputRef}
            type="text"
            placeholder="Type your message..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={loading}
            className="flex-1 text-base px-4 py-3 rounded-full border-gray-300 focus:border-[#4A90E2] focus:ring-[#4A90E2]"
          />
          <Button
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || loading}
            className="w-11 h-11 rounded-full bg-[#4A90E2] hover:bg-[#3a7bc8] disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center p-0"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 text-white animate-spin" />
            ) : (
              <Send className="w-5 h-5 text-white" />
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
