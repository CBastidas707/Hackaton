import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.105.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const NOTION_VERSION = '2022-06-28'

type SetupBody = {
  api_key?: string
  parent_page_id?: string
  disconnect?: boolean
}

function notionHeaders(key: string) {
  return {
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    'Notion-Version': NOTION_VERSION,
  }
}

function parsePageId(input: string): string {
  // Handle full URLs: https://www.notion.so/Title-ID or https://notion.so/ws/ID
  const urlMatch = input.match(/([a-f0-9]{32})(?:[?#]|$)/i)
  if (urlMatch) return urlMatch[1]
  // Handle ID with dashes
  return input.replace(/-/g, '').trim()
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

    const db = createClient(supabaseUrl, serviceKey)
    const { api_key, parent_page_id, disconnect } = (await req.json()) as SetupBody

    // ── Disconnect ──────────────────────────────────────────────
    if (disconnect) {
      await db.from('profiles').update({ notion_api_key: null, notion_db_id: null }).eq('id', user.id)
      return json({ success: true, connected: false })
    }

    // ── Connect ─────────────────────────────────────────────────
    if (!api_key?.trim() || !parent_page_id?.trim()) {
      return json({ error: 'Faltan token y/o page ID' }, 400)
    }

    const pageId = parsePageId(parent_page_id)
    if (pageId.length < 32) return json({ error: 'Page ID inválido' }, 400)

    // 1. Verify token
    const meRes = await fetch('https://api.notion.com/v1/users/me', {
      headers: notionHeaders(api_key),
    })
    if (!meRes.ok) return json({ error: 'Token de Notion inválido.' }, 400)
    const meData = await meRes.json()
    const botName: string = meData.bot?.owner?.workspace_name ?? meData.name ?? 'Notion'

    // 2. Create "Agent Desk - Citas" database
    const createRes = await fetch('https://api.notion.com/v1/databases', {
      method: 'POST',
      headers: notionHeaders(api_key),
      body: JSON.stringify({
        parent: { type: 'page_id', page_id: pageId },
        title: [{ type: 'text', text: { content: 'Agent Desk - Citas' } }],
        properties: {
          Nombre:    { title: {} },
          Teléfono:  { rich_text: {} },
          Fecha:     { date: {} },
          Hora:      { rich_text: {} },
          Servicio:  { rich_text: {} },
          Notas:     { rich_text: {} },
          Agente:    { rich_text: {} },
          Canal:     {
            select: {
              options: [
                { name: 'Telegram', color: 'blue' },
                { name: 'Web',      color: 'green' },
                { name: 'API',      color: 'gray' },
              ],
            },
          },
          Estado: {
            select: {
              options: [
                { name: 'Confirmada', color: 'green' },
                { name: 'Pendiente',  color: 'yellow' },
                { name: 'Cancelada',  color: 'red' },
              ],
            },
          },
        },
      }),
    })

    const createData = await createRes.json()
    if (!createRes.ok) {
      return json({ error: createData.message ?? 'Error creando base de datos en Notion' }, 400)
    }

    const dbId: string = createData.id

    // 3. Save to profiles
    await db.from('profiles').upsert({
      id: user.id,
      notion_api_key: api_key,
      notion_db_id: dbId,
      updated_at: new Date().toISOString(),
    })

    return json({ success: true, connected: true, workspace: botName, db_id: dbId })
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Error interno' }, 500)
  }
})
