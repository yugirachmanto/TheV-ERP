-- ============================================================
-- CRM Leads Table — Full Creation
-- Run this in Supabase SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS public.crm_leads (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id     UUID NOT NULL,
    lead_name           TEXT NOT NULL,
    company_name        TEXT,
    email               TEXT,
    phone               TEXT,
    expected_value      NUMERIC(15, 2) DEFAULT 0,
    source              TEXT DEFAULT 'Web',
    status              TEXT DEFAULT 'new'
                            CHECK (status IN ('new','contacted','proposal','negotiation','closed_won','closed_lost')),
    notes               TEXT,
    assigned_to         UUID,
    linked_project_id   UUID,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-update updated_at on every row change
CREATE OR REPLACE FUNCTION public.set_crm_leads_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS crm_leads_updated_at ON public.crm_leads;

CREATE TRIGGER crm_leads_updated_at
BEFORE UPDATE ON public.crm_leads
FOR EACH ROW EXECUTE FUNCTION public.set_crm_leads_updated_at();

-- Enable Row Level Security
ALTER TABLE public.crm_leads ENABLE ROW LEVEL SECURITY;

-- RLS: users can only see leads from their own organisation
DROP POLICY IF EXISTS "crm_leads_org_isolation" ON public.crm_leads;

CREATE POLICY "crm_leads_org_isolation"
ON public.crm_leads
FOR ALL
USING (
    organization_id = (
        SELECT organization_id FROM public.profiles WHERE id = auth.uid()
    )
);
