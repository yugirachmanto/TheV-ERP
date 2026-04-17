-- ============================================
-- Project Discussions (Chat Room) Table
-- Run this in Supabase SQL Editor
-- ============================================

CREATE TABLE IF NOT EXISTS public.project_discussions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES auth.users(id),
    sender_name TEXT NOT NULL DEFAULT 'Anonymous',
    content TEXT NOT NULL DEFAULT '',
    attachments JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Index for fast lookups by project
CREATE INDEX IF NOT EXISTS idx_project_discussions_project_id 
    ON public.project_discussions(project_id);

-- Index for ordering by time
CREATE INDEX IF NOT EXISTS idx_project_discussions_created_at 
    ON public.project_discussions(created_at);

-- Enable RLS
ALTER TABLE public.project_discussions ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read discussions
CREATE POLICY "Users can read project discussions"
    ON public.project_discussions FOR SELECT
    TO authenticated
    USING (true);

-- Allow authenticated users to insert their own messages
CREATE POLICY "Users can insert their own messages"
    ON public.project_discussions FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = sender_id);

-- Allow service role full access (for admin API)
CREATE POLICY "Service role full access"
    ON public.project_discussions FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);
