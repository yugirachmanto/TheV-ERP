import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getCurrentUser } from '@/app/lib/auth-utils';
import { postMaterialIssue, postProductionCompletion } from '@/lib/finance/mfg-integration';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { data, error } = await supabaseAdmin
            .from('production_orders')
            .select(`
                *,
                item:item_id ( id, item_name, sku_code, uom ),
                materials:production_materials (
                    id,
                    required_quantity,
                    issued_quantity,
                    status,
                    component:component_item_id ( id, item_name, sku_code, uom )
                )
            `)
            .eq('organization_id', profile.organization_id)
            .order('created_at', { ascending: false });

        if (error) throw error;

        return NextResponse.json(data, { status: 200 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { 
            item_id, planned_quantity, start_date, end_date,
            labor_hours_estimated, labor_rate_estimated, overhead_percentage
        } = await request.json();

        if (!item_id || !planned_quantity) {
            return NextResponse.json({ error: 'Item and Planned Quantity are required.' }, { status: 400 });
        }

        const orderNumber = `WO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

        // 1. Create the Production Order
        const { data: order, error: orderError } = await supabaseAdmin
            .from('production_orders')
            .insert([{
                organization_id: profile.organization_id,
                order_number: orderNumber,
                item_id,
                planned_quantity: parseFloat(planned_quantity),
                start_date,
                end_date,
                status: 'planned',
                labor_hours_estimated: parseFloat(labor_hours_estimated) || 0,
                labor_rate_estimated: parseFloat(labor_rate_estimated) || 0,
                overhead_percentage: parseFloat(overhead_percentage) || 0
            }])
            .select()
            .single();

        if (orderError) throw orderError;

        // 2. Fetch BOM for the item to auto-populate materials
        const { data: bomLines, error: bomError } = await supabaseAdmin
            .from('bill_of_materials')
            .select('component_item_id, quantity_required')
            .eq('parent_item_id', item_id);

        if (bomError) throw bomError;

        // 3. Insert into production_materials if BOM exists
        if (bomLines && bomLines.length > 0) {
            const materialLines = bomLines.map(line => ({
                production_order_id: order.id,
                component_item_id: line.component_item_id,
                required_quantity: line.quantity_required * parseFloat(planned_quantity),
                issued_quantity: 0,
                status: 'pending'
            }));

            const { error: materialError } = await supabaseAdmin
                .from('production_materials')
                .insert(materialLines);

            if (materialError) throw materialError;
        }

        return NextResponse.json({ message: 'Production order created', order }, { status: 201 });

    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function PUT(request: Request) {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { 
            id, status,
            labor_hours_estimated, labor_rate_estimated, overhead_percentage
        } = await request.json();

        // If labor/overhead fields are provided (edit before starting), update the order
        if (labor_hours_estimated !== undefined || labor_rate_estimated !== undefined || overhead_percentage !== undefined) {
            await supabaseAdmin.from('production_orders').update({
                ...(labor_hours_estimated !== undefined && { labor_hours_estimated: parseFloat(labor_hours_estimated) || 0 }),
                ...(labor_rate_estimated !== undefined && { labor_rate_estimated: parseFloat(labor_rate_estimated) || 0 }),
                ...(overhead_percentage !== undefined && { overhead_percentage: parseFloat(overhead_percentage) || 0 }),
            }).eq('id', id);
        }

        // 1. Fetch current status to check for transitions
        const { data: currentOrder, error: fetchError } = await supabaseAdmin
            .from('production_orders')
            .select('status')
            .eq('id', id)
            .single();
        
        if (fetchError) throw fetchError;

        if (!profile.organization_id) {
            return NextResponse.json({ error: 'User does not belong to an organization.' }, { status: 400 });
        }

        // 2. Perform Financial/Inventory logic based on status transition
        let integrationResult = null;

        if (status === 'in_progress' && currentOrder.status === 'planned') {
            // Trigger Material Issue (Debit WIP, Credit Materials)
            integrationResult = await postMaterialIssue(id, profile.organization_id, profile.id);
        } else if (status === 'completed' && currentOrder.status === 'in_progress') {
            // Trigger Production Completion (Debit Finished Goods, Credit WIP)
            integrationResult = await postProductionCompletion(id, profile.organization_id, profile.id);
        }

        // 3. Update the Order Status
        const { data, error } = await supabaseAdmin
            .from('production_orders')
            .update({ status, updated_at: new Date().toISOString() })
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json({ 
            ...data, 
            integration: integrationResult 
        }, { status: 200 });
    } catch (error: any) {
        console.error('Production Update Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
