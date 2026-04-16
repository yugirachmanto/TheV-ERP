-- Manufacturing Module Migrations

-- 1. stock_transactions
CREATE TABLE IF NOT EXISTS public.stock_transactions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    organization_id UUID NOT NULL,
    item_id UUID REFERENCES public.inventory_items(id) ON DELETE CASCADE,
    qty_change NUMERIC(15, 4) NOT NULL,
    transaction_type VARCHAR(50) NOT NULL, -- 'ISSUE', 'RECEIPT', 'ADJUSTMENT'
    reference_module VARCHAR(50),
    reference_id UUID,
    unit_cost NUMERIC(15, 2),
    total_cost NUMERIC(15, 2),
    created_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. production_orders
CREATE TABLE IF NOT EXISTS public.production_orders (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    organization_id UUID NOT NULL,
    order_number VARCHAR(100) NOT NULL UNIQUE,
    item_id UUID REFERENCES public.inventory_items(id) ON DELETE RESTRICT,
    planned_quantity NUMERIC(15, 4) NOT NULL,
    start_date DATE,
    end_date DATE,
    status VARCHAR(50) DEFAULT 'planned', -- 'planned', 'in_progress', 'completed', 'cancelled'
    labor_hours_estimated NUMERIC(15, 2) DEFAULT 0,
    labor_rate_estimated NUMERIC(15, 2) DEFAULT 0,
    overhead_percentage NUMERIC(5, 2) DEFAULT 0,
    actual_labor_cost NUMERIC(15, 2),
    actual_overhead_cost NUMERIC(15, 2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. production_materials
CREATE TABLE IF NOT EXISTS public.production_materials (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    production_order_id UUID REFERENCES public.production_orders(id) ON DELETE CASCADE,
    component_item_id UUID REFERENCES public.inventory_items(id) ON DELETE RESTRICT,
    required_quantity NUMERIC(15, 4) NOT NULL,
    issued_quantity NUMERIC(15, 4) DEFAULT 0,
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. bill_of_materials
CREATE TABLE IF NOT EXISTS public.bill_of_materials (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    parent_item_id UUID REFERENCES public.inventory_items(id) ON DELETE CASCADE,
    component_item_id UUID REFERENCES public.inventory_items(id) ON DELETE RESTRICT,
    quantity_required NUMERIC(15, 4) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
