import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, ChevronDown, ChevronUp, MessageSquare, Image } from 'lucide-react'
import { AgentForm } from '../../components/AgentForm'
import { PageHeader } from '../../components/PageHeader'
import { useAuth } from '../../context/auth'
import { emptyAgentForm } from '../../lib/agentDefaults'
import { setupNotionDatabases } from '../../lib/setupNotionDatabases'
import { generateAgentFields } from '../../lib/generateAgent'
import { supabase } from '../../lib/supabase'
import type { AgentFormState, AgentType } from '../../types/agent'
import type { FormEvent } from 'react'

const inputClass =
  'w-full bg-[#070c09] border border-green-900/60 rounded-lg px-4 py-3 text-green-100 placeholder:text-green-900/60 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-500/20 resize-none'

const conversationalDefault: AgentFormState = {
  ...emptyAgentForm,
  tone: 'Profesional, claro y orientado a resolver',
  expected_output_format: 'JSON con reply, lead_score, intent, next_step y recommended_action',
}

const socialMediaDefault: AgentFormState = {
  ...emptyAgentForm,
  tone: 'Cercano, inspirador y con personalidad visual fuerte',
  role: '',
  objective: '',
  expected_output_format: '',
}

const agentTypeOptions: Array<{
  value: AgentType
  icon: typeof MessageSquare
  title: string
  description: string
}> = [
  {
    value: 'conversational',
    icon: MessageSquare,
    title: 'Agente Conversacional',
    description: 'Responde mensajes de clientes por Telegram, web o API. Califica leads y agenda citas.',
  },
  {
    value: 'social_media',
    icon: Image,
    title: 'Agente de Redes Sociales',
    description: 'Genera captions e imágenes para Instagram, X, LinkedIn y más, basados en tu marca.',
  },
]

export function NewAgentPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [agentType, setAgentType] = useState<AgentType>('conversational')
  const [form, setForm] = useState<AgentFormState>(conversationalDefault)
  const [message, setMessage] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const [profileNotionKey, setProfileNotionKey] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    supabase.from('profiles').select('notion_api_key').eq('id', user.id).single()
      .then(({ data }) => { if (data?.notion_api_key) setProfileNotionKey(data.notion_api_key) })
  }, [user])

  const [briefOpen, setBriefOpen] = useState(true)
  const [companyBrief, setCompanyBrief] = useState('')
  const [serviceBrief, setServiceBrief] = useState('')
  const [agentGoal, setAgentGoal] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [generateError, setGenerateError] = useState('')
  const [wasGenerated, setWasGenerated] = useState(false)

  const handleTypeChange = (type: AgentType) => {
    setAgentType(type)
    setForm(type === 'social_media' ? socialMediaDefault : conversationalDefault)
    setWasGenerated(false)
  }

  const updateField = (field: keyof AgentFormState, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: value }) as AgentFormState)
  }

  const isSocial = agentType === 'social_media'

  const handleGenerate = async () => {
    if (!companyBrief.trim() || !serviceBrief.trim() || !agentGoal.trim()) {
      setGenerateError('Completa los tres campos para generar.')
      return
    }

    setIsGenerating(true)
    setGenerateError('')

    try {
      const fields = await generateAgentFields({
        company_brief: isSocial
          ? `[Marca de redes sociales] ${companyBrief}`
          : companyBrief,
        service_brief: serviceBrief,
        agent_goal: isSocial
          ? `[Agente de contenido para redes sociales] ${agentGoal}`
          : agentGoal,
      })
      setForm((current) => ({
        ...current,
        ...fields,
        notion_api_key: current.notion_api_key,
        notion_appointments_enabled: current.notion_appointments_enabled,
        notion_appointments_page_id: current.notion_appointments_page_id,
        notion_notes_enabled: current.notion_notes_enabled,
        notion_notes_page_id: current.notion_notes_page_id,
      }))
      setWasGenerated(true)
      setBriefOpen(false)
    } catch (err) {
      setGenerateError(err instanceof Error ? err.message : 'Error generando campos')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!user) return

    if (!form.name.trim()) {
      setMessage('El nombre del agente es obligatorio.')
      return
    }

    setIsSaving(true)
    setMessage('')

    const { data, error } = await supabase
      .from('agents')
      .insert({
        ...form,
        business: form.company_description,
        agent_type: agentType,
        user_id: user.id,
      })
      .select()
      .single()

    if (error) {
      setIsSaving(false)
      setMessage(error.message)
      return
    }

    await setupNotionDatabases(data.id)
    setIsSaving(false)
    navigate(`/agents/${data.id}`)
  }

  return (
    <>
      <PageHeader
        description="Define el tipo de agente y su contexto antes de configurar los detalles."
        eyebrow="Crear agente"
        title="Nuevo agente"
      />

      {/* Type selector */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        {agentTypeOptions.map(({ value, icon: Icon, title, description }) => {
          const active = agentType === value
          return (
            <button
              className={`flex items-start gap-4 rounded-xl border p-5 text-left transition-all ${
                active
                  ? 'border-green-500/50 bg-green-500/10 ring-1 ring-green-500/20'
                  : 'border-green-900/40 bg-[#0a1208] hover:border-green-700/40 hover:bg-green-950/20'
              }`}
              key={value}
              onClick={() => handleTypeChange(value)}
              type="button"
            >
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                  active ? 'border-green-500/40 bg-green-500/15' : 'border-green-900/50 bg-[#070c09]'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-green-400' : 'text-green-700'}`} strokeWidth={1.5} />
              </div>
              <div>
                <p className={`text-sm font-bold ${active ? 'text-white' : 'text-green-200/60'}`}>{title}</p>
                <p className={`mt-1 text-xs leading-relaxed ${active ? 'text-green-200/50' : 'text-green-200/30'}`}>
                  {description}
                </p>
              </div>
            </button>
          )
        })}
      </div>

      {/* AI Brief Panel */}
      <div className="mb-6 rounded-xl border border-green-500/20 bg-[#0a1208]">
        <button
          className="flex w-full items-center justify-between px-8 py-5 text-left"
          onClick={() => setBriefOpen((v) => !v)}
          type="button"
        >
          <div className="flex items-center gap-3">
            <Sparkles className="h-4 w-4 text-green-400" strokeWidth={1.5} />
            <span className="text-sm font-bold uppercase tracking-[0.2em] text-green-400">
              Generar con IA
            </span>
            <span className="rounded-full border border-green-500/30 bg-green-500/10 px-2 py-0.5 text-xs text-green-400">
              Beta
            </span>
          </div>
          {briefOpen ? (
            <ChevronUp className="h-4 w-4 text-green-700" />
          ) : (
            <ChevronDown className="h-4 w-4 text-green-700" />
          )}
        </button>

        {briefOpen && (
          <div className="border-t border-green-900/40 px-8 pb-8 pt-6">
            <p className="mb-6 text-sm leading-relaxed text-green-200/50">
              {isSocial
                ? 'Cuéntanos sobre tu marca y qué tipo de contenido quieres. La IA rellenará todos los campos — tú los revisas antes de guardar.'
                : 'Cuéntanos sobre tu empresa y qué quieres que haga el agente. La IA rellenará todos los campos del formulario — tú los revisas y editas antes de guardar.'}
            </p>

            <div className="grid gap-5">
              <label className="grid gap-2">
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-green-600">
                  {isSocial ? '¿Cómo es tu marca?' : '¿Cómo es tu empresa?'}
                </span>
                <textarea
                  className={`${inputClass} min-h-24`}
                  onChange={(e) => setCompanyBrief(e.target.value)}
                  placeholder={
                    isSocial
                      ? 'Ej: Somos una marca de ropa deportiva sostenible. Nos diferenciamos por el diseño minimalista y los materiales reciclados.'
                      : 'Ej: Somos una clínica dental en Madrid con 5 profesionales. Atendemos a familias y adultos.'
                  }
                  value={companyBrief}
                />
              </label>

              <label className="grid gap-2">
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-green-600">
                  {isSocial ? '¿Qué productos o servicios promueves?' : '¿Qué ofreces?'}
                </span>
                <textarea
                  className={`${inputClass} min-h-20`}
                  onChange={(e) => setServiceBrief(e.target.value)}
                  placeholder={
                    isSocial
                      ? 'Ej: Colecciones de ropa activewear: leggings, tops, chaquetas. Lanzamos nueva colección cada temporada.'
                      : 'Ej: Servicios de ortodoncia, blanqueamiento, implantes y revisiones.'
                  }
                  value={serviceBrief}
                />
              </label>

              <label className="grid gap-2">
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-green-600">
                  {isSocial ? '¿Qué tipo de contenido quieres generar?' : '¿Qué quieres que haga el agente?'}
                </span>
                <textarea
                  className={`${inputClass} min-h-20`}
                  onChange={(e) => setAgentGoal(e.target.value)}
                  placeholder={
                    isSocial
                      ? 'Ej: Posts de Instagram que inspiren a llevar un lifestyle activo. Tono cercano, con emojis y hashtags de fitness y sostenibilidad.'
                      : 'Ej: Que responda dudas frecuentes de pacientes y califique si están listos para agendar cita.'
                  }
                  value={agentGoal}
                />
              </label>

              {generateError ? (
                <p className="rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3 text-sm text-red-400">
                  {generateError}
                </p>
              ) : null}

              <div>
                <button
                  className="inline-flex items-center gap-2.5 rounded-2xl border border-green-400/50 bg-green-500/15 px-8 py-3.5 text-sm font-bold text-green-200 backdrop-blur-md transition-all hover:border-green-400/80 hover:bg-green-500/28 hover:text-white disabled:cursor-wait disabled:opacity-50"
                  disabled={isGenerating}
                  onClick={() => void handleGenerate()}
                  type="button"
                >
                  <Sparkles className="h-4 w-4" strokeWidth={1.5} />
                  {isGenerating ? 'Generando campos...' : 'Generar campos →'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {wasGenerated ? (
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-green-500/30 bg-green-500/8 px-6 py-4">
          <Sparkles className="h-4 w-4 shrink-0 text-green-400" strokeWidth={1.5} />
          <p className="text-sm text-green-300">
            Campos generados por IA. Revísalos, edítalos si lo necesitas y guarda el agente.
          </p>
        </div>
      ) : null}

      {message ? (
        <p className="mb-5 rounded-xl border border-amber-900/50 bg-amber-950/30 px-4 py-3 text-sm text-amber-400">
          {message}
        </p>
      ) : null}

      <AgentForm
        agentType={agentType}
        form={form}
        isSaving={isSaving}
        onChange={updateField}
        onSubmit={handleSubmit}
        profileNotionKey={profileNotionKey}
        submitLabel="Guardar agente"
      />
    </>
  )
}
