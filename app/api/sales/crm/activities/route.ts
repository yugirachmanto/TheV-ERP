import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';

const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function getAuthContext() {
    const supabase = await createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (!user || userError) return null;

    const { data: profile } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, organization_id, role')
        .eq('id', user.id)
        .single();

    if (!profile) return null;
    return { user, profile };
}

/** GET /api/sales/crm/activities?lead_id=xxx */
export async function GET(request: Request) {
    try {
        const ctx = await getAuthContext();
        if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { searchParams } = new URL(request.url);
        const leadId = searchParams.get('lead_id');

        if (!leadId) return NextResponse.json({ error: 'lead_id is required' }, { status: 400 });

        const { data, error } = await supabaseAdmin
            .from('crm_lead_activities')
            .select('*')
            .eq('lead_id', leadId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        return NextResponse.json(data ?? [], { status: 200 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

/** POST /api/sales/crm/activities */
export async function POST(request: Request) {
    try {
        const ctx = await getAuthContext();
        if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const body = await request.json();
        const { lead_id, note } = body;

        if (!lead_id || !note?.trim()) {
            return NextResponse.json({ error: 'lead_id and note are required' }, { status: 400 });
        }

        const authorName = `${ctx.profile.first_name || ''} ${ctx.profile.last_name || ''}`.trim() || 'Team Member';

        const { data, error } = await supabaseAdmin
            .from('crm_lead_activities')
            .insert({
                lead_id,
                note: note.trim(),
                created_by: ctx.user.id,
                author_name: authorName,
            })
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json(data, { status: 201 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
