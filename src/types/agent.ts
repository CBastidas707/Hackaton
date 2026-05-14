export type AgentStatus = 'draft' | 'active' | 'paused'
export type AgentType = 'conversational' | 'social_media'

export type Agent = {
  id: string
  user_id: string
  name: string
  business: string
  role: string
  objective: string
  channel: string
  tone: string
  company_description: string
  product_or_service: string
  ideal_customer: string
  instructions: string
  restrictions: string
  expected_output_format: string
  status: AgentStatus
  agent_type: AgentType
  last_execution_at: string | null
  request_count: number
  created_at: string
  telegram_token: string | null
  telegram_username: string | null
  telegram_active: boolean
  notion_api_key: string | null
  notion_appointments_enabled: boolean
  notion_appointments_page_id: string | null
  notion_appointments_db_id: string | null
  notion_notes_enabled: boolean
  notion_notes_page_id: string | null
  notion_notes_db_id: string | null
}

export type AgentFormState = {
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
  notion_api_key: string
  notion_appointments_enabled: boolean
  notion_appointments_page_id: string
  notion_notes_enabled: boolean
  notion_notes_page_id: string
}

export type AgentLog = {
  id: string
  agent_id: string
  user_id: string
  input_message: string
  output_reply: string
  lead_score: number | null
  intent: string | null
  next_step: string | null
  status: string
  created_at: string
}

export type RunAgentResponse = {
  reply: string
  lead_score: number
  intent: string
  next_step: string
  recommended_action: string
  conversation_id?: string
}

export type ConversationMessage = {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  channel?: string
  created_at: string
  metadata?: Record<string, unknown>
}

export type AgentConversation = {
  id: string
  agent_id: string
  user_id: string
  external_user_id: string | null
  title: string | null
  conversation: ConversationMessage[]
  metadata: Record<string, unknown>
  status: string
  last_message_at: string | null
  created_at: string
  updated_at: string
}
