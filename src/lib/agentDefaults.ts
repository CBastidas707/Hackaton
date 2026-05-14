import type { AgentFormState } from '../types/agent'

export const emptyAgentForm: AgentFormState = {
  name: '',
  role: '',
  objective: '',
  tone: '',
  company_description: '',
  product_or_service: '',
  ideal_customer: '',
  instructions: '',
  restrictions: '',
  expected_output_format: '',
  notion_api_key: '',
  notion_appointments_enabled: false,
  notion_appointments_page_id: '',
  notion_notes_enabled: false,
  notion_notes_page_id: '',
}
