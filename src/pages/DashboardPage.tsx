import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageSquare, CalendarCheck, HelpCircle, UserCheck } from 'lucide-react'
import { AgentCard } from '../components/AgentCard'
import { PageHeader } from '../components/PageHeader'
import DotGrid from '../components/DotGrid'
import { useAuth } from '../context/auth'
import { deleteAgent } from '../lib/deleteAgent'
import { supabase } from '../lib/supabase'
import type { Agent } from '../types/agent'

export function DashboardPage() {
  const { user } = useAuth()
  const [agents, setAgents] = useState<Agent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [deletingAgentId, setDeletingAgentId] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!user) {
      return
    }

    const loadAgents = async () => {
      setIsLoading(true)
      const { data, error } = await supabase
        .from('agents')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) {
        setMessage(error.message)
      } else {
        setAgents(data ?? [])
      }

      setIsLoading(false)
    }

    void loadAgents()
  }, [user])

  const handleDeleteAgent = async (agent: Agent) => {
    if (!user) {
      return
    }

    const confirmed = window.confirm(
      `Eliminar "${agent.name}"? Esta accion tambien borrara sus logs y conversaciones.`,
    )

    if (!confirmed) {
      return
    }

    setMessage('')
    setDeletingAgentId(agent.id)
    const { error } = await deleteAgent(agent.id, user.id)
    setDeletingAgentId(null)

    if (error) {
      setMessage(error.message)
      return
    }

    setAgents((current) => current.filter((item) => item.id !== agent.id))
    setMessage('Agente eliminado.')
  }

  return (
    <div className="relative">
      {/* Dot grid background */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <DotGrid
          dotSize={4}
          gap={28}
          baseColor="#0f2a14"
          activeColor="#22c55e"
          proximity={110}
          shockRadius={200}
          shockStrength={4}
          resistance={700}
          returnDuration={1.4}
          speedTrigger={80}
        />
      </div>

      <div className="relative z-10">
      <PageHeader
        action={
          <Link
            className="inline-flex items-center gap-2 rounded-2xl border border-green-400/50 bg-green-500/15 px-8 py-3 font-bold text-green-200 backdrop-blur-md transition-all hover:border-green-400/80 hover:bg-green-500/28 hover:text-white"
            to="/agents/new"
          >
            Crear nuevo agente <span aria-hidden>→</span>
          </Link>
        }
        description="Monitorea tus agentes configurables y entra a cada endpoint, playground o logs."
        eyebrow="Dashboard"
        title="Tus agentes de IA"
      />

      {message ? (
        <p className="mb-6 rounded-xl border border-red-900/50 bg-red-950/30 p-4 text-sm text-red-400">
          {message}
        </p>
      ) : null}

      {isLoading ? (
        <p className="text-sm text-green-700">Cargando agentes...</p>
      ) : null}

      {!isLoading && agents.length === 0 ? (
        <div className="rounded-xl border border-green-900/50 bg-[#0a1208]">
          {/* Intro */}
          <div className="border-b border-green-900/40 px-10 py-12 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-green-400">
              Bienvenido a Agent Desk
            </p>
            <h2 className="mt-4 text-3xl font-black text-white">
              Crea tu primer agente de IA
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-green-200/50">
              Un agente es un asistente de IA entrenado en tu negocio. Le defines el rol, el
              objetivo y las restricciones — y queda disponible via API para integrarlo donde
              lo necesites.
            </p>
            <Link
              className="mt-8 inline-flex items-center gap-3 rounded-2xl border border-green-400/50 bg-green-500/15 px-10 py-4 font-bold text-green-200 backdrop-blur-md transition-all hover:border-green-400/80 hover:bg-green-500/28 hover:text-white"
              to="/agents/new"
            >
              Crear primer agente <span aria-hidden>→</span>
            </Link>
          </div>

          {/* Use case hints */}
          <div className="grid gap-px bg-green-900/20 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: MessageSquare, label: 'Asistente de Ventas', sub: 'Califica leads y agenda demos' },
              { icon: CalendarCheck, label: 'Secretario Virtual', sub: 'Coordina citas y consultas' },
              { icon: HelpCircle,    label: 'Soporte FAQ',         sub: 'Responde dudas frecuentes 24/7' },
              { icon: UserCheck,     label: 'Onboarding',          sub: 'Guia usuarios paso a paso' },
            ].map(({ icon: Icon, label, sub }) => (
              <div key={label} className="flex items-start gap-4 bg-[#0a1208] px-7 py-6">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-green-600" strokeWidth={1.5} />
                <div>
                  <p className="text-sm font-semibold text-green-200/80">{label}</p>
                  <p className="mt-0.5 text-xs text-green-200/40">{sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {agents.map((agent) => (
          <AgentCard
            agent={agent}
            isDeleting={deletingAgentId === agent.id}
            key={agent.id}
            onDelete={handleDeleteAgent}
          />
        ))}
      </div>
      </div>
    </div>
  )
}
