import { useState } from 'react'
import { Check, Copy, ExternalLink, BookOpen, Unplug } from 'lucide-react'
import { supabase, supabasePublicKey, supabaseUrl } from '../lib/supabase'

type Props = {
  initialConnected: boolean
  initialWorkspace?: string | null
}

type SetupResult = {
  success?: boolean
  connected?: boolean
  workspace?: string
  db_id?: string
  error?: string
}

const inputClass =
  'w-full bg-[#070c09] border border-green-900/60 rounded-lg px-4 py-3 text-sm text-green-100 placeholder:text-green-900/60 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-500/20 font-mono'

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

function CopySnippet({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }
  return (
    <div className="flex items-center gap-2">
      <code className="flex-1 rounded-lg border border-green-900/40 bg-[#070c09] px-4 py-2 font-mono text-sm text-green-400">
        {text}
      </code>
      <button
        className="flex items-center gap-1.5 rounded-lg border border-green-900/50 bg-[#070c09] px-3 py-2 text-xs text-green-600 transition hover:text-green-400"
        onClick={copy}
        type="button"
      >
        {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      </button>
    </div>
  )
}

export function NotionSetup({ initialConnected, initialWorkspace }: Props) {
  const [isConnected, setIsConnected] = useState(initialConnected)
  const [workspace, setWorkspace] = useState(initialWorkspace ?? '')
  const [apiKey, setApiKey] = useState('')
  const [pageId, setPageId] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const callSetup = async (body: object): Promise<SetupResult> => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return { error: 'No autenticado' }

    const res = await fetch(`${supabaseUrl}/functions/v1/notion-setup`, {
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

  const handleConnect = async () => {
    if (!apiKey.trim() || !pageId.trim()) {
      setError('Completa el token y el Page ID.')
      return
    }
    setIsLoading(true)
    setError('')
    const result = await callSetup({ api_key: apiKey.trim(), parent_page_id: pageId.trim() })
    setIsLoading(false)
    if (result.error) { setError(result.error); return }
    setIsConnected(true)
    setWorkspace(result.workspace ?? '')
    setApiKey('')
    setPageId('')
  }

  const handleDisconnect = async () => {
    setIsLoading(true)
    const result = await callSetup({ disconnect: true })
    setIsLoading(false)
    if (result.error) { setError(result.error); return }
    setIsConnected(false)
    setWorkspace('')
  }

  return (
    <section className="rounded-xl border border-green-900/50 bg-[#0d1a10] p-6">
      <div className="mb-6 flex items-center gap-3">
        <BookOpen className="h-4 w-4 text-green-500" strokeWidth={1.5} />
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-600">
          Conectar con Notion
        </p>
        {isConnected && (
          <span className="ml-auto flex items-center gap-1.5 rounded-full border border-green-500/30 bg-green-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-green-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-400" />
            Conectado
          </span>
        )}
      </div>

      {isConnected ? (
        <div className="space-y-5">
          <div className="rounded-lg border border-green-500/20 bg-green-500/5 p-4">
            <p className="text-xs text-green-700">Workspace conectado</p>
            <p className="mt-1 text-lg font-bold text-green-300">{workspace || 'Notion'}</p>
            <p className="mt-1.5 text-xs text-green-700">
              Las citas que confirmen tus agentes se guardarán automáticamente en la base de datos{' '}
              <span className="font-semibold text-green-600">Agent Desk - Citas</span>.
            </p>
          </div>
          {error ? <p className="text-xs text-red-400">{error}</p> : null}
          <button
            className="flex items-center gap-2 rounded-xl border border-red-900/40 bg-red-950/20 px-5 py-2.5 text-sm text-red-400 transition hover:border-red-700/50 hover:bg-red-950/40 disabled:opacity-50"
            disabled={isLoading}
            onClick={() => void handleDisconnect()}
            type="button"
          >
            <Unplug className="h-3.5 w-3.5" />
            {isLoading ? 'Desconectando...' : 'Desconectar Notion'}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <p className="text-sm leading-relaxed text-green-200/40">
            Cuando un agente confirme una cita, se creará automáticamente una fila en una base de
            datos de Notion con los detalles del cliente.
          </p>

          <Step n={1} title="Crea una integración en Notion">
            <a
              className="inline-flex items-center gap-2 rounded-lg border border-green-900/50 bg-[#070c09] px-4 py-2 text-sm text-green-400 transition hover:text-green-300"
              href="https://www.notion.so/profile/integrations"
              rel="noopener noreferrer"
              target="_blank"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Abrir Notion Integrations
            </a>
            <p className="mt-2 text-xs text-green-200/40">
              Clic en <span className="text-green-600">+ New integration</span> → ponle un nombre → copia el{' '}
              <span className="text-green-600">Internal Integration Token</span> (empieza con{' '}
              <code className="text-green-500">ntn_</code> o <code className="text-green-500">secret_</code>)
            </p>
          </Step>

          <Step n={2} title="Crea una página en Notion y dale acceso a la integración">
            <p className="text-sm text-green-200/40">
              En tu workspace de Notion, crea una página nueva (ej: "Agent Desk"). Luego:
            </p>
            <ul className="mt-2 space-y-1 text-xs text-green-200/40">
              <li>Clic en <span className="text-green-600">···</span> (tres puntos) → <span className="text-green-600">Connections</span></li>
              <li>Busca y agrega tu integración</li>
            </ul>
          </Step>

          <Step n={3} title="Copia el ID de esa página">
            <p className="text-sm text-green-200/40">
              En la URL de la página verás algo así:
            </p>
            <CopySnippet text="notion.so/Mi-Pagina-550e8400e29b41d4a716446655440000" />
            <p className="mt-2 text-xs text-green-200/40">
              Los últimos 32 caracteres son el ID. Puedes pegar la URL completa abajo.
            </p>
          </Step>

          <Step n={4} title="Pega el token y el ID aquí">
            <div className="space-y-3">
              <input
                className={inputClass}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="ntn_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                value={apiKey}
              />
              <input
                className={inputClass}
                onChange={(e) => setPageId(e.target.value)}
                placeholder="URL o ID de la página (32 caracteres)"
                value={pageId}
              />
            </div>
          </Step>

          {error ? (
            <p className="rounded-lg border border-red-900/40 bg-red-950/20 px-4 py-3 text-sm text-red-400">
              {error}
            </p>
          ) : null}

          <button
            className="inline-flex items-center gap-2 rounded-2xl border border-green-400/50 bg-green-500/15 px-8 py-3.5 text-sm font-bold text-green-200 backdrop-blur-md transition-all hover:border-green-400/80 hover:bg-green-500/28 hover:text-white disabled:opacity-50"
            disabled={isLoading}
            onClick={() => void handleConnect()}
            type="button"
          >
            {isLoading ? 'Conectando...' : 'Conectar y crear base de datos →'}
          </button>
        </div>
      )}
    </section>
  )
}
