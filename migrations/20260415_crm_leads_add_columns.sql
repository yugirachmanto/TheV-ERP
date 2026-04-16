-- Run this in Supabase SQL Editor to add missing columns to crm_leads
-- Safe to run multiple times (IF NOT EXISTS guards)

ALTER TABLE public.crm_leads
    ADD COLUMN IF NOT EXISTS notes text;

ALTER TABLE public.crm_leads
    ADD COLUMN IF NOT EXISTS phone text;

ALTER TABLE public.crm_leads
    ADD COLUMN IF NOT EXISTS linked_project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL;
