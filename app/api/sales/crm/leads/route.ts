import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { recordAuditLog } from '@/lib/audit';
import { createNotification } from '@/lib/notifications';

// Admin client for writes (bypasses RLS)
const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

/** Helper — get authenticated user + profile, same pattern as projects API */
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
            .from('crm_leads')
            .select('*')
            .order('created_at', { ascending: false });

        // Filter by org if available, otherwise fall back to assigned_to user
        if (orgId) {
            query = query.eq('organization_id', orgId);
        } else {
            query = query.eq('assigned_to', ctx.user.id);
        }

        const { data: leads, error } = await query;

        if (error) throw error;

        return NextResponse.json(leads ?? [], { status: 200 });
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
                .filter((r: any) => r.lead_name?.trim())
                .map((r: any) => ({
                    organization_id: ctx.profile.organization_id,
                    lead_name: r.lead_name?.trim(),
                    company_name: r.company_name?.trim() || null,
                    email: r.email?.trim() || null,
                    phone: r.phone?.trim() || null,
                    expected_value: parseFloat(r.expected_value) || 0,
                    source: r.source?.trim() || 'Web',
                    notes: r.notes?.trim() || null,
                    status: 'new',
                    assigned_to: ctx.user.id,
                }));

            if (rows.length === 0) {
                return NextResponse.json({ error: 'No valid rows found in CSV' }, { status: 400 });
            }

            const { data: leads, error } = await supabaseAdmin
                .from('crm_leads')
                .insert(rows)
                .select();

            if (error) throw error;

            await recordAuditLog(
                ctx.user.id,
                'PROJECT_CREATED',
                'crm_leads',
                ctx.profile.organization_id ?? 'unknown',
                null,
                { action: 'BULK_IMPORT', count: leads?.length ?? 0 }
            );

            return NextResponse.json({ imported: leads?.length ?? 0, leads }, { status: 201 });
        }

        // ── Single lead insert ──
        const { lead_name, company_name, email, phone, expected_value, source, notes, assigned_to } = body;

        if (!lead_name) {
            return NextResponse.json({ error: 'Lead name is required' }, { status: 400 });
        }

        const { data: lead, error } = await supabaseAdmin
            .from('crm_leads')
            .insert([{
                organization_id: ctx.profile.organization_id,
                lead_name,
                company_name: company_name || null,
                email: email || null,
                phone: phone || null,
                expected_value: expected_value || 0,
                source: source || 'Web',
                notes: notes || null,
                assigned_to: assigned_to || ctx.user.id,
                status: 'new',
            }])
            .select()
            .single();

        if (error) throw error;

        await recordAuditLog(
            ctx.user.id,
            'PROJECT_CREATED',
            'crm_leads',
            lead.id,
            null,
            { lead_name, company_name, expected_value }
        );

        // Notification: new lead created
        await createNotification({
            userId: ctx.user.id,
            title: `New lead: ${lead_name}`,
            message: company_name ? `Company: ${company_name}` : 'Lead added to pipeline',
            type: 'success',
            module: 'crm',
            actionUrl: '/dashboard/sales/crm',
            organizationId: ctx.profile.organization_id,
        });

        return NextResponse.json(lead, { status: 201 });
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
        const { id, status, lead_name, company_name, email, phone, source, expected_value, notes, linked_project_id } = body;

        if (!id) return NextResponse.json({ error: 'Lead ID missing' }, { status: 400 });

        const { data: oldLead } = await supabaseAdmin
            .from('crm_leads')
            .select('*')
            .eq('id', id)
            .single();

        const updatePayload: any = {
            updated_at: new Date().toISOString()
        };
        if (status !== undefined) updatePayload.status = status;
        if (lead_name !== undefined) updatePayload.lead_name = lead_name;
        if (company_name !== undefined) updatePayload.company_name = company_name;
        if (email !== undefined) updatePayload.email = email;
        if (phone !== undefined) updatePayload.phone = phone;
        if (source !== undefined) updatePayload.source = source;
        if (expected_value !== undefined) updatePayload.expected_value = expected_value;
        if (notes !== undefined) updatePayload.notes = notes;
        if (linked_project_id !== undefined) updatePayload.linked_project_id = linked_project_id;

        const { data: lead, error } = await supabaseAdmin
            .from('crm_leads')
            .update(updatePayload)
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;

        await recordAuditLog(
            ctx.user.id,
            'PROJECT_EDITED',
            'crm_leads',
            id,
            oldLead,
            updatePayload
        );

        // Notification: status changed
        if (status && oldLead && status !== oldLead.status) {
            const assignedTo = oldLead.assigned_to || ctx.user.id;
            await createNotification({
                userId: assignedTo,
                title: `Lead "${lead?.lead_name || oldLead.lead_name}" → ${status.replace('_', ' ')}`,
                message: status === 'closed_won' ? '🎉 Deal closed!' : `Pipeline stage updated`,
                type: status === 'closed_won' ? 'success' : status === 'closed_lost' ? 'warning' : 'info',
                module: 'crm',
                actionUrl: '/dashboard/sales/crm',
                organizationId: ctx.profile.organization_id,
            });
        }

        return NextResponse.json(lead, { status: 200 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
