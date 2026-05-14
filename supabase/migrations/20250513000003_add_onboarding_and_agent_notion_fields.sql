ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS has_seen_onboarding BOOLEAN DEFAULT FALSE;

ALTER TABLE agents
  ADD COLUMN IF NOT EXISTS notion_api_key TEXT,
  ADD COLUMN IF NOT EXISTS notion_appointments_enabled BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS notion_appointments_page_id TEXT,
  ADD COLUMN IF NOT EXISTS notion_appointments_db_id TEXT,
  ADD COLUMN IF NOT EXISTS notion_notes_enabled BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS notion_notes_page_id TEXT,
  ADD COLUMN IF NOT EXISTS notion_notes_db_id TEXT;
