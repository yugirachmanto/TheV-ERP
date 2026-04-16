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

        const { data: items, error } = await supabaseAdmin
            .from('inventory_items')
            .select('*')
            .eq('organization_id', profile.organization_id)
            .order('sku_code', { ascending: true });

        if (error) throw error;

        return NextResponse.json(items, { status: 200 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const body = await request.json();
        const { 
            sku_code, 
            item_name, 
            item_category, 
            uom, 
            unit_cost, 
            reorder_point 
        } = body;

        if (!sku_code || !item_name) {
            return NextResponse.json(
                { error: 'SKU Code and Item Name are required' },
                { status: 400 }
            );
        }

        const { data, error } = await supabaseAdmin
            .from('inventory_items')
            .insert([{
                sku_code,
                item_name,
                item_category: item_category || 'Raw Material',
                uom: uom || 'ea',
                unit_cost: parseFloat(unit_cost) || 0,
                reorder_point: parseFloat(reorder_point) || 10,
                stock_on_hand: 0, // Always starts at 0 until a Goods Receipt is posted
                organization_id: profile.organization_id,
                status: 'active'
            }])
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json({ message: 'Item registered successfully', item: data }, { status: 201 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
