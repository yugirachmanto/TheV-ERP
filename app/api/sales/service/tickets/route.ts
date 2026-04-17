import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { recordAuditLog } from '@/lib/audit';

// Admin client for writes (bypasses RLS)
const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

/** Helper — get authenticated user + profile */
async function getAuthContext() {
    const supabase = await createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (!user || userError) return null;

    const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, organization_id, role')
        .eq('id', user.id)
        .single();

    if (profileError || !profile) return null;
    return { user, profile };
}

export async function GET() {
    try {
        const ctx = await getAuthContext();
        if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const orgId = ctx.profile.organization_id;

        let query = supabaseAdmin
            .from('crm_support_tickets')
            .select('*')
            .order('created_at', { ascending: false });

        if (orgId) {
            query = query.eq('organization_id', orgId);
        } else {
            query = query.eq('assigned_to', ctx.user.id);
        }

        const { data: tickets, error } = await query;

        if (error) throw error;

        return NextResponse.json(tickets ?? [], { status: 200 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const ctx = await getAuthContext();
        if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const body = await request.json();

        // ── Bulk import: body contains an "items" array ──
        if (Array.isArray(body.items)) {
            const rows = body.items
                .filter((r: any) => r.subject?.trim())
                .map((r: any) => ({
                    organization_id: ctx.profile.organization_id,
                    subject: r.subject?.trim(),
                    customer_name: r.customer_name?.trim() || null,
                    customer_contact: r.customer_contact?.trim() || null,
                    category: r.category?.trim() || 'General',
                    priority: r.priority?.trim() || 'medium',
                    status: r.status?.trim() || 'new',
                    notes: r.notes?.trim() || null,
                    assigned_to: ctx.user.id,
                }));

            if (rows.length === 0) {
                return NextResponse.json({ error: 'No valid rows found in CSV' }, { status: 400 });
            }

            const { data: tickets, error } = await supabaseAdmin
                .from('crm_support_tickets')
                .insert(rows)
                .select();

            if (error) throw error;

            await recordAuditLog(
                ctx.user.id,
                'PROJECT_CREATED',
                'crm_support_tickets',
                ctx.profile.organization_id ?? 'unknown',
                null,
                { action: 'BULK_IMPORT', count: tickets?.length ?? 0 }
            );

            return NextResponse.json({ imported: tickets?.length ?? 0, tickets }, { status: 201 });
        }

        // ── Single ticket insert ──
        const { subject, customer_name, customer_contact, category, priority, status, notes, assigned_to } = body;

        if (!subject) {
            return NextResponse.json({ error: 'Subject is required' }, { status: 400 });
        }

        const { data: ticket, error } = await supabaseAdmin
            .from('crm_support_tickets')
            .insert([{
                organization_id: ctx.profile.organization_id,
                subject,
                customer_name: customer_name || null,
                customer_contact: customer_contact || null,
                category: category || 'General',
                priority: priority || 'medium',
                status: status || 'new',
                notes: notes || null,
                assigned_to: assigned_to || ctx.user.id,
            }])
            .select()
            .single();

        if (error) throw error;

        await recordAuditLog(
            ctx.user.id,
            'PROJECT_CREATED',
            'crm_support_tickets',
            ticket.id,
            null,
            { subject, customer_name, priority }
        );

        return NextResponse.json(ticket, { status: 201 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}

export async function PATCH(request: Request) {
    try {
        const ctx = await getAuthContext();
        if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const body = await request.json();
        const { id, status, subject, customer_name, customer_contact, category, priority, notes } = body;

        if (!id) return NextResponse.json({ error: 'Ticket ID missing' }, { status: 400 });

        const { data: oldTicket } = await supabaseAdmin
            .from('crm_support_tickets')
            .select('*')
            .eq('id', id)
            .single();

        const updatePayload: any = {
            updated_at: new Date().toISOString()
        };
        if (status !== undefined) updatePayload.status = status;
        if (subject !== undefined) updatePayload.subject = subject;
        if (customer_name !== undefined) updatePayload.customer_name = customer_name;
        if (customer_contact !== undefined) updatePayload.customer_contact = customer_contact;
        if (category !== undefined) updatePayload.category = category;
        if (priority !== undefined) updatePayload.priority = priority;
        if (notes !== undefined) updatePayload.notes = notes;

        const { data: ticket, error } = await supabaseAdmin
            .from('crm_support_tickets')
            .update(updatePayload)
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;

        await recordAuditLog(
            ctx.user.id,
            'PROJECT_EDITED',
            'crm_support_tickets',
            id,
            oldTicket,
            updatePayload
        );

        return NextResponse.json(ticket, { status: 200 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
