import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.105.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type Agent = {
  id: string
  name: string
  user_id: string
  notion_api_key: string | null
  notion_appointments_enabled: boolean
  notion_appointments_page_id: string | null
  notion_appointments_db_id: string | null
  notion_notes_enabled: boolean
  notion_notes_page_id: string | null
  notion_notes_db_id: string | null
}

function extractPageId(input: string): string {
  // Strip query params and fragment, then extract the 32-char hex ID
  const withoutQuery = input.split('?')[0].split('#')[0].trim()
  const noDashes = withoutQuery.replace(/-/g, '')
  const match = noDashes.match(/[a-f0-9]{32}$/i)
  return match ? match[0] : noDashes
}

async function createNotionDatabase(
  apiKey: string,
  pageId: string,
  type: 'appointments' | 'notes',
  agentName: string,
): Promise<{ id?: string; error?: string }> {
  const cleanPageId = extractPageId(pageId)

  const properties = type === 'appointments'
    ? {
        Nombre:   { title: {} },
        Teléfono: { rich_text: {} },
        Fecha:    { date: {} },
        Hora:     { rich_text: {} },
        Servicio: { rich_text: {} },
        Notas:    { rich_text: {} },
        Agente:   { rich_text: {} },
        Canal:    { select: { options: [{ name: 'Telegram', color: 'blue' }, { name: 'Web', color: 'green' }, { name: 'API', color: 'gray' }] } },
        Estado:   { select: { options: [{ name: 'Pendiente', color: 'yellow' }, { name: 'Confirmada', color: 'green' }, { name: 'Cancelada', color: 'red' }] } },
      }
    : {
        Título:    { title: {} },
        Contenido: { rich_text: {} },
        Agente:    { rich_text: {} },
        Canal:     { select: { options: [{ name: 'Telegram', color: 'blue' }, { name: 'Web', color: 'green' }] } },
        Fecha:     { date: {} },
      }

  const title = type === 'appointments' ? `Citas — ${agentName}` : `Notas — ${agentName}`

  const res = await fetch('https://api.notion.com/v1/databases', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Notion-Version': '2022-06-28',
    },
    body: JSON.stringify({
      parent: { page_id: cleanPageId },
      title: [{ type: 'text', text: { content: title } }],
      properties,
    }),
  })

  if (!res.ok) {
    const data = await res.json() as { message?: string }
    return { error: data.message ?? 'Error creando base de datos en Notion' }
  }

  const data = await res.json() as { id: string }
  return { id: data.id }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'Unauthorized' }, 401)

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: { user } } = await userClient.auth.getUser()
    if (!user) return json({ error: 'Unauthorized' }, 401)

    const { agent_id } = await req.json() as { agent_id: string }
    if (!agent_id) return json({ error: 'Falta agent_id' }, 400)

    const db = createClient(supabaseUrl, serviceKey)

    const { data: agent } = await db
      .from('agents')
      .select('id,name,user_id,notion_api_key,notion_appointments_enabled,notion_appointments_page_id,notion_appointments_db_id,notion_notes_enabled,notion_notes_page_id,notion_notes_db_id')
      .eq('id', agent_id)
      .eq('user_id', user.id)
      .single<Agent>()

    if (!agent) return json({ error: 'Agente no encontrado' }, 404)

    console.log('[setup-notion] agent loaded:', {
      id: agent.id,
      has_api_key: !!agent.notion_api_key,
      appointments_enabled: agent.notion_appointments_enabled,
      appointments_page_id: agent.notion_appointments_page_id,
      appointments_db_id: agent.notion_appointments_db_id,
      notes_enabled: agent.notion_notes_enabled,
      notes_page_id: agent.notion_notes_page_id,
      notes_db_id: agent.notion_notes_db_id,
    })

    if (!agent.notion_api_key) {
      console.log('[setup-notion] early exit: no API key')
      return json({ success: true, reason: 'no_api_key' })
    }

    const updates: Record<string, string | null> = {}
    const errors: string[] = []

    if (agent.notion_appointments_enabled && agent.notion_appointments_page_id) {
      if (agent.notion_appointments_db_id == null) {
        console.log('[setup-notion] creating appointments DB in page:', agent.notion_appointments_page_id)
        const result = await createNotionDatabase(agent.notion_api_key, agent.notion_appointments_page_id, 'appointments', agent.name)
        console.log('[setup-notion] appointments result:', result)
        if (result.id) updates.notion_appointments_db_id = result.id
        else errors.push(`Citas: ${result.error}`)
      } else {
        console.log('[setup-notion] appointments DB already exists:', agent.notion_appointments_db_id)
      }
    } else {
      console.log('[setup-notion] skip appointments — enabled:', agent.notion_appointments_enabled, 'page_id:', agent.notion_appointments_page_id)
    }

    if (agent.notion_notes_enabled && agent.notion_notes_page_id) {
      if (agent.notion_notes_db_id == null) {
        console.log('[setup-notion] creating notes DB in page:', agent.notion_notes_page_id)
        const result = await createNotionDatabase(agent.notion_api_key, agent.notion_notes_page_id, 'notes', agent.name)
        console.log('[setup-notion] notes result:', result)
        if (result.id) updates.notion_notes_db_id = result.id
        else errors.push(`Notas: ${result.error}`)
      } else {
        console.log('[setup-notion] notes DB already exists:', agent.notion_notes_db_id)
      }
    } else {
      console.log('[setup-notion] skip notes — enabled:', agent.notion_notes_enabled, 'page_id:', agent.notion_notes_page_id)
    }

    if (Object.keys(updates).length > 0) {
      const { error: updateErr } = await db.from('agents').update(updates).eq('id', agent_id)
      console.log('[setup-notion] DB update result:', updateErr ?? 'ok')
    }

    return json({ success: true, updates, errors: errors.length > 0 ? errors : undefined })
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Error interno' }, 500)
  }
})
