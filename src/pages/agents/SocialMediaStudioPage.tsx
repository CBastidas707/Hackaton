import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Copy, Check, RefreshCw, Sparkles, ImageIcon } from 'lucide-react'
import { useAuth } from '../../context/auth'
import { supabase } from '../../lib/supabase'
import { generatePost } from '../../lib/generatePost'
import type { GeneratePostResult } from '../../lib/generatePost'
import type { Agent } from '../../types/agent'

type Platform = {
  id: string
  label: string
  emoji: string
  color: string
}

const platforms: Platform[] = [
  { id: 'Instagram', label: 'Instagram', emoji: '📸', color: 'from-pink-600/20 to-orange-500/20' },
  { id: 'X', label: 'X / Twitter', emoji: '✦', color: 'from-slate-600/20 to-slate-500/20' },
  { id: 'LinkedIn', label: 'LinkedIn', emoji: '💼', color: 'from-blue-700/20 to-blue-500/20' },
  { id: 'TikTok', label: 'TikTok', emoji: '🎵', color: 'from-pink-700/20 to-cyan-600/20' },
  { id: 'Facebook', label: 'Facebook', emoji: '👥', color: 'from-blue-800/20 to-blue-600/20' },
]

function CopyButton({ text, label = 'Copiar' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    })
  }
  return (
    <button
      className="flex items-center gap-1.5 rounded-lg border border-green-900/50 bg-[#070c09] px-3 py-1.5 text-xs text-green-600 transition hover:border-green-700/50 hover:text-green-400"
      onClick={copy}
      type="button"
    >
      {copied ? <Check className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
      {copied ? 'Copiado' : label}
    </button>
  )
}

export function SocialMediaStudioPage() {
  const { id } = useParams()
  const { user } = useAuth()

  const [agent, setAgent] = useState<Agent | null>(null)
  const [platform, setPlatform] = useState('Instagram')
  const [topic, setTopic] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<GeneratePostResult | null>(null)
  const imgRef = useRef<HTMLImageElement>(null)

  useEffect(() => {
    if (!id || !user) return
    void supabase
      .from('agents')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()
      .then(({ data }) => { if (data) setAgent(data) })
  }, [id, user])

  const handleGenerate = async () => {
    if (!topic.trim()) { setError('Escribe el tema del post.'); return }
    if (!id) return
    setIsGenerating(true)
    setError('')
    setResult(null)
    try {
      const data = await generatePost({ agent_id: id, topic, platform })
      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error generando el post')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleRegenerate = () => {
    void handleGenerate()
  }

  const selectedPlatform = platforms.find((p) => p.id === platform) ?? platforms[0]

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-green-900/50 bg-[#0a1208] text-green-700 transition hover:border-green-700/50 hover:text-green-400"
          to={`/agents/${id}/config`}
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-600">Studio</p>
          <h1 className="text-xl font-bold text-white">{agent?.name ?? 'Agente'}</h1>
        </div>
      </div>

      {/* Platform selector */}
      <div className="flex flex-wrap gap-2">
        {platforms.map((p) => (
          <button
            className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-all ${
              platform === p.id
                ? 'border-green-500/40 bg-green-500/12 text-green-200'
                : 'border-green-900/40 bg-[#0a1208] text-green-700 hover:border-green-700/40 hover:text-green-500'
            }`}
            key={p.id}
            onClick={() => setPlatform(p.id)}
            type="button"
          >
            <span>{p.emoji}</span>
            {p.label}
          </button>
        ))}
      </div>

      {/* Main grid */}
      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        {/* Left: input */}
        <div className="flex flex-col gap-5 rounded-xl border border-green-900/50 bg-[#0a1208] p-6">
          <div>
            <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.15em] text-green-600">
              Tema del post
            </p>
            <textarea
              className="w-full resize-none rounded-lg border border-green-900/60 bg-[#070c09] px-4 py-3 text-green-100 placeholder:text-green-900/60 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-500/20"
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void handleGenerate() }}
              placeholder={`Ej. Lanzamiento de nuestra nueva colección de verano para ${selectedPlatform.label}`}
              rows={4}
              value={topic}
            />
            <p className="mt-1.5 text-xs text-green-900/60">⌘ + Enter para generar</p>
          </div>

          {agent && (
            <div className="rounded-lg border border-green-900/30 bg-[#070c09] p-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.15em] text-green-800">
                Contexto de marca
              </p>
              <p className="text-xs leading-relaxed text-green-700">
                <span className="text-green-600">Tono:</span> {agent.tone || '—'}
              </p>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-green-700">
                <span className="text-green-600">Marca:</span> {agent.company_description || '—'}
              </p>
            </div>
          )}

          {error ? (
            <p className="rounded-lg border border-red-900/40 bg-red-950/20 px-4 py-3 text-sm text-red-400">
              {error}
            </p>
          ) : null}

          <button
            className="inline-flex items-center justify-center gap-2.5 rounded-2xl border border-green-400/50 bg-green-500/15 px-8 py-4 font-bold text-green-200 backdrop-blur-md transition-all hover:border-green-400/80 hover:bg-green-500/28 hover:text-white disabled:cursor-wait disabled:opacity-50"
            disabled={isGenerating}
            onClick={() => void handleGenerate()}
            type="button"
          >
            <Sparkles className="h-4 w-4" strokeWidth={1.5} />
            {isGenerating ? 'Generando post...' : `Generar post para ${selectedPlatform.label} →`}
          </button>
        </div>

        {/* Right: preview */}
        <div className="flex flex-col gap-4">
          {!result && !isGenerating ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-green-900/40 bg-[#0a1208] p-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-green-900/50 bg-[#070c09]">
                <ImageIcon className="h-5 w-5 text-green-800" strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-sm font-semibold text-green-700">Tu post aparecerá aquí</p>
                <p className="mt-1 text-xs text-green-900">Escribe un tema y genera tu primer post</p>
              </div>
            </div>
          ) : isGenerating ? (
            <div className="flex flex-col gap-4 rounded-xl border border-green-900/50 bg-[#0a1208] p-4">
              <div className="aspect-square w-full animate-pulse rounded-lg bg-green-950/50" />
              <div className="space-y-2 px-1">
                <div className="h-3 animate-pulse rounded bg-green-950/50" />
                <div className="h-3 w-4/5 animate-pulse rounded bg-green-950/50" />
                <div className="h-3 w-3/5 animate-pulse rounded bg-green-950/50" />
              </div>
            </div>
          ) : result ? (
            <div className="rounded-xl border border-green-900/50 bg-[#0a1208] overflow-hidden">
              {/* Platform header mockup */}
              <div className={`flex items-center gap-3 bg-gradient-to-r ${selectedPlatform.color} border-b border-green-900/30 px-4 py-3`}>
                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-green-700/30 bg-green-900/30 text-sm">
                  {selectedPlatform.emoji}
                </div>
                <div>
                  <p className="text-xs font-bold text-green-200">{agent?.name ?? 'Tu marca'}</p>
                  <p className="text-[10px] text-green-600">{selectedPlatform.label}</p>
                </div>
                <span className="ml-auto rounded-full border border-green-500/30 bg-green-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-green-400">
                  Generado
                </span>
              </div>

              {/* Image */}
              <div className="relative aspect-square w-full bg-[#070c09]">
                {result.image_url ? (
                  <img
                    alt="Post generado"
                    className="h-full w-full object-cover"
                    ref={imgRef}
                    src={result.image_url}
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                    <ImageIcon className="h-8 w-8 text-green-900" strokeWidth={1} />
                    <p className="text-xs text-green-800">Imagen no disponible</p>
                  </div>
                )}
              </div>

              {/* Caption */}
              <div className="border-t border-green-900/30 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-[0.15em] text-green-600">Caption</p>
                  <CopyButton text={result.caption} />
                </div>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-green-100">
                  {result.caption}
                </p>
              </div>

              {/* Hashtags */}
              {result.hashtags.length > 0 && (
                <div className="border-t border-green-900/30 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-[0.15em] text-green-600">Hashtags</p>
                    <CopyButton
                      label="Copiar todos"
                      text={result.hashtags.map((h) => `#${h}`).join(' ')}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.hashtags.map((tag) => (
                      <span
                        className="rounded-full border border-green-900/40 bg-green-950/30 px-2.5 py-1 text-xs text-green-500"
                        key={tag}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Regenerate */}
              <div className="border-t border-green-900/30 p-4">
                <button
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-green-900/50 bg-[#070c09] py-2.5 text-sm text-green-600 transition hover:border-green-700/50 hover:text-green-400 disabled:opacity-50"
                  disabled={isGenerating}
                  onClick={handleRegenerate}
                  type="button"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Regenerar post
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
