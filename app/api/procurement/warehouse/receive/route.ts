import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { po_id, gr_number, lines } = body;

        if (!po_id || !gr_number || !lines || lines.length === 0) {
            return NextResponse.json(
                { error: 'Missing required receipt data' },
                { status: 400 }
            );
        }

        // 1. Create the Goods Receipt Header
        const { data: gr, error: grError } = await supabaseAdmin
            .from('goods_receipts')
            .insert([{
                po_id,
                gr_number,
                status: 'posted'
            }])
            .select()
            .single();

        if (grError) throw grError;

        // 2. Create the Receipt Lines (This triggers the stock update via DB Trigger)
        const receiptLines = lines.map((line: any) => ({
            gr_id: gr.id,
            item_id: line.item_id,
            quantity_received: line.quantity_received
        }));

        const { error: linesError } = await supabaseAdmin
            .from('goods_receipt_lines')
            .insert(receiptLines);

        if (linesError) throw linesError;

        // 3. Update the PO status to 'closed' if fully received
        // (For simplicity, we'll just set it to 'closed' now)
        await supabaseAdmin
            .from('purchase_orders')
            .update({ status: 'closed' })
            .eq('id', po_id);

        return NextResponse.json({ message: 'Goods Receipt posted and stock updated', gr_id: gr.id }, { status: 201 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
