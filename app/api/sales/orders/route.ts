import { NextResponse } from 'next/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { getCurrentUser } from '@/app/lib/auth-utils';
import { recordAuditLog } from '@/lib/audit';

const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { data: orders, error } = await supabaseAdmin
            .from('sales_orders')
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

        return NextResponse.json(orders, { status: 200 });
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
        const { customer_id, so_number, total_amount, lines } = body;

        if (!customer_id || !so_number || !total_amount || !lines || !Array.isArray(lines)) {
            return NextResponse.json(
                { error: 'Missing required fields or line items' },
                { status: 400 }
            );
        }

        // Call our transactional RPC function
        const { data: soId, error } = await supabaseAdmin.rpc('create_sales_order_with_lines', {
            p_customer_id: customer_id,
            p_organization_id: profile.organization_id,
            p_so_number: so_number,
            p_total_amount: total_amount,
            p_lines: lines
        });

        if (error) throw error;

        // Audit Log
        await recordAuditLog(
            profile.id,
            'PROJECT_CREATED', // Using established type, but ideally we'd add 'SO_CREATED' to AuditAction
            'sales_orders',
            soId,
            null,
            { customer_id, so_number, total_amount, line_count: lines.length }
        );

        return NextResponse.json({ message: 'Sales Order created successfully', so_id: soId }, { status: 201 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
