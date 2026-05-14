import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.105.4'

type TelegramUpdate = {
  update_id: number
  message?: {
    message_id: number
    from?: { id: number; first_name?: string; last_name?: string; username?: string }
    chat: { id: number; type: string }
    text?: string
  }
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
  telegram_token: string
  telegram_active: boolean
  agent_type: 'conversational' | 'social_media'
  notion_api_key: string | null
  notion_appointments_enabled: boolean
  notion_appointments_db_id: string | null
  notion_notes_enabled: boolean
  notion_notes_db_id: string | null
  request_count: number
}

type ConversationMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  channel: string
  created_at: string
  metadata?: Record<string, unknown>
}

type AgentResponse = {
  reply: string
  lead_score: number
  intent: string
  next_step: string
  recommended_action: string
}

const responseSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['reply', 'lead_score', 'intent', 'next_step', 'recommended_action'],
  properties: {
    reply: { type: 'string' },
    lead_score: { type: 'integer', minimum: 0, maximum: 100 },
    intent: { type: 'string' },
    next_step: { type: 'string' },
    recommended_action: { type: 'string' },
  },
}

function buildSystemPrompt(agent: Agent): string {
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
    `Formato esperado: ${agent.expected_output_format}`,
    'Responde siempre en JSON siguiendo exactamente el esquema solicitado.',
    'Si el usuario pregunta algo fuera del alcance, responde con ayuda breve y reconduce al objetivo.',
  ].join('\n\n')
}

function buildUserMessage(text: string, fromName: string, history: ConversationMessage[]): string {
  const historyText = history
    .slice(-12)
    .map((m) => `${m.role === 'user' ? fromName : 'Agente'}: ${m.content}`)
    .join('\n')

  return [
    `Mensaje actual: ${text}`,
    `Nombre: ${fromName}`,
    `Canal: telegram`,
    historyText ? `Historial reciente:\n${historyText}` : 'No hay historial previo.',
  ].join('\n\n')
}

async function detectAndSaveAppointment(args: {
  agent: Agent
  groqKey: string
  groqModel: string
  previousMessages: ConversationMessage[]
  userMessage: string
  agentReply: string
}) {
  const { agent } = args
  if (!agent.notion_appointments_enabled || !agent.notion_api_key || !agent.notion_appointments_db_id) return

  try {
    const history = args.previousMessages
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Cliente' : 'Agente'}: ${m.content}`)
      .join('\n')
    const context = [history, `Cliente: ${args.userMessage}`, `Agente: ${args.agentReply}`]
      .filter(Boolean).join('\n')

    const detectRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${args.groqKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: args.groqModel,
        messages: [
          {
            role: 'system',
            content: `Analiza la conversación y determina si se ha confirmado o acordado una cita, reserva, visita o cualquier tipo de encuentro. Responde SIEMPRE en JSON válido.

Si SÍ hay una cita confirmada o acordada, devuelve este JSON:
{"is_appointment": true, "name": "nombre del cliente", "phone": "teléfono o vacío", "date": "YYYY-MM-DD o vacío", "time": "HH:MM o vacío", "service": "tipo de servicio o vacío", "notes": "notas adicionales o vacío"}

Si NO hay cita confirmada (solo consultas, preguntas, información general), devuelve este JSON:
{"is_appointment": false}`,
          },
          { role: 'user', content: context },
        ],
        response_format: { type: 'json_object' },
        temperature: 0,
        max_tokens: 250,
      }),
    })

    const detectData = await detectRes.json()
    if (!detectRes.ok || !detectData.choices?.[0]?.message?.content) {
      console.error('[notion-appointments] Groq failed:', JSON.stringify(detectData))
      return
    }
    const result = JSON.parse(detectData.choices[0].message.content) as {
      is_appointment: boolean
      name?: string; phone?: string; date?: string; time?: string; service?: string; notes?: string
    }

    if (!result.is_appointment) return

    const richText = (v?: string) => [{ text: { content: v ?? '' } }]
    const properties: Record<string, unknown> = {
      Nombre:   { title: richText(result.name || 'Sin nombre') },
      Teléfono: { rich_text: richText(result.phone) },
      Hora:     { rich_text: richText(result.time) },
      Servicio: { rich_text: richText(result.service) },
      Notas:    { rich_text: richText(result.notes) },
      Agente:   { rich_text: richText(agent.name) },
      Canal:    { select: { name: 'Telegram' } },
      Estado:   { select: { name: 'Pendiente' } },
    }
    if (result.date) properties['Fecha'] = { date: { start: result.date } }

    const notionRes = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${agent.notion_api_key}`,
        'Content-Type': 'application/json',
        'Notion-Version': '2022-06-28',
      },
      body: JSON.stringify({ parent: { database_id: agent.notion_appointments_db_id }, properties }),
    })

    if (!notionRes.ok) console.error('[notion-appointments] API error:', await notionRes.json())
    else console.log('[notion-appointments] Saved successfully')
  } catch (err) {
    console.error('[notion-appointments] Failed:', err)
  }
}

async function detectAndSaveNote(args: {
  agent: Agent
  groqKey: string
  groqModel: string
  previousMessages: ConversationMessage[]
  userMessage: string
  agentReply: string
}) {
  const { agent } = args
  if (!agent.notion_notes_enabled || !agent.notion_api_key || !agent.notion_notes_db_id) return

  try {
    const history = args.previousMessages
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'Cliente' : 'Agente'}: ${m.content}`)
      .join('\n')
    const context = [history, `Cliente: ${args.userMessage}`, `Agente: ${args.agentReply}`]
      .filter(Boolean).join('\n')

    const detectRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${args.groqKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: args.groqModel,
        messages: [
          {
            role: 'system',
            content: `Analiza la conversación y determina si el cliente o el agente ha indicado que algo debe anotarse o guardarse (frases como "anota que", "guarda que", "recuerda que", "nota importante", "para tus registros", "apunta esto"). Responde SIEMPRE en JSON válido.

Si SÍ hay algo que anotar, devuelve: {"is_note": true, "title": "título corto de la nota", "content": "contenido completo de la nota"}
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
    if (!detectRes.ok || !detectData.choices?.[0]?.message?.content) {
      console.error('[notion-notes] Groq failed:', JSON.stringify(detectData))
      return
    }
    const result = JSON.parse(detectData.choices[0].message.content) as {
      is_note: boolean; title?: string; content?: string
    }

    if (!result.is_note) return

    const richText = (v?: string) => [{ text: { content: v ?? '' } }]
    const notionRes = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${agent.notion_api_key}`,
        'Content-Type': 'application/json',
        'Notion-Version': '2022-06-28',
      },
      body: JSON.stringify({
        parent: { database_id: agent.notion_notes_db_id },
        properties: {
          Título:    { title: richText(result.title || 'Nota sin título') },
          Contenido: { rich_text: richText(result.content) },
          Agente:    { rich_text: richText(agent.name) },
          Canal:     { select: { name: 'Telegram' } },
          Fecha:     { date: { start: new Date().toISOString().split('T')[0] } },
        },
      }),
    })

    if (!notionRes.ok) console.error('[notion-notes] API error:', await notionRes.json())
    else console.log('[notion-notes] Saved successfully')
  } catch (err) {
    console.error('[notion-notes] Failed:', err)
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('OK', { status: 200 })

  try {
    const url = new URL(req.url)
    const agentId = url.searchParams.get('agent_id')
    if (!agentId) return new Response('Missing agent_id', { status: 400 })

    const update = (await req.json()) as TelegramUpdate
    const msg = update.message
    if (!msg?.text) return new Response('OK', { status: 200 })

    const chatId = msg.chat.id
    const userText = msg.text.trim()
    const fromName =
      [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(' ') || 'Usuario'


    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const groqKey = Deno.env.get('GROQ_API_KEY')!
    const groqModel = Deno.env.get('GROQ_MODEL') || 'llama-3.3-70b-versatile'

    const db = createClient(supabaseUrl, serviceKey)

    // Load agent
    const { data: agent, error: agentErr } = await db
      .from('agents')
      .select(
        'id,user_id,name,role,objective,tone,company_description,product_or_service,ideal_customer,instructions,restrictions,expected_output_format,telegram_token,telegram_active,agent_type,request_count,notion_api_key,notion_appointments_enabled,notion_appointments_db_id,notion_notes_enabled,notion_notes_db_id',
      )
      .eq('id', agentId)
      .single<Agent>()

    if (agentErr || !agent || !agent.telegram_active) {
      console.warn('Agent not found or inactive:', agentErr?.message)
      return new Response('OK', { status: 200 })
    }

    // /nuevo /new /reset /start → borra historial y empieza conversación limpia
    const resetCommands = ['/nuevo', '/new', '/reset', '/start']
    if (resetCommands.includes(userText.toLowerCase())) {
      await db
        .from('agent_conversations')
        .delete()
        .eq('agent_id', agentId)
        .eq('external_user_id', String(chatId))
      await fetch(`https://api.telegram.org/bot${agent.telegram_token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: `Conversación reiniciada. Hola ${fromName}, ¿en qué puedo ayudarte?`,
        }),
      })
      return new Response('OK', { status: 200 })
    }

    // ── Social media agent: generate post ───────────────────────
    if (agent.agent_type === 'social_media') {
      await fetch(`https://api.telegram.org/bot${agent.telegram_token}/sendChatAction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, action: 'upload_photo' }),
      })

      const postPrompt = `Create an Instagram post for this brand and return ONLY a JSON object, no other text.

Brand: ${agent.company_description}
Tone: ${agent.tone}
Products/services: ${agent.product_or_service}
Audience: ${agent.ideal_customer}
Guidelines: ${agent.instructions}
Restrictions: ${agent.restrictions}
Topic: ${userText}

Return this JSON exactly:
{
  "caption": "post text with emojis",
  "hashtags": ["hashtag1", "hashtag2"],
  "image_prompt": "short English visual description for AI image (max 30 words, no text/logos)"
}`

      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${groqKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: postPrompt }],
          temperature: 0.8,
          max_tokens: 700,
        }),
      })

      const groqData = await groqRes.json()
      const raw: string = groqData.choices?.[0]?.message?.content ?? ''
      const jsonMatch = raw.match(/\{[\s\S]*\}/)

      let caption = 'Post generado por tu agente de redes sociales.'
      let hashtags: string[] = []
      let imagePrompt = userText

      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[0]) as { caption?: string; hashtags?: string[]; image_prompt?: string }
          caption = parsed.caption ?? caption
          hashtags = Array.isArray(parsed.hashtags) ? parsed.hashtags : []
          imagePrompt = parsed.image_prompt ?? imagePrompt
        } catch { /* use defaults */ }
      }

      const fullCaption = hashtags.length
        ? `${caption}\n\n${hashtags.map((h) => `#${h}`).join(' ')}`
        : caption

      const seed = Math.floor(Math.random() * 1_000_000)
      const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(imagePrompt)}?width=1024&height=1024&nologo=true&seed=${seed}&model=flux`

      // Try sendPhoto first; fall back to text if image URL fails
      const photoRes = await fetch(`https://api.telegram.org/bot${agent.telegram_token}/sendPhoto`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          photo: imageUrl,
          caption: fullCaption.slice(0, 1024),
        }),
      })

      if (!photoRes.ok) {
        await fetch(`https://api.telegram.org/bot${agent.telegram_token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: chatId, text: fullCaption }),
        })
      }

      return new Response('OK', { status: 200 })
    }

    // ── Conversational agent ─────────────────────────────────────
    // Load or create conversation for this chat_id
    const externalId = String(chatId)
    const { data: existingConv } = await db
      .from('agent_conversations')
      .select('id, conversation')
      .eq('agent_id', agentId)
      .eq('external_user_id', externalId)
      .maybeSingle()

    const previousMessages: ConversationMessage[] = Array.isArray(existingConv?.conversation)
      ? (existingConv.conversation as ConversationMessage[])
      : []

    // Call Groq with history
    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${groqKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: groqModel,
        messages: [
          { role: 'system', content: buildSystemPrompt(agent) },
          { role: 'user', content: buildUserMessage(userText, fromName, previousMessages) },
        ],
        response_format: {
          type: 'json_schema',
          json_schema: { name: 'agent_response', strict: true, schema: responseSchema },
        },
        temperature: 0.3,
        max_tokens: 800,
      }),
    })

    const groqData = await groqRes.json()

    let result: AgentResponse
    try {
      result = JSON.parse(groqData.choices[0].message.content) as AgentResponse
    } catch {
      result = {
        reply: groqData.choices[0]?.message?.content ?? '...',
        lead_score: 0,
        intent: '',
        next_step: '',
        recommended_action: '',
      }
    }

    // Persist conversation
    const now = new Date().toISOString()
    const nextMessages: ConversationMessage[] = [
      ...previousMessages,
      {
        id: crypto.randomUUID(),
        role: 'user',
        content: userText,
        channel: 'telegram',
        created_at: now,
        metadata: { from_name: fromName, telegram_chat_id: chatId },
      },
      {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: result.reply,
        channel: 'telegram',
        created_at: now,
        metadata: {
          lead_score: result.lead_score,
          intent: result.intent,
          next_step: result.next_step,
          recommended_action: result.recommended_action,
        },
      },
    ]

    if (existingConv?.id) {
      await db
        .from('agent_conversations')
        .update({ conversation: nextMessages, last_message_at: now, updated_at: now })
        .eq('id', existingConv.id)
    } else {
      await db.from('agent_conversations').insert({
        agent_id: agentId,
        user_id: agent.user_id,
        external_user_id: externalId,
        title: `Telegram: ${fromName}`,
        conversation: nextMessages,
        metadata: { channel: 'telegram', telegram_chat_id: chatId },
        status: 'open',
        last_message_at: now,
      })
    }

    // Log
    await db.from('agent_logs').insert({
      agent_id: agentId,
      user_id: agent.user_id,
      input_message: userText,
      output_reply: result.reply,
      lead_score: result.lead_score,
      intent: result.intent,
      next_step: result.next_step,
      status: 'success',
    })

    // Update agent stats
    await db
      .from('agents')
      .update({ last_execution_at: now, request_count: agent.request_count + 1, updated_at: now })
      .eq('id', agentId)

    // Reply on Telegram first (user gets response immediately)
    await fetch(`https://api.telegram.org/bot${agent.telegram_token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: result.reply }),
    })

    // Notion integrations — must await before returning (fire-and-forget gets killed by runtime)
    await Promise.all([
      detectAndSaveAppointment({ agent, groqKey, groqModel, previousMessages: nextMessages, userMessage: userText, agentReply: result.reply }),
      detectAndSaveNote({ agent, groqKey, groqModel, previousMessages: nextMessages, userMessage: userText, agentReply: result.reply }),
    ])

    return new Response('OK', { status: 200 })
  } catch (err) {
    console.error('telegram-webhook error:', err)
    return new Response('OK', { status: 200 })
  }
})
