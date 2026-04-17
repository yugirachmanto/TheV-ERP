-- ============================================================
-- Customer Service Tickets Table — Full Creation
-- Run this in Supabase SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS public.crm_support_tickets (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id     UUID NOT NULL,
    subject             TEXT NOT NULL,
    customer_name       TEXT,
    customer_contact    TEXT,
    category            TEXT DEFAULT 'General'
                            CHECK (category IN ('General','Technical','Billing','Sales','Other')),
    priority            TEXT DEFAULT 'medium'
                            CHECK (priority IN ('low','medium','high','urgent')),
    status              TEXT DEFAULT 'new'
                            CHECK (status IN ('new','open','in_progress','resolved','closed')),
    notes               TEXT,
    assigned_to         UUID,
    linked_customer_id  UUID,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-update updated_at on every row change
CREATE OR REPLACE FUNCTION public.set_crm_support_tickets_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS crm_support_tickets_updated_at ON public.crm_support_tickets;

CREATE TRIGGER crm_support_tickets_updated_at
BEFORE UPDATE ON public.crm_support_tickets
FOR EACH ROW EXECUTE FUNCTION public.set_crm_support_tickets_updated_at();

-- Enable Row Level Security
ALTER TABLE public.crm_support_tickets ENABLE ROW LEVEL SECURITY;

-- RLS: users can only see tickets from their own organisation
DROP POLICY IF EXISTS "crm_support_tickets_org_isolation" ON public.crm_support_tickets;

CREATE POLICY "crm_support_tickets_org_isolation"
ON public.crm_support_tickets
FOR ALL
USING (
    organization_id = (
        SELECT organization_id FROM public.profiles WHERE id = auth.uid()
    )
);
