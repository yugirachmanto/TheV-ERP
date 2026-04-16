import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const { data: lines, error } = await supabaseAdmin
            .from('purchase_order_lines')
            .select(`
                *,
                inventory_items (
                    sku_code,
                    item_name
                )
            `)
            .eq('po_id', id);

        if (error) throw error;

        return NextResponse.json(lines, { status: 200 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
