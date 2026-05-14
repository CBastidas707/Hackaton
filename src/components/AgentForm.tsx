import { BookOpen } from 'lucide-react'
import { forwardRef, useEffect, useRef, useState } from 'react'
import React from 'react'
import type { FormEvent } from 'react'
import type { AgentFormState, AgentType } from '../types/agent'

type AgentFormProps = {
  form: AgentFormState
  isSaving: boolean
  submitLabel: string
  agentType?: AgentType
  notionDbIds?: { appointments: boolean; notes: boolean }
  profileNotionKey?: string | null
  onChange: (field: keyof AgentFormState, value: string | boolean) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

type HelpTooltipProps = {
  pinned: boolean
  onToggle: () => void
  children: React.ReactNode
}

const HelpTooltip = forwardRef<HTMLSpanElement, HelpTooltipProps>(({ pinned, onToggle, children }, ref) => (
  <span className="group relative inline-flex" ref={ref}>
    <button
      className={`flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border text-[9px] font-bold transition-colors ${pinned ? 'border-green-400 text-green-400' : 'border-green-800 text-green-700 group-hover:border-green-500 group-hover:text-green-400'}`}
      onClick={(e) => { e.preventDefault(); onToggle() }}
      type="button"
    >
      ?
    </button>
    <span className={`pointer-events-none absolute left-1/2 top-6 z-50 w-72 -translate-x-1/2 rounded-xl border border-green-900/60 bg-[#070c09] p-4 shadow-xl transition-opacity ${pinned ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
      {children}
    </span>
  </span>
))
HelpTooltip.displayName = 'HelpTooltip'

type NotionPageFieldProps = {
  label: string
  subtitle: string
  checked: boolean
  disabled: boolean
  pageId: string
  dbCreated: boolean
  tooltipSteps: React.ReactNode[]
  onCheck: (v: boolean) => void
  onChange: (v: string) => void
}

function NotionPageField({ label, subtitle, checked, disabled, pageId, dbCreated, tooltipSteps, onCheck, onChange }: NotionPageFieldProps) {
  const [pinned, setPinned] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!pinned) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setPinned(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [pinned])

  return (
    <div className="grid gap-3">
      <label className="flex cursor-pointer items-start gap-3">
        <input
          checked={checked}
          className="mt-0.5 h-4 w-4 shrink-0 accent-green-500"
          disabled={disabled}
          onChange={(e) => onCheck(e.target.checked)}
          type="checkbox"
        />
        <div>
          <p className={`text-sm font-semibold ${disabled ? 'text-green-900' : 'text-green-200'}`}>{label}</p>
          <p className="mt-0.5 text-[11px] text-green-900">{subtitle}</p>
        </div>
      </label>
      {checked && (
        <div className="ml-7 grid gap-1.5">
          <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.15em] text-green-700">
            ID de página de Notion
            <HelpTooltip pinned={pinned} onToggle={() => setPinned((v) => !v)} ref={ref}>
              <p className="mb-3 font-bold tracking-normal text-green-400">Cómo obtener el ID de página</p>
              <ol className="grid gap-2">
                {tooltipSteps.map((step, i) => (
                  <li className="flex gap-2.5 normal-case tracking-normal" key={i}>
                    <span className="mt-px flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-green-900/60 text-[9px] font-bold text-green-500">{i + 1}</span>
                    <span className="text-[11px] leading-relaxed text-green-200/60">{step}</span>
                  </li>
                ))}
              </ol>
            </HelpTooltip>
          </span>
          <div className="relative">
            <input
              className={`w-full bg-[#070c09] border border-green-900/60 rounded-lg px-4 py-3 text-green-100 placeholder:text-green-900/60 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-500/20 ${dbCreated ? 'pr-32' : ''}`}
              onChange={(e) => onChange(e.target.value)}
              placeholder="https://www.notion.so/Mi-Pagina-abc123def456…"
              value={pageId}
            />
            {dbCreated && (
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-green-500/15 px-2.5 py-1 text-[10px] font-bold text-green-400">
                ✓ BD creada
              </span>
            )}
          </div>
          <p className="text-[11px] text-green-900/50">
            Pega el enlace completo — el ID se extrae automáticamente.
          </p>
        </div>
      )}
    </div>
  )
}

type FieldConfig = {
  name: keyof AgentFormState
  label: string
  type: 'input' | 'textarea'
  placeholder: string
}

const conversationalFields: FieldConfig[] = [
  { name: 'name', label: 'Name', type: 'input', placeholder: 'Ej. Clara Ventas' },
  { name: 'role', label: 'Role', type: 'input', placeholder: 'Ej. SDR para leads inbound' },
  { name: 'objective', label: 'Objective', type: 'textarea', placeholder: 'Que resultado debe conseguir el agente.' },
  { name: 'tone', label: 'Tone', type: 'input', placeholder: 'Ej. Profesional, directo y amable' },
  { name: 'company_description', label: 'Company description', type: 'textarea', placeholder: 'Describe la empresa, su mercado y diferencial.' },
  { name: 'product_or_service', label: 'Product or service', type: 'textarea', placeholder: 'Que vende o entrega el negocio.' },
  { name: 'ideal_customer', label: 'Ideal customer', type: 'textarea', placeholder: 'Perfil del cliente ideal.' },
  { name: 'instructions', label: 'Instructions', type: 'textarea', placeholder: 'Reglas de comportamiento y pasos principales.' },
  { name: 'restrictions', label: 'Restrictions', type: 'textarea', placeholder: 'Que no debe decir, prometer o hacer.' },
  { name: 'expected_output_format', label: 'Expected output format', type: 'textarea', placeholder: 'JSON, texto corto, bullets, campos obligatorios, etc.' },
]

const socialMediaFields: FieldConfig[] = [
  { name: 'name', label: 'Nombre del agente', type: 'input', placeholder: 'Ej. Nova Social' },
  { name: 'company_description', label: 'Descripción de la marca', type: 'textarea', placeholder: 'Describe la marca, su identidad visual y valores.' },
  { name: 'tone', label: 'Voz y tono de marca', type: 'input', placeholder: 'Ej. Cercano, inspirador y con personalidad visual fuerte' },
  { name: 'product_or_service', label: 'Productos / servicios a destacar', type: 'textarea', placeholder: 'Qué ofrece la marca. Contexto para cada post.' },
  { name: 'ideal_customer', label: 'Audiencia objetivo', type: 'textarea', placeholder: 'A quién va dirigido: edad, intereses, plataformas.' },
  { name: 'instructions', label: 'Directrices de contenido', type: 'textarea', placeholder: 'Estructura del post, temas a priorizar, uso de emojis, etc.' },
  { name: 'restrictions', label: 'Restricciones de contenido', type: 'textarea', placeholder: 'Qué no debe aparecer ni mencionarse en los posts.' },
]

const inputClass =
  'w-full bg-[#070c09] border border-green-900/60 rounded-lg px-4 py-3 text-green-100 placeholder:text-green-900/60 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-500/20'

export function AgentForm({ form, isSaving, submitLabel, agentType = 'conversational', notionDbIds, profileNotionKey, onChange, onSubmit }: AgentFormProps) {
  const fields = agentType === 'social_media' ? socialMediaFields : conversationalFields
  const isSocial = agentType === 'social_media'
  const hasNotionKey = (form.notion_api_key ?? '').trim().length > 0
  const [helpPinned, setHelpPinned] = useState(false)
  const helpRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!helpPinned) return
    const handler = (e: MouseEvent) => {
      if (helpRef.current && !helpRef.current.contains(e.target as Node)) {
        setHelpPinned(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [helpPinned])

  return (
    <form
      className="grid gap-6 rounded-xl border border-green-900/50 bg-[#0a1208] p-8"
      onSubmit={onSubmit}
    >
      <div className="grid gap-5 md:grid-cols-2">
        {fields.map((field) => (
          <label
            className={`grid gap-2 ${field.type === 'textarea' ? 'md:col-span-2' : ''}`}
            key={field.name}
          >
            <span className="text-xs font-bold uppercase tracking-[0.15em] text-green-600">
              {field.label}
            </span>
            {field.type === 'textarea' ? (
              <textarea
                className={`${inputClass} min-h-28 resize-y`}
                onChange={(event) => onChange(field.name, event.target.value)}
                placeholder={field.placeholder}
                value={form[field.name] as string}
              />
            ) : (
              <input
                className={inputClass}
                onChange={(event) => onChange(field.name, event.target.value)}
                placeholder={field.placeholder}
                value={form[field.name] as string}
              />
            )}
          </label>
        ))}
      </div>

      {/* Notion integration */}
      <div className="grid gap-5 border-t border-green-900/30 pt-6">
        <div className="flex items-center gap-2">
          <BookOpen className="h-3.5 w-3.5 text-green-600" strokeWidth={1.5} />
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-green-600">Notion</span>
        </div>

        <label className="grid gap-2">
          <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-green-600">
            API Key de Notion
            {profileNotionKey && form.notion_api_key !== profileNotionKey && (
              <button
                className="rounded-full border border-green-700/50 bg-green-900/30 px-2.5 py-0.5 text-[10px] font-bold normal-case tracking-normal text-green-400 transition hover:border-green-500/60 hover:bg-green-900/50 hover:text-green-300"
                onClick={(e) => { e.preventDefault(); onChange('notion_api_key', profileNotionKey) }}
                type="button"
              >
                Importar clave de cuenta
              </button>
            )}
            {profileNotionKey && form.notion_api_key === profileNotionKey && (
              <span className="rounded-full border border-green-900/40 bg-green-900/20 px-2.5 py-0.5 text-[10px] font-bold normal-case tracking-normal text-green-700">
                ✓ Clave de cuenta
              </span>
            )}
            <HelpTooltip pinned={helpPinned} onToggle={() => setHelpPinned((v) => !v)} ref={helpRef}>
              <p className="mb-3 font-bold tracking-normal text-green-400">Cómo obtener tu API Key</p>
              <ol className="grid gap-2">
                {([
                  <>Ve a <strong className="text-green-300">notion.so/my-integrations</strong></>,
                  <>Haz clic en <strong className="text-green-300">"+ New integration"</strong></>,
                  <>Dale un nombre (ej. "Agent Desk") y selecciona tu workspace</>,
                  <>Haz clic en <strong className="text-green-300">"Save"</strong></>,
                  <>Copia el <strong className="text-green-300">"Internal Integration Secret"</strong> — empieza con <code className="rounded bg-green-950 px-1 text-green-400">secret_</code></>,
                  <>En cada página de Notion que uses, abre <strong className="text-green-300">"..." → "Connections"</strong> y conecta tu integración</>,
                ] as React.ReactNode[]).map((step, i) => (
                  <li className="flex gap-2.5 normal-case tracking-normal" key={i}>
                    <span className="mt-px flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-green-900/60 text-[9px] font-bold text-green-500">{i + 1}</span>
                    <span className="text-[11px] leading-relaxed text-green-200/60">{step}</span>
                  </li>
                ))}
              </ol>
            </HelpTooltip>
          </span>
          <input
            className={inputClass}
            onChange={(e) => onChange('notion_api_key', e.target.value)}
            placeholder="secret_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
            type="password"
            value={form.notion_api_key}
          />
          <p className="text-[11px] text-green-900/60">notion.so/my-integrations</p>
        </label>

        {!isSocial && (
          <NotionPageField
            checked={form.notion_appointments_enabled}
            dbCreated={notionDbIds?.appointments ?? false}
            disabled={!hasNotionKey}
            label="Guardar citas en Notion"
            onCheck={(v) => onChange('notion_appointments_enabled', v)}
            onChange={(v) => onChange('notion_appointments_page_id', v)}
            pageId={form.notion_appointments_page_id}
            subtitle="El agente detecta citas confirmadas y las guarda automáticamente."
            tooltipSteps={[
              <>Abre la <strong className="text-green-300">página de Notion</strong> donde quieres que se cree la BD de citas</>,
              <>Haz clic en <strong className="text-green-300">"Compartir"</strong> (Share) arriba a la derecha</>,
              <>Haz clic en <strong className="text-green-300">"Copiar enlace"</strong> (Copy link)</>,
              <>Pega el enlace completo aquí. Ej:<br /><code className="mt-1 block rounded bg-green-950 px-1.5 py-0.5 text-[10px] text-green-400 break-all">notion.so/Mi-Pagina-abc123def456...</code></>,
              <>Agent Desk <strong className="text-green-300">extraerá el ID automáticamente</strong> y creará la BD de citas al guardar</>,
              <>Asegúrate de que tu integración tiene acceso a esa página <strong className="text-green-300">("..." → "Connections")</strong></>,
            ]}
          />
        )}

        <NotionPageField
          checked={form.notion_notes_enabled}
          dbCreated={notionDbIds?.notes ?? false}
          disabled={!hasNotionKey}
          label="Guardar notas en Notion"
          onCheck={(v) => onChange('notion_notes_enabled', v)}
          onChange={(v) => onChange('notion_notes_page_id', v)}
          pageId={form.notion_notes_page_id}
          subtitle='El agente guarda notas cuando el usuario dice "anota que…", "recuerda que…", etc.'
          tooltipSteps={[
            <>Abre la <strong className="text-green-300">página de Notion</strong> donde quieres que se cree la BD de notas</>,
            <>Haz clic en <strong className="text-green-300">"Compartir"</strong> (Share) arriba a la derecha</>,
            <>Haz clic en <strong className="text-green-300">"Copiar enlace"</strong> (Copy link)</>,
            <>Pega el enlace completo aquí. Ej:<br /><code className="mt-1 block rounded bg-green-950 px-1.5 py-0.5 text-[10px] text-green-400 break-all">notion.so/Mi-Pagina-abc123def456...</code></>,
            <>Agent Desk <strong className="text-green-300">extraerá el ID automáticamente</strong> y creará la BD de notas al guardar</>,
            <>Asegúrate de que tu integración tiene acceso a esa página <strong className="text-green-300">("..." → "Connections")</strong></>,
          ]}
        />
      </div>

      <div>
        <button
          className="inline-flex items-center gap-2 rounded-2xl border border-green-400/50 bg-green-500/15 px-10 py-4 font-bold text-green-200 backdrop-blur-md transition-all hover:border-green-400/80 hover:bg-green-500/28 hover:text-white disabled:cursor-wait disabled:opacity-50"
          disabled={isSaving}
          type="submit"
        >
          {isSaving ? 'Guardando...' : submitLabel}
        </button>
      </div>
    </form>
  )
}
