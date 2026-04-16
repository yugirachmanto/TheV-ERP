-- ==========================================================
-- PASTE THIS IN Supabase SQL Editor → Run
-- Adds 2 missing columns to crm_leads table
-- NO foreign keys, NO RLS changes — just the ALTER TABLE
-- ==========================================================

ALTER TABLE crm_leads ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE crm_leads ADD COLUMN IF NOT EXISTS linked_project_id uuid;
