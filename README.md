# Agent Desk

Plataforma SaaS para crear agentes de IA configurables que pueden ser usados desde sistemas externos via API.

## Stack

- React + TypeScript
- Vite
- Supabase

## Primeros pasos

Instala dependencias:

```bash
npm install
```

Crea el archivo `.env.local` usando `.env.example` como base:

```bash
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

En Supabase, abre el SQL Editor y ejecuta los scripts SQL necesarios para crear:

- `profiles`
- `agents`
- `agent_logs`
- `agent_conversations`
- politicas RLS para usuarios autenticados
- trigger para crear perfil al registrarse

## Edge Function `run-agent`

La funcion vive en `supabase/functions/run-agent/index.ts`. Lee la configuracion del agente, llama a Groq y devuelve:

- `reply`
- `lead_score`
- `intent`
- `next_step`
- `recommended_action`
- `conversation_id`

Configura los secrets en Supabase:

```bash
supabase secrets set GROQ_API_KEY=gsk_your_groq_key
supabase secrets set GROQ_MODEL=openai/gpt-oss-120b
```

Despliega la funcion:

```bash
supabase functions deploy run-agent
```

Levanta el proyecto:

```bash
npm run dev
```

## Rutas

- `/` landing publica
- `/login` inicio de sesion
- `/register` registro
- `/dashboard` listado de agentes
- `/agents/new` crear agente
- `/agents/:id` detalle y API docs
- `/agents/:id/playground` prueba contra la Edge Function `run-agent`
- `/agents/:id/logs` historial desde `agent_logs`
- `/settings` empresa, API Key y cerrar sesion

## Notas

La app usa Supabase Auth. Para crear agentes reales, primero debes registrarte o iniciar sesion.

El playground llama a `run-agent` y conserva `conversation_id` para ir acumulando el hilo en `agent_conversations.conversation`.
