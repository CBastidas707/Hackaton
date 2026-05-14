import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.105.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type SetupBody = {
  agent_id: string
  token?: string
  disconnect?: boolean
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'Unauthorized' }, 401)

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    // Client with user JWT to verify ownership
    const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    })

    const {
      data: { user },
    } = await userClient.auth.getUser()
    if (!user) return json({ error: 'Unauthorized' }, 401)

    const { agent_id, token, disconnect } = (await req.json()) as SetupBody
    if (!agent_id) return json({ error: 'agent_id requerido' }, 400)

    // Service client for DB writes
    const serviceClient = createClient(supabaseUrl, supabaseServiceKey)

    // Verify ownership
    const { data: agent, error: agentError } = await serviceClient
      .from('agents')
      .select('id, telegram_token')
      .eq('id', agent_id)
      .eq('user_id', user.id)
      .single()

    if (agentError || !agent) return json({ error: 'Agente no encontrado' }, 404)

    // ── Disconnect ──────────────────────────────────────────────
    if (disconnect) {
      const existingToken = agent.telegram_token
      if (existingToken) {
        await fetch(`https://api.telegram.org/bot${existingToken}/deleteWebhook`, {
          method: 'POST',
        })
      }
      await serviceClient
        .from('agents')
        .update({ telegram_token: null, telegram_username: null, telegram_active: false })
        .eq('id', agent_id)

      return json({ success: true, active: false })
    }

    // ── Connect ─────────────────────────────────────────────────
    if (!token) return json({ error: 'token requerido' }, 400)

    // 1. Verify token with Telegram
    const getMeRes = await fetch(`https://api.telegram.org/bot${token}/getMe`)
    const getMeData = await getMeRes.json()
    if (!getMeRes.ok || !getMeData.ok) {
      return json({ error: 'Token inválido. Verifica que lo copiaste correctamente.' }, 400)
    }
    const botUsername: string = getMeData.result.username
    const botFirstName: string = getMeData.result.first_name

    // 2. Register webhook pointing to telegram-webhook?agent_id=...
    const webhookUrl = `${supabaseUrl}/functions/v1/telegram-webhook?agent_id=${agent_id}`
    const webhookRes = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: webhookUrl, allowed_updates: ['message'] }),
    })
    const webhookData = await webhookRes.json()
    if (!webhookRes.ok || !webhookData.ok) {
      return json({ error: 'Error registrando webhook: ' + (webhookData.description ?? '') }, 500)
    }

    // 3. Save to DB
    await serviceClient
      .from('agents')
      .update({ telegram_token: token, telegram_username: botUsername, telegram_active: true })
      .eq('id', agent_id)

    return json({ success: true, active: true, username: botUsername, first_name: botFirstName })
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Error interno' }, 500)
  }
})
