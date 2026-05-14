import { supabase, supabaseUrl, supabasePublicKey } from './supabase'
import type { AgentFormState } from '../types/agent'

type GenerateBrief = {
  company_brief: string
  service_brief: string
  agent_goal: string
}

export async function generateAgentFields(brief: GenerateBrief): Promise<AgentFormState> {
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    throw new Error('No autenticado')
  }

  const response = await fetch(`${supabaseUrl}/functions/v1/generate-agent`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
      apikey: supabasePublicKey ?? '',
    },
    body: JSON.stringify(brief),
  })

  if (!response.ok) {
    const error = (await response.json()) as { error?: string }
    throw new Error(error.error ?? 'Error generando campos del agente')
  }

  return response.json() as Promise<AgentFormState>
}
