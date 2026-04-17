import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getCurrentUser } from '@/app/lib/auth-utils';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { data, error } = await supabaseAdmin
            .from('customers')
            .select('*')
            .eq('organization_id', profile.organization_id)
            .order('customer_name', { ascending: true });

        if (error) throw error;

        return NextResponse.json(data);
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
            customer_code, 
            customer_name, 
            customer_type, 
            email, 
            phone, 
            npwp, 
            billing_address 
        } = body;

        if (!customer_code || !customer_name) {
            return NextResponse.json({ error: 'Customer Code and Name are required' }, { status: 400 });
        }

        const { data, error } = await supabaseAdmin
            .from('customers')
            .insert([{
                customer_code,
                customer_name,
                customer_type: customer_type || 'B2B',
                email,
                phone,
                npwp,
                billing_address,
                organization_id: profile.organization_id,
                status: 'active'
            }])
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json(data, { status: 201 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
