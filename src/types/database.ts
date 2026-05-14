import type { AgentStatus, AgentType } from './agent'

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          company_name: string | null
          api_key: string
          notion_api_key: string | null
          notion_db_id: string | null
          has_seen_onboarding: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          company_name?: string | null
          api_key?: string
          notion_api_key?: string | null
          notion_db_id?: string | null
          has_seen_onboarding?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          company_name?: string | null
          api_key?: string
          notion_api_key?: string | null
          notion_db_id?: string | null
          has_seen_onboarding?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      agents: {
        Row: {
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
          updated_at: string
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
        Insert: {
          id?: string
          user_id: string
          name: string
          business?: string
          role: string
          objective?: string
          channel?: string
          tone?: string
          company_description?: string
          product_or_service?: string
          ideal_customer?: string
          instructions?: string
          restrictions?: string
          expected_output_format?: string
          status?: AgentStatus
          agent_type?: AgentType
          last_execution_at?: string | null
          request_count?: number
          created_at?: string
          updated_at?: string
          telegram_token?: string | null
          telegram_username?: string | null
          telegram_active?: boolean
          notion_api_key?: string | null
          notion_appointments_enabled?: boolean
          notion_appointments_page_id?: string | null
          notion_appointments_db_id?: string | null
          notion_notes_enabled?: boolean
          notion_notes_page_id?: string | null
          notion_notes_db_id?: string | null
        }
        Update: {
          name?: string
          business?: string
          role?: string
          objective?: string
          channel?: string
          tone?: string
          company_description?: string
          product_or_service?: string
          ideal_customer?: string
          instructions?: string
          restrictions?: string
          expected_output_format?: string
          status?: AgentStatus
          agent_type?: AgentType
          last_execution_at?: string | null
          request_count?: number
          updated_at?: string
          telegram_token?: string | null
          telegram_username?: string | null
          telegram_active?: boolean
          notion_api_key?: string | null
          notion_appointments_enabled?: boolean
          notion_appointments_page_id?: string | null
          notion_appointments_db_id?: string | null
          notion_notes_enabled?: boolean
          notion_notes_page_id?: string | null
          notion_notes_db_id?: string | null
        }
        Relationships: []
      }
      agent_logs: {
        Row: {
          id: string
          agent_id: string
          user_id: string
          input_message: string
          output_reply: string
          lead_score: number | null
          intent: string | null
          next_step: string | null
          recommended_action: string | null
          status: string
          created_at: string
        }
        Insert: {
          id?: string
          agent_id: string
          user_id: string
          input_message: string
          output_reply?: string
          lead_score?: number | null
          intent?: string | null
          next_step?: string | null
          recommended_action?: string | null
          status?: string
          created_at?: string
        }
        Update: {
          output_reply?: string
          lead_score?: number | null
          intent?: string | null
          next_step?: string | null
          recommended_action?: string | null
          status?: string
        }
        Relationships: []
      }
      agent_conversations: {
        Row: {
          id: string
          agent_id: string
          user_id: string
          external_user_id: string | null
          title: string | null
          conversation: Json
          metadata: Json
          status: string
          last_message_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          agent_id: string
          user_id: string
          external_user_id?: string | null
          title?: string | null
          conversation?: Json
          metadata?: Json
          status?: string
          last_message_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          external_user_id?: string | null
          title?: string | null
          conversation?: Json
          metadata?: Json
          status?: string
          last_message_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: {
      agent_status: AgentStatus
    }
    CompositeTypes: Record<string, never>
  }
}
