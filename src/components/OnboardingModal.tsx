import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  MessageSquare, Image, Send, BookOpen,
  ArrowRight, X, Sparkles, Zap, Bot,
} from 'lucide-react'

type Props = {
  onComplete: () => void
}

type Step = {
  id: string
  icon: React.ReactNode
  eyebrow: string
  heading: string
  description: string
  visual: React.ReactNode
  cta?: string
}

function TelegramVisual() {
  return (
    <div className="relative mx-auto w-64">
      <div className="rounded-2xl border border-green-900/40 bg-[#0a1208] p-4 shadow-xl">
        <div className="mb-3 flex items-center gap-2 border-b border-green-900/30 pb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500/20 text-sm">🤖</div>
          <div>
            <p className="text-xs font-bold text-white">Mi Agente Bot</p>
            <p className="text-[10px] text-green-600">en línea</p>
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex justify-end">
            <div className="max-w-[80%] rounded-xl rounded-tr-sm bg-green-600/30 px-3 py-1.5 text-[11px] text-green-100">
              Hola, quiero info
            </div>
          </div>
          <div className="flex justify-start">
            <div className="max-w-[80%] rounded-xl rounded-tl-sm bg-[#0d1a10] border border-green-900/40 px-3 py-1.5 text-[11px] text-green-200">
              ¡Claro! Puedo ayudarte con... 🌟
            </div>
          </div>
          <div className="flex justify-end">
            <div className="max-w-[80%] rounded-xl rounded-tr-sm bg-green-600/30 px-3 py-1.5 text-[11px] text-green-100">
              ¿Tienen cita disponible?
            </div>
          </div>
          <div className="flex justify-start">
            <div className="max-w-[80%] rounded-xl rounded-tl-sm bg-[#0d1a10] border border-green-900/40 px-3 py-1.5 text-[11px] text-green-200">
              ✅ Cita agendada para mañana
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function NotionVisual() {
  const rows = [
    { name: 'Ana García', service: 'Consulta', date: '14 may', status: 'Pendiente', color: 'text-yellow-400' },
    { name: 'Luis Torres', service: 'Revisión', date: '15 may', status: 'Confirmada', color: 'text-green-400' },
    { name: 'Sofia Reyes', service: 'Implante', date: '16 may', status: 'Pendiente', color: 'text-yellow-400' },
  ]
  return (
    <div className="mx-auto w-full max-w-xs overflow-hidden rounded-xl border border-green-900/40 bg-[#0a1208] shadow-xl">
      <div className="flex items-center gap-2 border-b border-green-900/30 px-4 py-2.5">
        <BookOpen className="h-3.5 w-3.5 text-green-500" strokeWidth={1.5} />
        <p className="text-xs font-bold text-green-400">Agent Desk - Citas</p>
      </div>
      <div className="divide-y divide-green-900/20">
        {rows.map((row) => (
          <div className="flex items-center justify-between px-4 py-2" key={row.name}>
            <div>
              <p className="text-xs font-semibold text-white">{row.name}</p>
              <p className="text-[10px] text-green-700">{row.service} · {row.date}</p>
            </div>
            <span className={`text-[10px] font-bold ${row.color}`}>{row.status}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function AgentTypesVisual() {
  return (
    <div className="mx-auto flex max-w-xs flex-col gap-3">
      {[
        { icon: MessageSquare, label: 'Agente Conversacional', sub: 'Responde clientes, califica leads y agenda citas', color: 'border-green-500/30 bg-green-500/8' },
        { icon: Image, label: 'Generación de Contenido', sub: 'Crea posts con imagen y caption para tus redes', color: 'border-purple-500/30 bg-purple-500/8' },
      ].map(({ icon: Icon, label, sub, color }) => (
        <div className={`flex items-start gap-3 rounded-xl border p-3.5 ${color}`} key={label}>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-black/20">
            <Icon className="h-4 w-4 text-green-400" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-xs font-bold text-white">{label}</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-green-200/50">{sub}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

function ContentVisual() {
  return (
    <div className="mx-auto w-60">
      <div className="overflow-hidden rounded-2xl border border-purple-900/40 bg-[#0a0810] shadow-xl">
        <div className="flex items-center gap-2 border-b border-purple-900/30 bg-purple-900/10 px-3 py-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-purple-500/20 text-sm">📸</div>
          <p className="text-[11px] font-bold text-purple-300">Mi Marca</p>
        </div>
        <div className="aspect-square w-full bg-gradient-to-br from-purple-900/30 via-[#0a0810] to-green-900/20 flex items-center justify-center">
          <Sparkles className="h-10 w-10 text-purple-400/40" strokeWidth={1} />
        </div>
        <div className="p-3">
          <p className="text-[11px] leading-relaxed text-purple-200/80">
            🚀 Descubre nuestro nuevo diplomado...
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            {['#emprendimiento', '#IA', '#growth'].map(t => (
              <span className="text-[9px] text-purple-500" key={t}>{t}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

const steps: Step[] = [
  {
    id: 'welcome',
    icon: <Bot className="h-8 w-8 text-green-400" strokeWidth={1.5} />,
    eyebrow: 'Bienvenido a Agent Desk',
    heading: 'Agentes de IA que trabajan por ti',
    description: 'Crea asistentes inteligentes entrenados en tu negocio. Atienden clientes, generan contenido y registran citas — solos, 24/7.',
    visual: (
      <div className="flex items-center justify-center gap-3">
        {[MessageSquare, Zap, BookOpen].map((Icon, i) => (
          <div
            className="flex h-14 w-14 items-center justify-center rounded-2xl border border-green-900/50 bg-[#0a1208]"
            key={i}
            style={{ animationDelay: `${i * 100}ms` }}
          >
            <Icon className="h-6 w-6 text-green-500" strokeWidth={1.5} />
          </div>
        ))}
      </div>
    ),
  },
  {
    id: 'agents',
    icon: <Sparkles className="h-8 w-8 text-green-400" strokeWidth={1.5} />,
    eyebrow: 'Dos tipos de agentes',
    heading: 'Para cada parte de tu negocio',
    description: 'Crea agentes conversacionales para atender clientes o agentes de contenido para generar posts. La IA rellena todos los campos — tú solo revisas.',
    visual: <AgentTypesVisual />,
  },
  {
    id: 'content',
    icon: <Image className="h-8 w-8 text-purple-400" strokeWidth={1.5} />,
    eyebrow: 'Generación de contenido',
    heading: 'Posts listos para publicar',
    description: 'Escribe el tema, elige la plataforma y el agente genera el caption, los hashtags y la imagen. Todo desde Telegram o desde el Studio.',
    visual: <ContentVisual />,
  },
  {
    id: 'telegram',
    icon: <Send className="h-8 w-8 text-green-400" strokeWidth={1.5} />,
    eyebrow: 'Conexión con Telegram',
    heading: 'Cada agente, su propio bot',
    description: 'Crea un bot en BotFather, pega el token y listo. Tu agente recuerda toda la conversación y puede agendar citas automáticamente.',
    visual: <TelegramVisual />,
  },
  {
    id: 'notion',
    icon: <BookOpen className="h-8 w-8 text-green-400" strokeWidth={1.5} />,
    eyebrow: 'Conexión con Notion',
    heading: 'Las citas se guardan solas',
    description: 'Cuando tu agente confirme una cita por Telegram o la web, se crea automáticamente una fila en tu base de datos de Notion con todos los detalles.',
    visual: <NotionVisual />,
  },
  {
    id: 'done',
    icon: <Zap className="h-8 w-8 text-green-400" strokeWidth={1.5} />,
    eyebrow: '¡Todo listo!',
    heading: 'Crea tu primer agente',
    description: 'Ya conoces todo lo que necesitas. Crea tu primer agente en minutos usando la IA para rellenar los campos y conéctalo a Telegram.',
    visual: (
      <div className="flex flex-col items-center gap-3">
        <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-green-500/40 bg-green-500/10">
          <Zap className="h-9 w-9 text-green-400" strokeWidth={1.5} />
        </div>
        <div className="flex flex-col items-center gap-1 text-center">
          <p className="text-sm font-bold text-green-300">Recuerda conectar</p>
          <div className="flex items-center gap-3 mt-1">
            <span className="flex items-center gap-1.5 rounded-full border border-green-900/50 bg-[#0a1208] px-3 py-1 text-xs text-green-500">
              <Send className="h-3 w-3" /> Telegram
            </span>
            <span className="flex items-center gap-1.5 rounded-full border border-green-900/50 bg-[#0a1208] px-3 py-1 text-xs text-green-500">
              <BookOpen className="h-3 w-3" /> Notion
            </span>
          </div>
        </div>
      </div>
    ),
    cta: 'Crear mi primer agente →',
  },
]

export function OnboardingModal({ onComplete }: Props) {
  const [step, setStep] = useState(0)
  const [isExiting, setIsExiting] = useState(false)
  const navigate = useNavigate()

  const current = steps[step]
  const isLast = step === steps.length - 1

  const goTo = (next: number) => {
    setIsExiting(true)
    setTimeout(() => {
      setStep(next)
      setIsExiting(false)
    }, 180)
  }

  const handleNext = () => {
    if (isLast) {
      onComplete()
      navigate('/agents/new')
    } else {
      goTo(step + 1)
    }
  }

  const handleSkip = () => {
    onComplete()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" />

      {/* Card */}
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-green-900/40 bg-[#070c09] shadow-2xl shadow-black/60">
        {/* Progress bar */}
        <div className="h-0.5 bg-green-950">
          <div
            className="h-full bg-green-500 transition-all duration-500 ease-out"
            style={{ width: `${((step + 1) / steps.length) * 100}%` }}
          />
        </div>

        {/* Skip button */}
        <button
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-green-800 transition hover:bg-green-900/30 hover:text-green-500"
          onClick={handleSkip}
          type="button"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Step content */}
        <div
          className="px-8 pb-8 pt-7 transition-all duration-180"
          style={{
            opacity: isExiting ? 0 : 1,
            transform: isExiting ? 'translateY(8px)' : 'translateY(0)',
          }}
        >
          {/* Icon + eyebrow */}
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-green-900/50 bg-[#0a1208]">
              {current.icon}
            </div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-600">
              {current.eyebrow}
            </p>
          </div>

          {/* Heading + description */}
          <h2 className="text-2xl font-black text-white">{current.heading}</h2>
          <p className="mt-3 text-sm leading-relaxed text-green-200/50">{current.description}</p>

          {/* Visual */}
          <div className="my-7">{current.visual}</div>

          {/* Actions */}
          <div className="flex items-center justify-between">
            {/* Dots */}
            <div className="flex items-center gap-1.5">
              {steps.map((_, i) => (
                <button
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === step ? 'w-6 bg-green-500' : i < step ? 'w-1.5 bg-green-700' : 'w-1.5 bg-green-900'
                  }`}
                  key={i}
                  onClick={() => goTo(i)}
                  type="button"
                />
              ))}
            </div>

            {/* Next button */}
            <button
              className="inline-flex items-center gap-2 rounded-2xl border border-green-400/50 bg-green-500/15 px-6 py-2.5 text-sm font-bold text-green-200 backdrop-blur-md transition-all hover:border-green-400/80 hover:bg-green-500/28 hover:text-white"
              onClick={handleNext}
              type="button"
            >
              {current.cta ?? (isLast ? 'Empezar' : 'Siguiente')}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
