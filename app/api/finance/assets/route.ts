import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getCurrentUser } from '@/app/lib/auth-utils';
import { recordAuditLog } from '@/lib/audit';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { data: assets, error } = await supabaseAdmin
            .from('fixed_assets')
            .select('*')
            .eq('organization_id', profile.organization_id)
            .order('purchase_date', { ascending: false });

        if (error) throw error;

        return NextResponse.json(assets, { status: 200 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const body = await request.json();
        const { 
            asset_name, 
            asset_code, 
            category, 
            purchase_date, 
            purchase_cost, 
            salvage_value, 
            useful_life_years,
            depreciation_method 
        } = body;

        if (!asset_name || !asset_code || !purchase_date || !purchase_cost || !useful_life_years) {
            return NextResponse.json({ error: 'Missing required asset details' }, { status: 400 });
        }

        const { data, error } = await supabaseAdmin
            .from('fixed_assets')
            .insert([{
                organization_id: profile.organization_id,
                asset_name,
                asset_code,
                category,
                purchase_date,
                purchase_cost: parseFloat(purchase_cost),
                salvage_value: parseFloat(salvage_value) || 0,
                useful_life_years: parseInt(useful_life_years),
                depreciation_method: depreciation_method || 'straight_line',
                accumulated_depreciation: 0,
                status: 'active'
            }])
            .select()
            .single();

        if (error) throw error;

        await recordAuditLog(
            profile.id,
            'ASSET_CREATED',
            'fixed_assets',
            data.id,
            null,
            { asset_name, cost: purchase_cost }
        );

        return NextResponse.json(data, { status: 201 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
