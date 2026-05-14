import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.105.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type Agent = {
  id: string
  user_id: string
  name: string
  role: string
  objective: string
  tone: string
  company_description: string
  product_or_service: string
  ideal_customer: string
  instructions: string
  restrictions: string
  expected_output_format: string
  request_count: number
  notion_api_key: string | null
  notion_appointments_enabled: boolean
  notion_appointments_db_id: string | null
  notion_notes_enabled: boolean
  notion_notes_db_id: string | null
}

type RunAgentBody = {
  agent_id?: string
  message?: string
  lead_name?: string
  lead_company?: string
  channel?: string
  conversation_id?: string
  external_user_id?: string
}

type AgentResponse = {
  reply: string
  lead_score: number
  intent: string
  next_step: string
  recommended_action: string
}

type ConversationMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  channel?: string
  created_at: string
  metadata?: Record<string, unknown>
}

const responseSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['reply', 'lead_score', 'intent', 'next_step', 'recommended_action'],
  properties: {
    reply: {
      type: 'string',
      description: 'Respuesta final para enviar al usuario.',
    },
    lead_score: {
      type: 'integer',
      minimum: 0,
      maximum: 100,
      description: 'Score comercial del lead de 0 a 100.',
    },
    intent: {
      type: 'string',
      description: 'Intencion principal detectada en el mensaje.',
    },
    next_step: {
      type: 'string',
      description: 'Siguiente paso recomendado dentro de la conversacion.',
    },
    recommended_action: {
      type: 'string',
      description: 'Accion recomendada para el negocio o sistema externo.',
    },
  },
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  try {
    const body = (await request.json()) as RunAgentBody
    const agentId = body.agent_id?.trim()
    const message = body.message?.trim()

    if (!agentId || !message) {
      return jsonResponse({ error: 'agent_id and message are required' }, 400)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const groqApiKey = Deno.env.get('GROQ_API_KEY')
    const groqModel = Deno.env.get('GROQ_MODEL') ?? 'openai/gpt-oss-120b'
    const authorization = request.headers.get('Authorization')

    if (!supabaseUrl || !supabaseAnonKey) {
      return jsonResponse({ error: 'Missing Supabase function environment variables' }, 500)
    }

    if (!groqApiKey) {
      return jsonResponse({ error: 'Missing GROQ_API_KEY secret' }, 500)
    }

    if (!authorization) {
      return jsonResponse({ error: 'Missing Authorization header' }, 401)
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: { Authorization: authorization },
      },
    })

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return jsonResponse({ error: 'Invalid user session' }, 401)
    }

    const { data: agent, error: agentError } = await supabase
      .from('agents')
      .select(
        'id, user_id, name, role, objective, tone, company_description, product_or_service, ideal_customer, instructions, restrictions, expected_output_format, request_count, notion_api_key, notion_appointments_enabled, notion_appointments_db_id, notion_notes_enabled, notion_notes_db_id',
      )
      .eq('id', agentId)
      .single<Agent>()

    if (agentError || !agent) {
      return jsonResponse({ error: agentError?.message ?? 'Agent not found' }, 404)
    }

    const previousMessages = await loadConversationMessages(supabase, body.conversation_id, agentId)
    const modelResult = await callGroq(groqApiKey, groqModel, agent, body, previousMessages)
    const now = new Date().toISOString()

    const conversationId = await safeUpsertConversation({
      supabase,
      agent,
      body,
      userId: user.id,
      now,
      previousMessages,
      result: modelResult,
    })

    const logResult = await supabase.from('agent_logs').insert({
      agent_id: agent.id,
      user_id: user.id,
      input_message: message,
      output_reply: modelResult.reply,
      lead_score: modelResult.lead_score,
      intent: modelResult.intent,
      next_step: modelResult.next_step,
      recommended_action: modelResult.recommended_action,
      status: 'success',
    })

    if (logResult.error) {
      console.warn('Could not insert agent log:', logResult.error.message)
    }

    const updateResult = await supabase
      .from('agents')
      .update({
        last_execution_at: now,
        request_count: (agent.request_count ?? 0) + 1,
        updated_at: now,
      })
      .eq('id', agent.id)

    if (updateResult.error) {
      console.warn('Could not update agent stats:', updateResult.error.message)
    }

    // Notion integrations — must await (fire-and-forget gets killed by runtime)
    await Promise.all([
      detectAndSaveAppointment({ agent, groqApiKey, channel: body.channel ?? 'api', previousMessages, userMessage: message, agentReply: modelResult.reply }),
      detectAndSaveNote({ agent, groqApiKey, channel: body.channel ?? 'api', previousMessages, userMessage: message, agentReply: modelResult.reply }),
    ])

    return jsonResponse({ ...modelResult, conversation_id: conversationId })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected error'
    return jsonResponse({ error: message }, 500)
  }
})

async function callGroq(
  apiKey: string,
  model: string,
  agent: Agent,
  body: RunAgentBody,
  previousMessages: ConversationMessage[],
): Promise<AgentResponse> {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: 'system',
          content: buildInstructions(agent),
        },
        {
          role: 'user',
          content: buildUserMessage(body, previousMessages),
        },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'agent_response',
          strict: true,
          schema: responseSchema,
        },
      },
      temperature: 0.3,
    }),
  })

  const payload = await response.json()

  if (!response.ok) {
    throw new Error(payload.error?.message ?? 'Groq request failed')
  }

  const outputText = payload.choices?.[0]?.message?.content

  if (typeof outputText !== 'string') {
    throw new Error('Groq response did not include message content')
  }

  return JSON.parse(outputText) as AgentResponse
}

function buildInstructions(agent: Agent) {
  return [
    `Eres ${agent.name}, un agente de IA para atender usuarios.`,
    `Rol: ${agent.role}`,
    `Objetivo: ${agent.objective}`,
    `Tono: ${agent.tone}`,
    `Empresa: ${agent.company_description}`,
    `Producto o servicio: ${agent.product_or_service}`,
    `Cliente ideal: ${agent.ideal_customer}`,
    `Instrucciones: ${agent.instructions}`,
    `Restricciones: ${agent.restrictions}`,
    `Formato esperado por el negocio: ${agent.expected_output_format}`,
    'Responde siempre en JSON siguiendo exactamente el esquema solicitado.',
    'Si el usuario pregunta algo fuera del alcance, responde con ayuda breve y reconduce al objetivo del agente.',
  ].join('\n\n')
}

function buildUserMessage(body: RunAgentBody, previousMessages: ConversationMessage[]) {
  const conversationContext = previousMessages
    .slice(-12)
    .map((item) => `${item.role}: ${item.content}`)
    .join('\n')

  return [
    `Mensaje actual: ${body.message}`,
    `Nombre del lead: ${body.lead_name || 'No especificado'}`,
    `Empresa del lead: ${body.lead_company || 'No especificada'}`,
    `Canal: ${body.channel || 'api'}`,
    conversationContext ? `Historial reciente:\n${conversationContext}` : 'No hay historial previo.',
  ].join('\n\n')
}

async function loadConversationMessages(
  supabase: ReturnType<typeof createClient>,
  conversationId: string | undefined,
  agentId: string,
) {
  if (!conversationId) {
    return []
  }

  const { data } = await supabase
    .from('agent_conversations')
    .select('conversation')
    .eq('id', conversationId)
    .eq('agent_id', agentId)
    .maybeSingle()

  return Array.isArray(data?.conversation) ? (data.conversation as ConversationMessage[]) : []
}

async function safeUpsertConversation(args: {
  supabase: ReturnType<typeof createClient>
  agent: Agent
  body: RunAgentBody
  userId: string
  now: string
  previousMessages: ConversationMessage[]
  result: AgentResponse
}) {
  try {
    return await upsertConversation(args)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown conversation persistence error'
    console.warn('Could not persist conversation:', message)
    return null
  }
}

async function upsertConversation({
  supabase,
  agent,
  body,
  userId,
  now,
  previousMessages,
  result,
}: {
  supabase: ReturnType<typeof createClient>
  agent: Agent
  body: RunAgentBody
  userId: string
  now: string
  previousMessages: ConversationMessage[]
  result: AgentResponse
}) {
  const nextMessages: ConversationMessage[] = [
    ...previousMessages,
    {
      id: crypto.randomUUID(),
      role: 'user',
      content: body.message ?? '',
      channel: body.channel ?? 'api',
      created_at: now,
      metadata: {
        lead_name: body.lead_name ?? null,
        lead_company: body.lead_company ?? null,
      },
    },
    {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: result.reply,
      channel: body.channel ?? 'api',
      created_at: now,
      metadata: {
        lead_score: result.lead_score,
        intent: result.intent,
        next_step: result.next_step,
        recommended_action: result.recommended_action,
      },
    },
  ]

  if (body.conversation_id) {
    const { error } = await supabase
      .from('agent_conversations')
      .update({
        conversation: nextMessages,
        last_message_at: now,
        updated_at: now,
      })
      .eq('id', body.conversation_id)
      .eq('agent_id', agent.id)

    if (error) {
      throw new Error(error.message)
    }

    return body.conversation_id
  }

  const { data, error } = await supabase
    .from('agent_conversations')
    .insert({
      agent_id: agent.id,
      user_id: userId,
      external_user_id: body.external_user_id ?? body.lead_name ?? null,
      title: body.lead_name ? `Conversacion con ${body.lead_name}` : `Conversacion con ${agent.name}`,
      conversation: nextMessages,
      metadata: {
        channel: body.channel ?? 'api',
        lead_company: body.lead_company ?? null,
      },
      status: 'open',
      last_message_at: now,
    })
    .select('id')
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data.id as string
}

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  })
}

const GROQ_DETECT_MODEL = 'llama-3.3-70b-versatile'

async function detectAndSaveAppointment(args: {
  agent: Agent
  groqApiKey: string
  channel: string
  previousMessages: ConversationMessage[]
  userMessage: string
  agentReply: string
}) {
  const { agent } = args
  if (!agent.notion_appointments_enabled || !agent.notion_api_key || !agent.notion_appointments_db_id) return

  try {
    const history = args.previousMessages.slice(-8)
      .map((m) => `${m.role === 'user' ? 'Cliente' : 'Agente'}: ${m.content}`).join('\n')
    const context = [history, `Cliente: ${args.userMessage}`, `Agente: ${args.agentReply}`].filter(Boolean).join('\n')

    const detectRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${args.groqApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: GROQ_DETECT_MODEL,
        messages: [
          {
            role: 'system',
            content: `Analiza la conversación y determina si se ha confirmado o acordado una cita, reserva, visita o cualquier tipo de encuentro. Responde SIEMPRE en JSON válido.

Si SÍ hay una cita confirmada, devuelve: {"is_appointment": true, "name": "nombre del cliente", "phone": "teléfono o vacío", "date": "YYYY-MM-DD o vacío", "time": "HH:MM o vacío", "service": "tipo de servicio o vacío", "notes": "notas adicionales o vacío"}
Si NO, devuelve: {"is_appointment": false}`,
          },
          { role: 'user', content: context },
        ],
        response_format: { type: 'json_object' },
        temperature: 0,
        max_tokens: 250,
      }),
    })

    const detectData = await detectRes.json()
    if (!detectRes.ok || !detectData.choices?.[0]?.message?.content) return
    const result = JSON.parse(detectData.choices[0].message.content) as {
      is_appointment: boolean; name?: string; phone?: string; date?: string; time?: string; service?: string; notes?: string
    }
    if (!result.is_appointment) return

    const richText = (v?: string) => [{ text: { content: v ?? '' } }]
    const channelLabel = args.channel === 'telegram' ? 'Telegram' : args.channel === 'api' ? 'API' : 'Web'
    const properties: Record<string, unknown> = {
      Nombre:   { title: richText(result.name || 'Sin nombre') },
      Teléfono: { rich_text: richText(result.phone) },
      Hora:     { rich_text: richText(result.time) },
      Servicio: { rich_text: richText(result.service) },
      Notas:    { rich_text: richText(result.notes) },
      Agente:   { rich_text: richText(agent.name) },
      Canal:    { select: { name: channelLabel } },
      Estado:   { select: { name: 'Pendiente' } },
    }
    if (result.date) properties['Fecha'] = { date: { start: result.date } }

    const notionRes = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers: { Authorization: `Bearer ${agent.notion_api_key}`, 'Content-Type': 'application/json', 'Notion-Version': '2022-06-28' },
      body: JSON.stringify({ parent: { database_id: agent.notion_appointments_db_id }, properties }),
    })
    if (!notionRes.ok) console.error('[notion-appointments] error:', await notionRes.json())
    else console.log('[notion-appointments] saved')
  } catch (err) {
    console.error('[notion-appointments] failed:', err)
  }
}

async function detectAndSaveNote(args: {
  agent: Agent
  groqApiKey: string
  channel: string
  previousMessages: ConversationMessage[]
  userMessage: string
  agentReply: string
}) {
  const { agent } = args
  if (!agent.notion_notes_enabled || !agent.notion_api_key || !agent.notion_notes_db_id) return

  try {
    const history = args.previousMessages.slice(-6)
      .map((m) => `${m.role === 'user' ? 'Cliente' : 'Agente'}: ${m.content}`).join('\n')
    const context = [history, `Cliente: ${args.userMessage}`, `Agente: ${args.agentReply}`].filter(Boolean).join('\n')

    const detectRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${args.groqApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: GROQ_DETECT_MODEL,
        messages: [
          {
            role: 'system',
            content: `Analiza la conversación y determina si el cliente o el agente ha indicado que algo debe anotarse (frases como "anota que", "guarda que", "recuerda que", "nota importante", "para tus registros", "apunta esto"). Responde SIEMPRE en JSON válido.

Si SÍ hay algo que anotar, devuelve: {"is_note": true, "title": "título corto", "content": "contenido completo"}
Si NO, devuelve: {"is_note": false}`,
          },
          { role: 'user', content: context },
        ],
        response_format: { type: 'json_object' },
        temperature: 0,
        max_tokens: 300,
      }),
    })

    const detectData = await detectRes.json()
    if (!detectRes.ok || !detectData.choices?.[0]?.message?.content) return
    const result = JSON.parse(detectData.choices[0].message.content) as { is_note: boolean; title?: string; content?: string }
    if (!result.is_note) return

    const richText = (v?: string) => [{ text: { content: v ?? '' } }]
    const channelLabel = args.channel === 'telegram' ? 'Telegram' : 'Web'
    const notionRes = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers: { Authorization: `Bearer ${agent.notion_api_key}`, 'Content-Type': 'application/json', 'Notion-Version': '2022-06-28' },
      body: JSON.stringify({
        parent: { database_id: agent.notion_notes_db_id },
        properties: {
          Título:    { title: richText(result.title || 'Nota sin título') },
          Contenido: { rich_text: richText(result.content) },
          Agente:    { rich_text: richText(agent.name) },
          Canal:     { select: { name: channelLabel } },
          Fecha:     { date: { start: new Date().toISOString().split('T')[0] } },
        },
      }),
    })
    if (!notionRes.ok) console.error('[notion-notes] error:', await notionRes.json())
    else console.log('[notion-notes] saved')
  } catch (err) {
    console.error('[notion-notes] failed:', err)
  }
}
