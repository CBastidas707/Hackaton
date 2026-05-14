import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { AgentForm } from '../../components/AgentForm'
import { PageHeader } from '../../components/PageHeader'
import { TelegramSetup } from '../../components/TelegramSetup'
import { useAuth } from '../../context/auth'
import { emptyAgentForm } from '../../lib/agentDefaults'
import { deleteAgent } from '../../lib/deleteAgent'
import { setupNotionDatabases } from '../../lib/setupNotionDatabases'
import { supabase } from '../../lib/supabase'
import type { Agent, AgentFormState } from '../../types/agent'
import type { FormEvent } from 'react'

export function AgentDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const isConfigRoute = location.pathname.endsWith('/config')
  const { user } = useAuth()
  const [agent, setAgent] = useState<Agent | null>(null)
  const [form, setForm] = useState<AgentFormState>(emptyAgentForm)
  const [message, setMessage] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [profileNotionKey, setProfileNotionKey] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    supabase.from('profiles').select('notion_api_key').eq('id', user.id).single()
      .then(({ data }) => { if (data?.notion_api_key) setProfileNotionKey(data.notion_api_key) })
  }, [user])

  useEffect(() => {
    if (!id || !user) {
      return
    }

    const loadAgent = async () => {
      const { data, error } = await supabase
        .from('agents')
        .select('*')
        .eq('id', id)
        .eq('user_id', user.id)
        .single()

      if (error) {
        setMessage(error.message)
        return
      }

      setAgent(data)
      setForm({
        name: data.name,
        role: data.role,
        objective: data.objective,
        tone: data.tone,
        company_description: data.company_description,
        product_or_service: data.product_or_service,
        ideal_customer: data.ideal_customer,
        instructions: data.instructions,
        restrictions: data.restrictions,
        expected_output_format: data.expected_output_format,
        notion_api_key: data.notion_api_key ?? '',
        notion_appointments_enabled: data.notion_appointments_enabled ?? false,
        notion_appointments_page_id: data.notion_appointments_page_id ?? '',
        notion_notes_enabled: data.notion_notes_enabled ?? false,
        notion_notes_page_id: data.notion_notes_page_id ?? '',
      })

      // Redirect to playground/studio when entering via /agents/:id
      if (!isConfigRoute) {
        const dest = data.agent_type === 'social_media'
          ? `/agents/${id}/studio`
          : `/agents/${id}/playground`
        navigate(dest, { replace: true })
      }
    }

    void loadAgent()
  }, [id, user])

  const updateField = (field: keyof AgentFormState, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: value }) as AgentFormState)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!id) {
      return
    }

    setIsSaving(true)

    // Reset db_id when page_id changes so the edge function recreates the DB
    const resetDbIds: Record<string, null> = {}
    if (form.notion_appointments_page_id !== (agent?.notion_appointments_page_id ?? '')) {
      resetDbIds.notion_appointments_db_id = null
    }
    if (form.notion_notes_page_id !== (agent?.notion_notes_page_id ?? '')) {
      resetDbIds.notion_notes_db_id = null
    }

    const { error } = await supabase
      .from('agents')
      .update({
        ...form,
        business: form.company_description,
        updated_at: new Date().toISOString(),
        ...resetDbIds,
      })
      .eq('id', id)

    if (error) {
      setIsSaving(false)
      setMessage(error.message)
      return
    }

    const { errors: notionErrors } = await setupNotionDatabases(id)
    setIsSaving(false)

    // Reload agent to get auto-created db IDs
    const { data: refreshed } = await supabase.from('agents').select('*').eq('id', id).single()
    if (refreshed) setAgent(refreshed)

    if (notionErrors?.length) {
      setMessage(`Agente guardado, pero hubo errores en Notion: ${notionErrors.join('; ')}`)
    } else {
      setMessage('Agente actualizado.')
    }
  }

  const handleDelete = async () => {
    if (!agent || !user) {
      return
    }

    const confirmed = window.confirm(
      `Eliminar "${agent.name}"? Esta accion tambien borrara sus logs y conversaciones.`,
    )

    if (!confirmed) {
      return
    }

    setMessage('')
    setIsDeleting(true)
    const { error } = await deleteAgent(agent.id, user.id)
    setIsDeleting(false)

    if (error) {
      setMessage(error.message)
      return
    }

    navigate('/dashboard', { replace: true })
  }

  const isSocial = agent?.agent_type === 'social_media'
  const endpoint = `${window.location.origin}/api/agents/${id}/run`

  return (
    <>
      <PageHeader
        action={
          <div className="flex flex-wrap gap-3">
            {isSocial ? (
              <Link
                className="inline-flex items-center rounded-2xl border border-white/12 bg-white/5 px-6 py-3 font-semibold text-green-300/70 backdrop-blur-md transition-all hover:border-white/20 hover:bg-white/10 hover:text-green-200"
                to={`/agents/${id}/studio`}
              >
                Studio
              </Link>
            ) : (
              <Link
                className="inline-flex items-center rounded-2xl border border-white/12 bg-white/5 px-6 py-3 font-semibold text-green-300/70 backdrop-blur-md transition-all hover:border-white/20 hover:bg-white/10 hover:text-green-200"
                to={`/agents/${id}/playground`}
              >
                Playground
              </Link>
            )}
            <Link
              className="inline-flex items-center rounded-2xl border border-white/12 bg-white/5 px-6 py-3 font-semibold text-green-300/70 backdrop-blur-md transition-all hover:border-white/20 hover:bg-white/10 hover:text-green-200"
              to={`/agents/${id}/logs`}
            >
              Logs
            </Link>
            <Link
              className="inline-flex items-center rounded-2xl border border-white/12 bg-white/5 px-6 py-3 font-semibold text-green-300/70 backdrop-blur-md transition-all hover:border-white/20 hover:bg-white/10 hover:text-green-200"
              to={`/agents/${id}/config`}
            >
              Configuración
            </Link>
            <button
              className="inline-flex items-center rounded-2xl border border-red-900/50 bg-red-950/20 px-6 py-3 font-semibold text-red-400 transition hover:bg-red-950/40 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!agent || isDeleting}
              onClick={() => void handleDelete()}
              type="button"
            >
              {isDeleting ? 'Eliminando...' : 'Eliminar'}
            </button>
          </div>
        }
        description="Edita la configuracion principal del agente."
        eyebrow="Detalle de agente"
        title={agent?.name ?? 'Agente'}
      />

      {message ? (
        <p className="mb-6 rounded-xl border border-green-900/50 bg-green-950/30 p-4 text-sm text-green-400">
          {message}
        </p>
      ) : null}

      {!isSocial && (
        <section
          className="mb-6 rounded-xl border border-green-900/50 bg-[#0d1a10] p-6"
          id="api-docs"
        >
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-600">
            Endpoint de API
          </p>
          <code className="mt-3 block overflow-x-auto rounded-lg bg-[#070c09] p-4 font-mono text-sm text-green-400">
            POST {endpoint}
          </code>
          <p className="mt-3 text-sm text-green-200/40">
            Usa tu API Key desde Settings como header Authorization: Bearer YOUR_API_KEY.
          </p>
        </section>
      )}

      {agent ? (
        <TelegramSetup
          agentId={agent.id}
          initialActive={agent.telegram_active ?? false}
          initialUsername={agent.telegram_username ?? null}
        />
      ) : null}

      <div className="mt-6">
        <AgentForm
          agentType={agent?.agent_type ?? 'conversational'}
          form={form}
          isSaving={isSaving}
          notionDbIds={{
            appointments: !!agent?.notion_appointments_db_id,
            notes: !!agent?.notion_notes_db_id,
          }}
          onChange={updateField}
          onSubmit={handleSubmit}
          profileNotionKey={profileNotionKey}
          submitLabel="Guardar cambios"
        />
      </div>
    </>
  )
}
