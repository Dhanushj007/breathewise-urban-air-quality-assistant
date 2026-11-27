import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Bot, CheckCircle2, LoaderCircle, Sparkles, UserRound } from 'lucide-react'
import type { AirQuality, AssistantProvider, ChatMessage, Preferences } from '../types'
import { api } from '../services/api'

interface AssistantChatMessage extends ChatMessage {
  id: number
  provider?: AssistantProvider
  configured?: boolean
}

const providerLabels: Record<AssistantProvider, string> = {
  gemini: 'Gemini',
  development_mock: 'Development mock',
  unavailable: 'No AI response generated',
}

function formatProviderMeta(provider: AssistantProvider, configured?: boolean): string {
  return `${providerLabels[provider]}${configured === false ? ' · Setup needed' : ''}`
}

const starters = [
  'Is it okay to exercise outside?',
  'How can I improve my indoor air?',
  'What is a cleaner way to commute?',
]

export function AssistantPanel({
  air,
  city,
  preferences,
  initialPrompt = '',
  onInitialPromptConsumed,
}: {
  air: AirQuality | null
  city: string
  preferences: Preferences
  initialPrompt?: string
  onInitialPromptConsumed: () => void
}) {
  const [messages, setMessages] = useState<AssistantChatMessage[]>([])
  const [text, setText] = useState(initialPrompt)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const nextMessageId = useRef(0)

  useEffect(() => {
    if (!initialPrompt) return
    inputRef.current?.focus()
    onInitialPromptConsumed()
  }, [initialPrompt, onInitialPromptConsumed])

  async function sendMessage(content = text) {
    const message = content.trim()
    if (!message || loading) return
    const prior = messages
    const userMessageId = (nextMessageId.current += 1)
    setMessages([...prior, { id: userMessageId, role: 'user', content: message }])
    setText('')
    setError('')
    setLoading(true)
    try {
      const result = await api.assistant({
        message,
        city: air?.city ?? city,
        lifestyle: preferences.lifestyle,
        schedule: preferences.schedule,
        current_aqi: air?.aqi ?? null,
        category: air?.category ?? 'Unavailable',
        pollutants: air?.pollutants ?? null,
        history: prior
          .slice(-8)
          .map(({ role, content: previous }) => ({ role, content: previous })),
      })
      const replyMessageId = (nextMessageId.current += 1)
      setMessages((current) => [
        ...current,
        {
          id: replyMessageId,
          role: 'assistant',
          content: result.reply,
          provider: result.provider,
          configured: result.configured,
        },
      ])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The assistant could not respond.')
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  return (
    <section className="assistant-page">
      <div className="assistant-context-strip">
        <div className="assistant-glow">
          <Sparkles size={18} />
        </div>
        <div>
          <strong>Answers grounded in your local air</strong>
          <span>
            {air
              ? `${air.city} · ${air.category} · AQI ${air.aqi ?? 'unavailable'}`
              : `No live estimate loaded for ${city} yet`}
          </span>
        </div>
        <span className="context-live">
          <span className="live-pip" /> CONTEXT {air ? 'ON' : 'LIMITED'}
        </span>
      </div>
      <div className="chat-layout panel">
        <div className="chat-header">
          <div className="chat-avatar" aria-hidden="true">
            <Bot size={21} />
          </div>
          <div>
            <h2>BreatheWise assistant</h2>
            <p>Air quality, routines &amp; cleaner choices</p>
          </div>
          <span
            className="privacy-pill"
            title="No account or conversation history is stored by BreatheWise"
          >
            <CheckCircle2 size={14} aria-hidden="true" /> No account
          </span>
        </div>
        <div
          className="chat-transcript"
          role="log"
          aria-live="polite"
          aria-relevant="additions text"
          aria-label="Conversation"
        >
          <div className="chat-date">TODAY</div>
          <div className="chat-message assistant-message">
            <div className="message-avatar">
              <Sparkles size={15} />
            </div>
            <div className="message-content">
              <p>
                Hi there. I can help you make sense of local air quality, plan a lower-emission day,
                or find practical ways to improve the air at home.
              </p>
              <span className="message-meta">BreatheWise · Air quality guide</span>
            </div>
          </div>
          {messages.map((message) => (
            <div
              className={`chat-message ${message.role === 'user' ? 'user-message' : 'assistant-message'}`}
              key={message.id}
            >
              <div className="message-avatar">
                {message.role === 'user' ? <UserRound size={15} /> : <Sparkles size={15} />}
              </div>
              <div className="message-content">
                <p>{message.content}</p>
                {message.provider && (
                  <span className="message-meta">
                    {formatProviderMeta(message.provider, message.configured)}
                  </span>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="chat-message assistant-message">
              <div className="message-avatar" aria-hidden="true">
                <Sparkles size={15} />
              </div>
              <div className="typing-indicator" role="status">
                <LoaderCircle className="spin" size={16} aria-hidden="true" /> Preparing a
                thoughtful answer…
              </div>
            </div>
          )}
          {error && (
            <div role="alert" className="inline-error">
              {error}
            </div>
          )}
        </div>
        {messages.length === 0 && (
          <div className="suggestion-prompts" role="group" aria-label="Suggested questions">
            <span>TRY ASKING</span>
            {starters.map((starter) => (
              <button key={starter} type="button" onClick={() => void sendMessage(starter)}>
                {starter}
                <ArrowUp size={13} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
        <form
          className="chat-composer"
          onSubmit={(event) => {
            event.preventDefault()
            void sendMessage()
          }}
        >
          <label className="sr-only" htmlFor="assistant-input">
            Ask an air quality question
          </label>
          <p id="assistant-input-help" className="sr-only">
            Press Enter to send. Press Shift and Enter for a new line. Maximum 2,000 characters.
          </p>
          <textarea
            ref={inputRef}
            id="assistant-input"
            aria-describedby="assistant-input-help"
            rows={2}
            maxLength={2000}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Ask about today's air, your routine, or your home…"
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                void sendMessage()
              }
            }}
          />
          <div className="composer-bottom">
            <span>General guidance only · Not medical advice</span>
            <button type="submit" disabled={!text.trim() || loading} aria-label="Send message">
              <ArrowUp size={18} />
            </button>
          </div>
        </form>
      </div>
      <p className="assistant-disclaimer">
        AI answers can be incomplete. Follow local air quality alerts and ask a health professional
        about personal medical concerns.
      </p>
    </section>
  )
}
