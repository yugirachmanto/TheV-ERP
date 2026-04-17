-- ============================================================
-- Customers Master Table — Full Creation
-- Run this in Supabase SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS public.customers (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id     UUID NOT NULL,
    customer_code       TEXT NOT NULL,
    customer_name       TEXT NOT NULL,
    customer_type       TEXT DEFAULT 'B2B',
    email               TEXT,
    phone               TEXT,
    npwp                TEXT,
    billing_address     TEXT,
    status              TEXT DEFAULT 'active',
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW(),

    -- Ensure customer code is unique per organization
    UNIQUE(organization_id, customer_code)
);

-- Auto-update updated_at on every row change
CREATE OR REPLACE FUNCTION public.set_customers_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS customers_updated_at ON public.customers;

CREATE TRIGGER customers_updated_at
BEFORE UPDATE ON public.customers
FOR EACH ROW EXECUTE FUNCTION public.set_customers_updated_at();

-- Enable Row Level Security
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- RLS: users can only see customers from their own organisation
DROP POLICY IF EXISTS "customers_org_isolation" ON public.customers;

CREATE POLICY "customers_org_isolation"
ON public.customers
FOR ALL
USING (
    organization_id = (
        SELECT organization_id FROM public.profiles WHERE id = auth.uid()
    )
);
