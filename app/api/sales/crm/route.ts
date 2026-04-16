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

        const { data, error } = await supabaseAdmin
            .from('crm_opportunities')
            .select(`
                *,
                customers (
                    customer_name,
                    customer_code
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

        const body = await request.json();
        const { title, customer_id, value, stage, expected_close_date } = body;

        if (!title || !customer_id) {
            return NextResponse.json({ error: 'Title and Customer are required' }, { status: 400 });
        }

        const { data, error } = await supabaseAdmin
            .from('crm_opportunities')
            .insert([{
                organization_id: profile.organization_id,
                title,
                customer_id,
                value: value || 0,
                stage: stage || 'lead',
                expected_close_date: expected_close_date || null
            }])
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json(data, { status: 201 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function PUT(request: Request) {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const body = await request.json();
        const { id, stage } = body;

        if (!id || !stage) {
            return NextResponse.json({ error: 'Opportunity ID and new stage are required' }, { status: 400 });
        }

        const { data, error } = await supabaseAdmin
            .from('crm_opportunities')
            .update({ stage, updated_at: new Date().toISOString() })
            .eq('id', id)
            .eq('organization_id', profile.organization_id)
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json(data, { status: 200 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
