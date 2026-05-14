import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.105.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type GeneratePostBody = {
  agent_id: string
  topic: string
  platform: string
}

type PostContent = {
  caption: string
  hashtags: string[]
  image_prompt: string
}

async function generateTextWithGroq(prompt: string, groqKey: string, model: string): Promise<PostContent> {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${groqKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.8,
      max_tokens: 900,
    }),
  })

  const data = await res.json()
  console.log('Groq response status:', res.status)
  console.log('Groq response keys:', Object.keys(data))
  if (!res.ok) {
    console.error('Groq error body:', JSON.stringify(data))
    throw new Error(data.error?.message ?? `Groq error ${res.status}`)
  }
  console.log('Groq choices:', JSON.stringify(data.choices?.map((c: {finish_reason?: string; message?: {content?: string}}) => ({ finish_reason: c.finish_reason, content_length: c.message?.content?.length }))))

  const raw: string = data.choices?.[0]?.message?.content ?? ''
  if (!raw) {
    console.error('Full Groq response:', JSON.stringify(data))
    throw new Error('Groq devolvió respuesta vacía')
  }

  // Extract JSON object from the response (handles markdown code blocks too)
  const match = raw.match(/\{[\s\S]*?\}(?=\s*$)/) ?? raw.match(/\{[\s\S]*\}/)
  if (!match) {
    console.error('Raw Groq response:', raw)
    throw new Error('No se encontró JSON en la respuesta')
  }

  return JSON.parse(match[0]) as PostContent
}

async function fetchImageAsBase64(prompt: string): Promise<string | null> {
  try {
    const seed = Math.floor(Math.random() * 1_000_000)
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1024&height=1024&nologo=true&seed=${seed}&model=flux`
    console.log('Fetching image from Pollinations:', url.slice(0, 100))
    const res = await fetch(url, {
      signal: AbortSignal.timeout(45_000),
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AgentDesk/1.0)' },
    })
    if (!res.ok) {
      console.error('Pollinations error:', res.status)
      return null
    }
    const contentType = res.headers.get('content-type') ?? 'image/jpeg'
    if (!contentType.startsWith('image/')) {
      console.error('Pollinations returned non-image:', contentType)
      return null
    }
    const buffer = await res.arrayBuffer()
    const bytes = new Uint8Array(buffer)
    let binary = ''
    const chunkSize = 8192
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
    }
    console.log('Image fetched successfully, size:', bytes.length)
    return `data:${contentType};base64,${btoa(binary)}`
  } catch (err) {
    console.error('Image fetch failed:', err)
    return null
  }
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
    const groqKey = Deno.env.get('GROQ_API_KEY')!
    const groqModel = 'llama-3.3-70b-versatile' // reasoning models return empty content

    const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: { user } } = await userClient.auth.getUser()
    if (!user) return json({ error: 'Unauthorized' }, 401)

    const db = createClient(supabaseUrl, serviceKey)
    const { agent_id, topic, platform } = (await req.json()) as GeneratePostBody
    if (!agent_id || !topic?.trim()) return json({ error: 'Faltan agent_id y/o topic' }, 400)

    const { data: agent, error: agentErr } = await db
      .from('agents')
      .select('name, company_description, tone, product_or_service, ideal_customer, instructions, restrictions')
      .eq('id', agent_id)
      .eq('user_id', user.id)
      .single()

    if (agentErr || !agent) return json({ error: 'Agente no encontrado' }, 404)

    const platformName = platform ?? 'Instagram'

    const prompt = `Create a ${platformName} social media post for this brand and return ONLY a JSON object, no other text.

Brand: ${agent.company_description}
Tone: ${agent.tone}
Products/services: ${agent.product_or_service}
Target audience: ${agent.ideal_customer}
Guidelines: ${agent.instructions}
Restrictions: ${agent.restrictions}
Topic: ${topic}

Return this JSON exactly:
{
  "caption": "post text with emojis that match the brand tone",
  "hashtags": ["hashtag1", "hashtag2", "hashtag3"],
  "image_prompt": "English visual description for AI image generation: subject, setting, lighting, photographic style, mood, colors. No text or logos."
}`

    const content = await generateTextWithGroq(prompt, groqKey, groqModel)

    // Fetch image server-side (avoids CORS in browser)
    const imageUrl = await fetchImageAsBase64(content.image_prompt ?? topic)

    return json({
      caption: content.caption ?? '',
      hashtags: Array.isArray(content.hashtags) ? content.hashtags : [],
      image_url: imageUrl,
      image_prompt: content.image_prompt ?? '',
    })
  } catch (err) {
    console.error('generate-post error:', err)
    return json({ error: err instanceof Error ? err.message : 'Error interno' }, 500)
  }
})
