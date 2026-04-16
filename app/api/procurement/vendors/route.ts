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

        const { data: vendors, error } = await supabaseAdmin
            .from('vendors')
            .select('*')
            .eq('organization_id', profile.organization_id)
            .order('created_at', { ascending: false });

        if (error) throw error;

        return NextResponse.json(vendors, { status: 200 });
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
        const { vendor_code, vendor_name, vendor_category, tax_id, payment_terms, contact_email, address } = body;

        if (!vendor_code || !vendor_name) {
            return NextResponse.json(
                { error: 'Vendor Code and Name are required' },
                { status: 400 }
            );
        }

        const { data, error } = await supabaseAdmin
            .from('vendors')
            .insert([{
                vendor_code,
                vendor_name,
                vendor_category,
                tax_id,
                payment_terms,
                contact_email,
                address,
                organization_id: profile.organization_id,
                status: 'active'
            }])
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json({ message: 'Vendor created successfully', vendor: data }, { status: 201 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
