import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.105.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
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

    // Verify ownership
    const { data: agent } = await db
      .from('agents')
      .select('id')
      .eq('id', agent_id)
      .eq('user_id', user.id)
      .single()

    if (!agent) return json({ error: 'Agente no encontrado' }, 404)

    // Delete dependent records first (service role bypasses RLS)
    await db.from('agent_conversations').delete().eq('agent_id', agent_id)
    await db.from('agent_logs').delete().eq('agent_id', agent_id)

    const { error } = await db.from('agents').delete().eq('id', agent_id).eq('user_id', user.id)
    if (error) return json({ error: error.message }, 500)

    return json({ success: true })
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Error interno' }, 500)
  }
})
