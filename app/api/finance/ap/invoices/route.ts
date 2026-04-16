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

        const { data: invoices, error } = await supabaseAdmin
            .from('vendor_invoices')
            .select(`
                *,
                vendors (
                    vendor_name,
                    vendor_code
                )
            `)
            .eq('organization_id', profile.organization_id)
            .order('created_at', { ascending: false });

        if (error) throw error;

        return NextResponse.json(invoices, { status: 200 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const body = await request.json();
        const { po_id, vendor_id, total_amount } = body;

        if (!po_id || !vendor_id || !total_amount) {
            return NextResponse.json(
                { error: 'Incomplete invoice data (po_id, vendor_id, total_amount required)' },
                { status: 400 }
            );
        }

        const invNumber = `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        
        const { data: inv, error: invError } = await supabaseAdmin
            .from('vendor_invoices')
            .insert([{
                po_id,
                vendor_id,
                invoice_number: invNumber,
                total_amount,
                status: 'unpaid',
                organization_id: profile.organization_id,
                due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days due
            }])
            .select()
            .single();

        if (invError) throw invError;

        return NextResponse.json({ message: 'Vendor Invoice generated', inv_id: inv.id }, { status: 201 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
