import { useState, useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Send, Bot, User, TrendingUp } from 'lucide-react'
import { PageHeader } from '../../components/PageHeader'
import { supabase, supabasePublicKey, supabaseUrl } from '../../lib/supabase'
import type { RunAgentResponse } from '../../types/agent'

type ChatMessage = {
  id: string
  userText: string
  response: RunAgentResponse
  timestamp: Date
}

const ctxInputClass =
  'bg-[#070c09] border border-green-900/60 rounded-lg px-3 py-2 text-sm text-green-100 placeholder:text-green-900/60 outline-none transition focus:border-green-600 focus:ring-1 focus:ring-green-500/20'

function scoreColor(s: number) {
  return s >= 61 ? 'text-green-400' : s >= 31 ? 'text-amber-400' : 'text-red-400'
}

function barColor(s: number) {
  return s >= 61 ? 'bg-green-500' : s >= 31 ? 'bg-amber-500' : 'bg-red-500'
}

export function AgentPlaygroundPage() {
  const { id } = useParams()

  const [message, setMessage] = useState('')
  const [leadName, setLeadName] = useState('')
  const [leadCompany, setLeadCompany] = useState('')
  const [channel, setChannel] = useState('web')
  const [conversationId, setConversationId] = useState<string | null>(null)

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [isRunning, setIsRunning] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Last message = default when nothing explicitly selected
  const lastMessage = messages[messages.length - 1] ?? null
  const selectedMessage = selectedId ? (messages.find((m) => m.id === selectedId) ?? lastMessage) : lastMessage

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isRunning])

  const handleSend = async () => {
    if (!id || !message.trim() || isRunning) return

    setIsRunning(true)
    setErrorMessage('')

    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      setIsRunning(false)
      setErrorMessage('No hay sesion activa. Vuelve a iniciar sesion.')
      return
    }

    const response = await fetch(`${supabaseUrl}/functions/v1/run-agent`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        apikey: supabasePublicKey ?? '',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        agent_id: id,
        message,
        lead_name: leadName,
        lead_company: leadCompany,
        channel,
        conversation_id: conversationId,
        external_user_id: leadName || undefined,
      }),
    })

    const data = (await response.json()) as RunAgentResponse | { error?: string }
    setIsRunning(false)

    if (!response.ok) {
      setErrorMessage('error' in data && data.error ? data.error : 'La Edge Function fallo.')
      return
    }

    const resultData = data as RunAgentResponse
    const newMsg: ChatMessage = {
      id: crypto.randomUUID(),
      userText: message,
      response: resultData,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, newMsg])
    setConversationId(resultData.conversation_id ?? conversationId)
    setMessage('')
    setSelectedId(null) // defaults to new last message
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void handleSend()
    }
  }

  const toggleSelect = (msgId: string) => {
    setSelectedId((prev) => (prev === msgId ? null : msgId))
  }

  return (
    <>
      <PageHeader
        action={
          <Link
            className="inline-flex items-center rounded-2xl border border-white/12 bg-white/5 px-6 py-3 font-semibold text-green-300/70 backdrop-blur-md transition-all hover:border-white/20 hover:bg-white/10 hover:text-green-200"
            to={`/agents/${id}/config`}
          >
            Configuración
          </Link>
        }
        description="Chatea con tu agente y revisa el análisis de cada respuesta en el panel derecho."
        eyebrow="Playground"
        title="Prueba tu agente"
      />

      {/* Context bar */}
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-green-900/30 bg-[#0a1208]/60 px-5 py-3.5">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-green-800">Contexto</span>
        <input
          className={`${ctxInputClass} w-44`}
          onChange={(e) => setLeadName(e.target.value)}
          placeholder="Nombre del lead"
          value={leadName}
        />
        <input
          className={`${ctxInputClass} w-44`}
          onChange={(e) => setLeadCompany(e.target.value)}
          placeholder="Empresa"
          value={leadCompany}
        />
        <select
          className={`${ctxInputClass} w-36`}
          onChange={(e) => setChannel(e.target.value)}
          value={channel}
        >
          <option value="web">Web</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="instagram">Instagram</option>
          <option value="email">Email</option>
        </select>
        {conversationId ? (
          <span className="ml-auto font-mono text-[10px] text-green-900">
            {conversationId.slice(0, 12)}…
          </span>
        ) : null}
      </div>

      {/* Main layout */}
      <div className="flex h-[calc(100vh-320px)] min-h-[500px] gap-5">

        {/* ── Chat column ── */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-green-900/50 bg-[#0a1208]">

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6">
            {messages.length === 0 && !isRunning ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <Bot className="h-10 w-10 text-green-900/60" strokeWidth={1} />
                <p className="text-sm text-green-800">Escribe el primer mensaje para empezar.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {messages.map((msg) => {
                  const isSelected = selectedId ? msg.id === selectedId : msg.id === lastMessage?.id
                  return (
                    <div key={msg.id} className="space-y-3">

                      {/* User bubble */}
                      <div className="flex items-start justify-end gap-3">
                        <div className="max-w-[72%] rounded-2xl rounded-tr-sm border border-green-900/40 bg-green-900/25 px-4 py-3">
                          <p className="text-sm leading-relaxed text-green-100">{msg.userText}</p>
                          <p className="mt-1.5 text-right text-[10px] text-green-700">
                            {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-900/40">
                          <User className="h-3.5 w-3.5 text-green-600" strokeWidth={1.5} />
                        </div>
                      </div>

                      {/* Agent bubble — clickable, shows selection state */}
                      <div className="flex items-start gap-3">
                        <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-500/10">
                          <Bot className="h-3.5 w-3.5 text-green-400" strokeWidth={1.5} />
                        </div>
                        <button
                          className={`group max-w-[72%] rounded-2xl rounded-tl-sm border px-4 py-3 text-left transition-all ${
                            isSelected
                              ? 'border-green-500/40 bg-green-900/20 ring-1 ring-green-500/20'
                              : 'border-green-900/40 bg-[#0d1a10] hover:border-green-900/70'
                          }`}
                          onClick={() => toggleSelect(msg.id)}
                          title="Click para ver detalles"
                          type="button"
                        >
                          <p className="text-sm leading-relaxed text-green-200/90">{msg.response.reply}</p>
                          <div className="mt-2 flex items-center gap-3">
                            <span className={`text-[10px] font-bold ${scoreColor(msg.response.lead_score)}`}>
                              Score {msg.response.lead_score}
                            </span>
                            <span className="text-[10px] text-green-800">
                              {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {isSelected && (
                              <span className="ml-auto text-[10px] text-green-600">
                                detalles →
                              </span>
                            )}
                          </div>
                        </button>
                      </div>

                    </div>
                  )
                })}

                {/* Typing indicator */}
                {isRunning ? (
                  <div className="flex items-start gap-3">
                    <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-500/10">
                      <Bot className="h-3.5 w-3.5 text-green-400" strokeWidth={1.5} />
                    </div>
                    <div className="rounded-2xl rounded-tl-sm border border-green-900/40 bg-[#0d1a10] px-4 py-4">
                      <div className="flex items-center gap-1">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-green-600 [animation-delay:0ms]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-green-600 [animation-delay:150ms]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-green-600 [animation-delay:300ms]" />
                      </div>
                    </div>
                  </div>
                ) : null}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Error banner */}
          {errorMessage ? (
            <div className="border-t border-red-900/30 bg-red-950/20 px-5 py-3">
              <p className="text-xs text-red-400">{errorMessage}</p>
            </div>
          ) : null}

          {/* Input bar */}
          <div className="border-t border-green-900/40 p-4">
            <div className="flex gap-3">
              <textarea
                className="flex-1 resize-none rounded-xl border border-green-900/60 bg-[#070c09] px-4 py-3 text-sm text-green-100 placeholder:text-green-900/60 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-500/20"
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Escribe un mensaje... (Enter para enviar, Shift+Enter para nueva línea)"
                rows={2}
                value={message}
              />
              <button
                className="flex items-center justify-center rounded-xl border border-green-400/50 bg-green-500/15 px-4 text-green-200 backdrop-blur-md transition-all hover:border-green-400/80 hover:bg-green-500/28 hover:text-white disabled:cursor-wait disabled:opacity-40"
                disabled={isRunning || !message.trim()}
                onClick={() => void handleSend()}
                type="button"
              >
                <Send className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          </div>
        </div>

        {/* ── Details panel ── */}
        <div className="w-72 flex-none overflow-y-auto rounded-xl border border-green-900/50 bg-[#0d1a10] xl:w-80">
          {selectedMessage ? (
            <div className="p-6">
              <p className="mb-5 text-[10px] font-bold uppercase tracking-[0.25em] text-green-700">
                Análisis
              </p>

              {/* Lead score */}
              <div className="mb-6">
                <div className="mb-2 flex items-end justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-green-800">
                    Lead score
                  </span>
                  <span className={`text-2xl font-black leading-none ${scoreColor(selectedMessage.response.lead_score)}`}>
                    {selectedMessage.response.lead_score}
                    <span className="ml-0.5 text-xs font-normal text-green-800">/100</span>
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-green-900/30">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${barColor(selectedMessage.response.lead_score)}`}
                    style={{ width: `${selectedMessage.response.lead_score}%` }}
                  />
                </div>
              </div>

              <div className="grid gap-5">
                <DetailItem label="Intent" value={selectedMessage.response.intent} />
                <DetailItem label="Next step" value={selectedMessage.response.next_step} />
                <DetailItem label="Acción recomendada" value={selectedMessage.response.recommended_action} />
                <div className="border-t border-green-900/30 pt-5">
                  <DetailItem label="Respuesta completa" value={selectedMessage.response.reply} />
                </div>
                {conversationId ? (
                  <DetailItem label="Conversation ID" value={conversationId} mono />
                ) : null}
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
              <TrendingUp className="h-8 w-8 text-green-900/60" strokeWidth={1} />
              <p className="text-sm text-green-800">
                Envía un mensaje para ver el análisis aquí.
              </p>
            </div>
          )}
        </div>

      </div>
    </>
  )
}

function DetailItem({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-green-800">{label}</p>
      <p className={`text-sm leading-relaxed text-green-200/75 ${mono ? 'break-all font-mono text-xs' : ''}`}>
        {value}
      </p>
    </div>
  )
}
