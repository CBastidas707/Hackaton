import { supabase, supabaseUrl, supabasePublicKey } from './supabase'

export async function deleteAgent(agentId: string, _userId: string): Promise<{ error: { message: string } | null }> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return { error: { message: 'No autenticado' } }

  const res = await fetch(`${supabaseUrl}/functions/v1/delete-agent`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      apikey: supabasePublicKey ?? '',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ agent_id: agentId }),
  })

  const data = await res.json() as { error?: string; success?: boolean }
  if (!res.ok || data.error) return { error: { message: data.error ?? 'Error eliminando agente' } }
  return { error: null }
}
