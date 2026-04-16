import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getCurrentUser } from '@/app/lib/auth-utils';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        // Fetch all BOMs with their parent and component details
        const { data: boms, error } = await supabaseAdmin
            .from('bill_of_materials')
            .select(`
                *,
                parent:parent_item_id ( id, sku_code, item_name, uom ),
                component:component_item_id ( id, sku_code, item_name, uom )
            `)
            .eq('organization_id', profile.organization_id);

        if (error) throw error;

        return NextResponse.json(boms, { status: 200 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const body = await request.json();
        const { parent_item_id, components } = body; 
        // components = array of { component_item_id: string, quantity_required: number }

        if (!parent_item_id || !components || !Array.isArray(components)) {
            return NextResponse.json({ error: 'Parent item and component list are required.' }, { status: 400 });
        }

        // We'll perform a simple direct insertion for now.
        // In a more complex setup, we'd use a transaction to replace old BOM lines if they exist.
        const insertData = components.map((c: any) => ({
            organization_id: profile.organization_id,
            parent_item_id,
            component_item_id: c.component_item_id,
            quantity_required: parseFloat(c.quantity_required) || 0
        }));

        const { data, error } = await supabaseAdmin
            .from('bill_of_materials')
            .insert(insertData)
            .select();

        if (error) throw error;

        return NextResponse.json({ message: 'BOM registered successfully', data }, { status: 201 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
