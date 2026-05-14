ALTER TABLE agents
  ADD COLUMN IF NOT EXISTS agent_type TEXT DEFAULT 'conversational';
