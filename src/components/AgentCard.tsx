import { Link } from 'react-router-dom'
import { Trash2, MessageSquare, Image } from 'lucide-react'
import type { Agent } from '../types/agent'
import BorderGlow from './BorderGlow'

type AgentCardProps = {
  agent: Agent
  isDeleting?: boolean
  onDelete?: (agent: Agent) => void
}

const typeConfig = {
  social_media: {
    label: 'Generación de contenido',
    Icon: Image,
    classes: 'border-purple-700/40 bg-purple-900/20 text-purple-400',
  },
  conversational: {
    label: 'Conversacional',
    Icon: MessageSquare,
    classes: 'border-green-700/40 bg-green-900/30 text-green-400',
  },
}

export function AgentCard({ agent, isDeleting = false, onDelete }: AgentCardProps) {
  const lastExecution = agent.last_execution_at
    ? new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(agent.last_execution_at),
      )
    : 'Sin ejecuciones'

  const type = typeConfig[agent.agent_type ?? 'conversational'] ?? typeConfig.conversational
  const subtitle = agent.role || agent.company_description || ''

  return (
    <BorderGlow
      backgroundColor="#0d1a10"
      glowColor="142 69 45"
      colors={['#22c55e', '#4ade80', '#15803d']}
      borderRadius={12}
      glowRadius={28}
      glowIntensity={1.2}
      edgeSensitivity={20}
      coneSpread={22}
      fillOpacity={0.25}
    >
      <article className="p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <Link className="min-w-0" to={`/agents/${agent.id}`}>
            <h2 className="text-lg font-bold text-white">{agent.name}</h2>
            <p className="mt-1 line-clamp-2 text-sm text-green-200/50">{subtitle}</p>
          </Link>
          <span className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase ${type.classes}`}>
            <type.Icon className="h-3 w-3" strokeWidth={2} />
            {type.label}
          </span>
        </div>

        <div className="grid gap-3 border-t border-green-900/40 pt-4 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-green-200/40">Ultima ejecucion</span>
            <span className="text-right font-semibold text-green-200/70">{lastExecution}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-green-200/40">Requests</span>
            <span className="font-semibold text-green-200/70">{agent.request_count}</span>
          </div>
        </div>

        <div className="mt-5 flex justify-end border-t border-green-900/40 pt-4">
          {onDelete ? (
            <button
              aria-label={`Eliminar ${agent.name}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-green-800 transition-colors hover:border-red-500/20 hover:bg-red-500/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isDeleting}
              onClick={() => onDelete(agent)}
              title={isDeleting ? 'Eliminando...' : 'Eliminar agente'}
              type="button"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.7} />
            </button>
          ) : null}
        </div>
      </article>
    </BorderGlow>
  )
}
