import { supabase, supabaseUrl, supabasePublicKey } from './supabase'

export type GeneratePostInput = {
  agent_id: string
  topic: string
  platform: string
}

export type GeneratePostResult = {
  caption: string
  hashtags: string[]
  image_url: string
  image_prompt: string
}

export async function generatePost(input: GeneratePostInput): Promise<GeneratePostResult> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('No autenticado')

  const res = await fetch(`${supabaseUrl}/functions/v1/generate-post`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      apikey: supabasePublicKey ?? '',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  })

  const data = (await res.json()) as { error?: string } & Partial<GeneratePostResult>
  if (data.error) throw new Error(data.error)
  return data as GeneratePostResult
}
