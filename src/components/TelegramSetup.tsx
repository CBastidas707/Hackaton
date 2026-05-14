import { useState } from 'react'
import { Check, Copy, ExternalLink, Send, Unplug } from 'lucide-react'
import { supabase, supabasePublicKey, supabaseUrl } from '../lib/supabase'

type Props = {
  agentId: string
  initialActive: boolean
  initialUsername: string | null
}

type SetupResult = {
  success: boolean
  active: boolean
  username?: string
  first_name?: string
  error?: string
}

const inputClass =
  'w-full bg-[#070c09] border border-green-900/60 rounded-lg px-4 py-3 text-sm text-green-100 placeholder:text-green-900/60 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-500/20 font-mono'

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }
  return (
    <button
      className="flex items-center gap-1.5 rounded-lg border border-green-900/50 bg-[#070c09] px-3 py-1.5 text-xs text-green-600 transition hover:border-green-700 hover:text-green-400"
      onClick={copy}
      type="button"
    >
      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      {copied ? 'Copiado' : 'Copiar'}
    </button>
  )
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-green-900/50 bg-[#070c09] text-xs font-bold text-green-600">
        {n}
      </div>
      <div className="flex-1 pt-0.5">
        <p className="mb-2 text-sm font-semibold text-green-200/80">{title}</p>
        {children}
      </div>
    </div>
  )
}

export function TelegramSetup({ agentId, initialActive, initialUsername }: Props) {
  const [isActive, setIsActive] = useState(initialActive)
  const [botUsername, setBotUsername] = useState(initialUsername ?? '')
  const [token, setToken] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [linkCopied, setLinkCopied] = useState(false)

  const callSetup = async (body: object): Promise<SetupResult> => {
    const {
      data: { session },
    } = await supabase.auth.getSession()
    if (!session) return { success: false, active: false, error: 'No autenticado' }

    const res = await fetch(`${supabaseUrl}/functions/v1/telegram-setup`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        apikey: supabasePublicKey ?? '',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
    return res.json() as Promise<SetupResult>
  }

  const handleActivate = async () => {
    if (!token.trim()) {
      setError('Pega el token que te dio BotFather.')
      return
    }
    setIsLoading(true)
    setError('')
    const result = await callSetup({ agent_id: agentId, token: token.trim() })
    setIsLoading(false)
    if (result.error) {
      setError(result.error)
      return
    }
    setIsActive(true)
    setBotUsername(result.username ?? '')
    setToken('')
  }

  const handleDisconnect = async () => {
    setIsLoading(true)
    setError('')
    const result = await callSetup({ agent_id: agentId, disconnect: true })
    setIsLoading(false)
    if (result.error) {
      setError(result.error)
      return
    }
    setIsActive(false)
    setBotUsername('')
  }

  const telegramLink = `https://t.me/${botUsername}`

  const copyLink = () => {
    void navigator.clipboard.writeText(telegramLink).then(() => {
      setLinkCopied(true)
      setTimeout(() => setLinkCopied(false), 1500)
    })
  }

  return (
    <section className="rounded-xl border border-green-900/50 bg-[#0d1a10] p-6">
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <Send className="h-4 w-4 text-green-500" strokeWidth={1.5} />
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-600">
          Conectar con Telegram
        </p>
        {isActive && (
          <span className="ml-auto flex items-center gap-1.5 rounded-full border border-green-500/30 bg-green-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-green-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-400" />
            Activo
          </span>
        )}
      </div>

      {/* ── Active state ── */}
      {isActive ? (
        <div className="space-y-5">
          <div className="rounded-lg border border-green-500/20 bg-green-500/5 p-4">
            <p className="text-xs text-green-700">Bot conectado</p>
            <p className="mt-1 text-lg font-bold text-green-300">@{botUsername}</p>
          </div>

          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.15em] text-green-800">
              Link para tus clientes
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 overflow-hidden text-ellipsis rounded-lg border border-green-900/40 bg-[#070c09] px-4 py-2.5 font-mono text-sm text-green-400">
                {telegramLink}
              </code>
              <button
                className="flex items-center gap-1.5 rounded-lg border border-green-900/50 bg-[#070c09] px-3 py-2.5 text-xs text-green-600 transition hover:border-green-700 hover:text-green-400"
                onClick={copyLink}
                type="button"
              >
                {linkCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {linkCopied ? 'Copiado' : 'Copiar'}
              </button>
              <a
                className="flex items-center gap-1.5 rounded-lg border border-green-900/50 bg-[#070c09] px-3 py-2.5 text-xs text-green-600 transition hover:border-green-700 hover:text-green-400"
                href={telegramLink}
                rel="noopener noreferrer"
                target="_blank"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Abrir
              </a>
            </div>
            <p className="mt-2 text-xs text-green-900">
              Comparte este link con tus clientes para que hablen con el agente.
            </p>
          </div>

          {error ? <p className="text-xs text-red-400">{error}</p> : null}

          <button
            className="flex items-center gap-2 rounded-xl border border-red-900/40 bg-red-950/20 px-5 py-2.5 text-sm text-red-400 transition hover:border-red-700/50 hover:bg-red-950/40 disabled:cursor-wait disabled:opacity-50"
            disabled={isLoading}
            onClick={() => void handleDisconnect()}
            type="button"
          >
            <Unplug className="h-3.5 w-3.5" />
            {isLoading ? 'Desconectando...' : 'Desconectar bot'}
          </button>
        </div>
      ) : (
        /* ── Setup steps ── */
        <div className="space-y-6">
          <Step n={1} title="Abre BotFather en Telegram">
            <a
              className="inline-flex items-center gap-2 rounded-lg border border-green-900/50 bg-[#070c09] px-4 py-2 text-sm text-green-400 transition hover:border-green-700 hover:text-green-300"
              href="https://t.me/BotFather"
              rel="noopener noreferrer"
              target="_blank"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Abrir @BotFather
            </a>
          </Step>

          <Step n={2} title='Envía el comando /newbot'>
            <div className="flex items-center gap-2">
              <code className="rounded-lg border border-green-900/40 bg-[#070c09] px-4 py-2 font-mono text-sm text-green-400">
                /newbot
              </code>
              <CopyButton text="/newbot" />
            </div>
          </Step>

          <Step n={3} title="Elige nombre y username">
            <p className="text-sm text-green-200/40">
              BotFather te pedirá dos cosas:
            </p>
            <ul className="mt-2 space-y-1.5 text-sm text-green-200/40">
              <li>
                <span className="text-green-700">Nombre:</span> lo que verán tus clientes. Ej:{' '}
                <span className="font-mono text-green-600">Zedu Education Asistente</span>
              </li>
              <li>
                <span className="text-green-700">Username:</span> debe terminar en{' '}
                <span className="font-mono text-green-600">bot</span>. Ej:{' '}
                <span className="font-mono text-green-600">zedu_education_bot</span>
              </li>
            </ul>
          </Step>

          <Step n={4} title="Pega el token que te dio BotFather">
            <p className="mb-3 text-sm text-green-200/40">
              Después de crear el bot, BotFather te da un token así:
            </p>
            <code className="mb-4 block rounded-lg border border-green-900/30 bg-[#070c09] px-4 py-2.5 font-mono text-xs text-green-800">
              123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ
            </code>
            <input
              className={inputClass}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Pega aquí tu token..."
              value={token}
            />
          </Step>

          {error ? (
            <p className="rounded-lg border border-red-900/40 bg-red-950/20 px-4 py-3 text-sm text-red-400">
              {error}
            </p>
          ) : null}

          <button
            className="inline-flex items-center gap-2 rounded-2xl border border-green-400/50 bg-green-500/15 px-8 py-3.5 text-sm font-bold text-green-200 backdrop-blur-md transition-all hover:border-green-400/80 hover:bg-green-500/28 hover:text-white disabled:cursor-wait disabled:opacity-50"
            disabled={isLoading}
            onClick={() => void handleActivate()}
            type="button"
          >
            {isLoading ? 'Verificando conexión...' : 'Verificar y activar bot →'}
          </button>
        </div>
      )}
    </section>
  )
}
