import { supabase, supabaseUrl, supabasePublicKey } from './supabase'

export async function setupNotionDatabases(agentId: string): Promise<{ errors?: string[] }> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return {}

  const res = await fetch(`${supabaseUrl}/functions/v1/setup-notion-databases`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      apikey: supabasePublicKey ?? '',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ agent_id: agentId }),
  })

  const data = await res.json() as { errors?: string[] }
  return data
}
