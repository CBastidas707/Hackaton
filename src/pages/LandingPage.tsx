import { Link } from 'react-router-dom'
import {
  MessageSquare,
  CalendarCheck,
  HelpCircle,
  UserCheck,
  Settings2,
  Play,
  Share2,
  Zap,
  ShieldCheck,
  BarChart2,
  Globe,
} from 'lucide-react'
import FaultyTerminal from '../components/FaultyTerminal'
import BorderGlow from '../components/BorderGlow'

/* ─── Data ─────────────────────────────────────────────── */

const useCases = [
  {
    icon: MessageSquare,
    title: 'Asistente de Ventas',
    text: 'Califica leads inbound, responde objeciones y agenda demos. Tu SDR disponible 24/7, sin costo fijo por hora.',
    num: '01',
  },
  {
    icon: CalendarCheck,
    title: 'Secretario Virtual',
    text: 'Coordina citas, responde consultas y filtra solicitudes. Opera sin supervision, a cualquier hora.',
    num: '02',
  },
  {
    icon: HelpCircle,
    title: 'Soporte FAQ',
    text: 'Responde preguntas frecuentes al instante y reduce tickets. Libera a tu equipo para los casos que realmente importan.',
    num: '03',
  },
  {
    icon: UserCheck,
    title: 'Onboarding',
    text: 'Guia usuarios nuevos paso a paso, entrega contexto y resuelve dudas para llevarlos al primer valor mas rapido.',
    num: '04',
  },
]

const steps = [
  {
    num: '01',
    icon: Settings2,
    title: 'Configura tu agente',
    text: 'Define el rol, objetivo, tono y restricciones. Describe tu negocio, producto y cliente ideal — el agente aprende a hablar como tu empresa.',
  },
  {
    num: '02',
    icon: Play,
    title: 'Prueba en el playground',
    text: 'Envia mensajes reales antes de publicar. Ve la respuesta estructurada, el lead_score y el intent para afinar el comportamiento.',
  },
  {
    num: '03',
    icon: Share2,
    title: 'Integra en tu stack',
    text: 'Un endpoint REST listo para conectar con tu CRM, WhatsApp, web chat o cualquier sistema externo. Sin fricciones.',
  },
]

const benefits = [
  {
    icon: Zap,
    title: 'Respuesta en milisegundos',
    text: 'Cada mensaje se procesa al instante. Sin tiempos de espera, sin horarios de atencion.',
  },
  {
    icon: ShieldCheck,
    title: 'Control total del comportamiento',
    text: 'Tu defines exactamente que puede decir, que no puede prometer y como debe actuar en cada situacion.',
  },
  {
    icon: BarChart2,
    title: 'Logs y datos estructurados',
    text: 'Cada ejecucion queda registrada con lead_score, intent y next_step listos para tus flujos de negocio.',
  },
  {
    icon: Globe,
    title: 'Un agente, multiples canales',
    text: 'El mismo agente opera en WhatsApp, web, Instagram o email via el mismo endpoint — sin duplicar configuracion.',
  },
]

/* ─── Page ──────────────────────────────────────────────── */

export function LandingPage() {
  return (
    <main className="bg-[#070c09] text-white">

      {/* ── Hero ── */}
      <div className="relative min-h-screen">
        <div className="pointer-events-none absolute inset-0">
          <FaultyTerminal
            tint="#22c55e"
            brightness={0.18}
            scale={1.5}
            gridMul={[2, 1]}
            digitSize={1.2}
            timeScale={0.22}
            noiseAmp={0.9}
            scanlineIntensity={0.4}
            glitchAmount={0.15}
            flickerAmount={0.4}
            mouseReact={true}
            mouseStrength={0.4}
            pageLoadAnimation={true}
            curvature={0}
          />
        </div>

        <section className="relative z-10 mx-auto grid min-h-screen w-full max-w-7xl content-center gap-14 px-6 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:px-10">
          <div className="flex flex-col justify-center">
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.3em] text-green-400">
              Agent Desk
            </p>
            <h1 className="text-5xl font-black leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
              El empleado de IA de tu negocio, listo en minutos
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-green-200/50">
              Crea agentes configurables para ventas, soporte y operaciones. Conectalos a tu CRM,
              WhatsApp o backend via API — sin construir desde cero.
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Link
                className="inline-flex items-center justify-center gap-3 rounded-2xl border border-green-400/50 bg-green-500/18 px-10 py-4 font-bold text-green-200 backdrop-blur-md transition-all hover:border-green-400/80 hover:bg-green-500/30 hover:text-white"
                to="/login"
              >
                Crear agente <span aria-hidden>→</span>
              </Link>
              <Link
                className="inline-flex items-center justify-center rounded-2xl border border-white/15 bg-white/6 px-10 py-4 font-semibold text-green-300/80 backdrop-blur-md transition-all hover:border-white/25 hover:bg-white/12 hover:text-green-200"
                to="/login"
              >
                Registrarse
              </Link>
            </div>
          </div>

          {/* Terminal mock */}
          <div className="rounded-2xl border border-green-900/50 bg-[#0a1208]/80 p-1 backdrop-blur-sm">
            <div className="rounded-xl p-5 font-mono text-sm">
              <div className="mb-4 flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#3a1a1a]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#3a351a]" />
                <span className="h-2.5 w-2.5 rounded-full bg-green-900" />
                <span className="ml-3 text-xs text-green-800">agent-desk ~ api</span>
              </div>
              <div className="grid gap-3">
                <div className="rounded-lg border border-green-900/60 bg-[#0c1a0e]/90 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-green-600">POST</p>
                  <p className="mt-1.5 text-green-300">/api/agents/agent_123/run</p>
                  <p className="mt-1 text-xs text-green-700">{'{ message: "Hola, quiero info" }'}</p>
                </div>
                <div className="rounded-lg border border-green-500/25 bg-green-950/60 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-green-500">200 OK</p>
                  <div className="mt-2 grid gap-1 text-xs">
                    <p><span className="text-green-600">reply</span><span className="text-green-800">: </span><span className="text-green-300">"Claro, nuestro plan Pro..."</span></p>
                    <p><span className="text-green-600">lead_score</span><span className="text-green-800">: </span><span className="text-green-400">87</span></p>
                    <p><span className="text-green-600">intent</span><span className="text-green-800">: </span><span className="text-green-300">"purchase_intent"</span></p>
                    <p><span className="text-green-600">next_step</span><span className="text-green-800">: </span><span className="text-green-300">"schedule_demo"</span></p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ── Pain ── */}
      <section className="border-t border-green-900/30 py-24">
        <div className="mx-auto max-w-4xl px-6 text-center lg:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-green-400">El problema</p>
          <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            Cada mensaje sin respuesta es una oportunidad perdida
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-green-200/50">
            Tu equipo no puede estar disponible siempre. Construir una integracion de IA desde cero
            toma meses. Agent Desk resuelve ambas cosas en minutos.
          </p>
        </div>

        <div className="mx-auto mt-16 grid max-w-5xl gap-5 px-6 sm:grid-cols-3 lg:px-10">
          {[
            {
              stat: '73%',
              text: 'de leads inbound no reciben respuesta en la primera hora',
            },
            {
              stat: '4–6 meses',
              text: 'tarda un equipo en construir una integracion de IA desde cero',
            },
            {
              stat: '40%',
              text: 'del tiempo de soporte se va en responder las mismas preguntas',
            },
          ].map((item) => (
            <div
              key={item.stat}
              className="rounded-xl border border-green-900/40 bg-[#0a1208] p-7 text-center"
            >
              <p className="text-4xl font-black text-green-400">{item.stat}</p>
              <p className="mt-3 text-sm leading-relaxed text-green-200/50">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Use cases ── */}
      <section className="border-t border-green-900/30 bg-[#0a1209] py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="mb-14">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-green-400">Para qué sirve</p>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl">
              Un agente para cada rol de tu negocio
            </h2>
            <p className="mt-3 max-w-xl text-green-200/50">
              Configura el comportamiento exacto que necesitas. El mismo motor, distintos roles.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            {useCases.map((uc) => (
              <UseCaseCard key={uc.num} {...uc} />
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="border-t border-green-900/30 py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="mb-16 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-green-400">Como funciona</p>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl">
              De cero a API en tres pasos
            </h2>
          </div>

          <div className="grid gap-8 sm:grid-cols-3">
            {steps.map((step, i) => (
              <div key={step.num} className="relative">
                {/* Connector line */}
                {i < steps.length - 1 ? (
                  <span className="absolute top-6 left-full hidden w-full -translate-x-1/2 border-t border-dashed border-green-900/50 sm:block" />
                ) : null}

                <div className="relative z-10 rounded-xl border border-green-900/50 bg-[#0d1a10] p-8">
                  <span className="mb-5 inline-block text-xs font-bold uppercase tracking-[0.3em] text-green-600">
                    {step.num}
                  </span>
                  <step.icon className="mb-4 h-6 w-6 text-green-400" strokeWidth={1.5} />
                  <h3 className="text-xl font-bold text-white">{step.title}</h3>
                  <div className="mt-2 mb-4 h-px w-8 bg-green-500" />
                  <p className="text-sm leading-relaxed text-green-200/50">{step.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Benefits ── */}
      <section className="border-t border-green-900/30 bg-[#0a1209] py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="mb-14">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-green-400">Por que Agent Desk</p>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl">
              Todo lo que necesitas para operar un agente real
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((b) => (
              <div key={b.title} className="rounded-xl border border-green-900/40 bg-[#0d1a10] p-7">
                <b.icon className="mb-5 h-6 w-6 text-green-400" strokeWidth={1.5} />
                <h3 className="font-bold text-white">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-green-200/45">{b.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="border-t border-green-900/30 py-28">
        <div className="mx-auto max-w-3xl px-6 text-center lg:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-green-400">Empieza hoy</p>
          <h2 className="mt-4 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
            Tu primer agente funcionando en menos de 10 minutos
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg text-green-200/50">
            Sin codigo, sin infraestructura, sin meses de desarrollo.
            Configura, prueba e integra desde el mismo lugar.
          </p>
          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Link
              className="inline-flex items-center gap-3 rounded-2xl border border-green-400/50 bg-green-500/18 px-12 py-4 font-bold text-green-200 backdrop-blur-md transition-all hover:border-green-400/80 hover:bg-green-500/30 hover:text-white"
              to="/login"
            >
              Crear agente gratis <span aria-hidden>→</span>
            </Link>
            <Link
              className="inline-flex items-center rounded-2xl border border-white/12 bg-white/5 px-10 py-4 font-semibold text-green-300/70 backdrop-blur-md transition-all hover:border-white/20 hover:bg-white/10 hover:text-green-200"
              to="/login"
            >
              Ver demo
            </Link>
          </div>
        </div>
      </section>

    </main>
  )
}

/* ─── Components ────────────────────────────────────────── */

function UseCaseCard({
  icon: Icon,
  title,
  text,
  num,
}: {
  icon: React.ElementType
  title: string
  text: string
  num: string
}) {
  return (
    <BorderGlow
      backgroundColor="#0d1a10"
      glowColor="142 69 45"
      colors={['#22c55e', '#4ade80', '#15803d']}
      borderRadius={12}
      glowRadius={32}
      glowIntensity={1.3}
      edgeSensitivity={18}
      coneSpread={22}
      fillOpacity={0.3}
    >
      <div className="relative p-8">
        <span
          className="pointer-events-none absolute -bottom-4 -right-2 select-none font-black leading-none text-green-900/35"
          style={{ fontSize: '9rem' }}
        >
          {num}
        </span>
        <Icon className="mb-7 h-7 w-7 text-green-400" strokeWidth={1.5} />
        <h3 className="text-xl font-bold text-white">{title}</h3>
        <div className="mt-3 mb-5 h-px w-10 bg-green-500" />
        <p className="relative z-10 text-base leading-relaxed text-green-200/50">{text}</p>
      </div>
    </BorderGlow>
  )
}
