import { NextResponse } from 'next/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { recordAuditLog } from '@/lib/audit';
import { createNotification } from '@/lib/notifications';

import { getCurrentUser } from '@/app/lib/auth-utils';

const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { data: orders, error } = await supabaseAdmin
            .from('purchase_orders')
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
        const { vendor_id, po_number, total_amount, lines, invoice_url } = body;

        if (!vendor_id || !po_number || !lines || lines.length === 0) {
            return NextResponse.json(
                { error: 'Missing required fields or line items' },
                { status: 400 }
            );
        }

        // Call our transactional RPC function
        const { data: poId, error } = await supabaseAdmin.rpc('create_purchase_order_with_lines', {
            p_vendor_id: vendor_id,
            p_po_number: po_number,
            p_total_amount: total_amount,
            p_lines: lines,
            p_user_id: profile.id
        });

        if (error) throw error;

        // Tag with organization_id immediately after creation (since RPC might not handle it yet)
        await supabaseAdmin
            .from('purchase_orders')
            .update({ 
                organization_id: profile.organization_id,
                invoice_url: invoice_url || null 
            })
            .eq('id', poId);

        // Audit Log
        await recordAuditLog(
            profile.id,
            'PO_CREATED',
            'purchase_orders',
            poId,
            null,
            { vendor_id, po_number, total_amount, line_count: lines.length }
        );

        // Notification: PO created
        await createNotification({
            userId: profile.id,
            title: `PO ${po_number} created`,
            message: `Amount: ${total_amount} | ${lines.length} line items`,
            type: 'success',
            module: 'procurement',
            actionUrl: '/dashboard/procurement/purchasing',
            organizationId: profile.organization_id,
        });

        return NextResponse.json({ message: 'Purchase Order created successfully', po_id: poId }, { status: 201 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}

export async function PATCH(request: Request) {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const requesterRole = profile.role || 'user';

        // 2. Parse body
        const body = await request.json();
        const { id, status, vendor_id, total_amount, lines, invoice_url } = body;

        if (!id) {
            return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });
        }

        // 3. Fetch current PO for validation and auditing
        const { data: po, error: poFetchError } = await supabaseAdmin
            .from('purchase_orders')
            .select('*')
            .eq('id', id)
            .eq('organization_id', profile.organization_id)
            .single();
        
        if (poFetchError || !po) {
            return NextResponse.json({ error: 'Order not found or out of scope' }, { status: 404 });
        }

        const createdAt = new Date(po.created_at).getTime();
        const now = new Date().getTime();
        const minutesPassed = (now - createdAt) / (1000 * 60);
        const isWithinWindow = minutesPassed <= 30;
        const isOwner = po.user_id === profile.id;
        const isAdminOrManager = requesterRole === 'admin' || requesterRole === 'manager';

        // 4. Permission checks
        if (status) {
            if (status === 'approved' && !isAdminOrManager) {
                return NextResponse.json({ error: 'Only admins or managers can approve orders' }, { status: 403 });
            }
            if (status === 'cancelled') {
                const canCancel = isAdminOrManager || (isOwner && isWithinWindow);
                if (!canCancel) {
                    return NextResponse.json({ error: 'Cancellation window expired or insufficient permissions' }, { status: 403 });
                }
            }
        }

        if (lines || vendor_id) {
            const canEdit = isAdminOrManager || (isOwner && isWithinWindow);
            if (!canEdit) {
                return NextResponse.json({ error: 'Edit window expired or insufficient permissions' }, { status: 403 });
            }
        }

        // 5. Atomic Update Execution
        if (lines || vendor_id || total_amount || status) {
            const { error: rpcError } = await supabaseAdmin.rpc('update_purchase_order_with_lines', {
                p_po_id: id,
                p_vendor_id: vendor_id || po.vendor_id,
                p_total_amount: total_amount || po.total_amount,
                p_status: status || po.status,
                p_lines: lines || null // Pass null if lines not being edited
            });

            if (rpcError) throw rpcError;
        }

        // Update invoice_url if provided
        if (invoice_url !== undefined) {
            await supabaseAdmin
                .from('purchase_orders')
                .update({ invoice_url })
                .eq('id', id);
        }

        // Audit Logging
        let action: any = 'PO_EDITED';
        if (status === 'approved') action = 'PO_APPROVED';
        if (status === 'cancelled') action = 'PO_CANCELLED';

        if (lines || vendor_id || total_amount || status || invoice_url !== undefined) {
            await recordAuditLog(
                profile.id,
                action,
                'purchase_orders',
                id,
                { status: po.status, total: po.total_amount },
                { status: status || po.status, total: total_amount || po.total_amount }
            );
        }

        // Notification: PO status change
        if (status && status !== po.status) {
            const poOwner = po.user_id || profile.id;
            if (status === 'approved') {
                await createNotification({
                    userId: poOwner,
                    title: `PO ${po.po_number} approved`,
                    message: `Approved by ${profile.first_name || 'Manager'}`,
                    type: 'success',
                    module: 'procurement',
                    actionUrl: '/dashboard/procurement/purchasing',
                    organizationId: profile.organization_id,
                });
            } else if (status === 'cancelled') {
                await createNotification({
                    userId: poOwner,
                    title: `PO ${po.po_number} cancelled`,
                    message: `Order has been cancelled`,
                    type: 'warning',
                    module: 'procurement',
                    actionUrl: '/dashboard/procurement/purchasing',
                    organizationId: profile.organization_id,
                });
            }
        }

        return NextResponse.json({ message: 'Order updated successfully' }, { status: 200 });
    } catch (error: any) {
        console.error('PATCH Error:', error);
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}

