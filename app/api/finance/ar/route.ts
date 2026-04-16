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

        const { data: invoices, error } = await supabaseAdmin
            .from('ar_invoices')
            .select(`
                *,
                customers (
                    customer_name,
                    customer_code
                ),
                sales_orders (
                    order_number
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
        const { sales_order_id } = body;

        if (!sales_order_id) {
            return NextResponse.json({ error: 'Sales Order ID is required' }, { status: 400 });
        }

        // Fetch sales order details
        const { data: so, error: soError } = await supabaseAdmin
            .from('sales_orders')
            .select('*')
            .eq('id', sales_order_id)
            .eq('organization_id', profile.organization_id)
            .single();

        if (soError || !so) {
            return NextResponse.json({ error: 'Sales Order not found' }, { status: 404 });
        }

        const invNumber = `INV-AR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

        const { data: inv, error: invError } = await supabaseAdmin
            .from('ar_invoices')
            .insert([{
                organization_id: profile.organization_id,
                sales_order_id: so.id,
                customer_id: so.customer_id,
                invoice_number: invNumber,
                issue_date: new Date().toISOString().split('T')[0],
                due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                amount: so.total_amount,
                status: 'unpaid'
            }])
            .select()
            .single();

        if (invError) throw invError;
        
        // Also update Sales Order status if needed, e.g., to 'invoiced'
        await supabaseAdmin.from('sales_orders').update({ status: 'invoiced' }).eq('id', so.id);

        try {
            await recordAuditLog(
                profile.id,
                'AR_INVOICE_CREATED',
                'ar_invoices',
                inv.id,
                null,
                { invoice_number: invNumber, amount: so.total_amount, sales_order_id }
            );
        } catch(e) {}

        return NextResponse.json({ message: 'AR Invoice generated', invoice: inv }, { status: 201 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
