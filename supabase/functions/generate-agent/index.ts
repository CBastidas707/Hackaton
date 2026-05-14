const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type GenerateAgentBody = {
  company_brief: string
  service_brief: string
  agent_goal: string
}

type AgentFields = {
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
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const body = (await req.json()) as GenerateAgentBody
    const { company_brief, service_brief, agent_goal } = body

    if (!company_brief?.trim() || !service_brief?.trim() || !agent_goal?.trim()) {
      return new Response(JSON.stringify({ error: 'Faltan campos requeridos' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const groqApiKey = Deno.env.get('GROQ_API_KEY')
    if (!groqApiKey) {
      return new Response(JSON.stringify({ error: 'GROQ_API_KEY not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const groqModel = Deno.env.get('GROQ_MODEL') || 'llama-3.3-70b-versatile'

    const systemPrompt =
      'Eres un experto en configuración de agentes de IA para empresas. Dado un brief de negocio, genera una configuración completa, detallada y profesional para un agente de IA. Responde ÚNICAMENTE con un objeto JSON válido con los campos exactos indicados. Sin markdown, sin explicaciones.'

    const userPrompt = `Genera una configuración completa de agente IA para el siguiente negocio:

Empresa: ${company_brief}
Producto/Servicio: ${service_brief}
Objetivo del agente: ${agent_goal}

Devuelve un JSON con exactamente estos campos (valores en español, detallados y profesionales):

{
  "name": "Nombre llamativo para el agente (ej: 'Clara Ventas', 'Max Soporte')",
  "role": "Rol específico del agente (ej: 'SDR para leads inbound')",
  "objective": "Objetivo detallado: qué debe lograr el agente (2-3 oraciones)",
  "tone": "Tono de comunicación (ej: 'Profesional, empático y orientado a resolver')",
  "company_description": "Descripción detallada de la empresa basada en el brief (2-3 oraciones)",
  "product_or_service": "Descripción detallada de lo que ofrece el negocio (2-3 oraciones)",
  "ideal_customer": "Perfil del cliente ideal para este negocio (2-3 oraciones)",
  "instructions": "Reglas de comportamiento y pasos principales del agente (5-7 pasos numerados)",
  "restrictions": "Qué NO debe decir, prometer ni hacer el agente (3-5 puntos)",
  "expected_output_format": "JSON con campos: reply, lead_score (0-100), intent, next_step, recommended_action"
}`

    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${groqApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: groqModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.7,
        max_tokens: 2000,
      }),
    })

    if (!groqResponse.ok) {
      const errText = await groqResponse.text()
      throw new Error(`Groq API error: ${errText}`)
    }

    const groqData = await groqResponse.json()
    const content = groqData.choices[0].message.content as string
    const agentFields = JSON.parse(content) as AgentFields

    return new Response(JSON.stringify(agentFields), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Error interno' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )
  }
})
