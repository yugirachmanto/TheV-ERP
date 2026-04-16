import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
    try {
        const { data: shipments, error } = await supabaseAdmin
            .from('shipments')
            .select(`
                *,
                purchase_orders (
                    po_number,
                    vendors (
                        vendor_name
                    )
                )
            `)
            .order('created_at', { ascending: false });

        if (error) throw error;

        return NextResponse.json(shipments, { status: 200 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { po_id, carrier, tracking_number, shipment_status, estimated_arrival, shipping_cost } = body;

        if (!po_id || !carrier) {
            return NextResponse.json(
                { error: 'PO Selection and Carrier are required' },
                { status: 400 }
            );
        }

        const { data: shipment, error } = await supabaseAdmin
            .from('shipments')
            .insert([{
                po_id,
                carrier,
                tracking_number,
                shipment_status,
                estimated_arrival,
                shipping_cost: shipping_cost || 0
            }])
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json({ message: 'Shipment registered successfully', shipment }, { status: 201 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
