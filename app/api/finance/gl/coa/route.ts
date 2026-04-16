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

        const { data, error } = await supabaseAdmin
            .from('gl_accounts')
            .select('*')
            .eq('organization_id', profile.organization_id)
            .order('account_code', { ascending: true });

        if (error) throw error;

        return NextResponse.json(data);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const body = await request.json();
        const { 
            account_code, 
            account_name, 
            account_type, 
            normal_balance, 
            description 
        } = body;

        if (!account_code || !account_name || !account_type || !normal_balance) {
            return NextResponse.json({ error: 'Code, Name, Type, and Balance are required' }, { status: 400 });
        }

        const { data, error } = await supabaseAdmin
            .from('gl_accounts')
            .insert([{
                account_code,
                account_name,
                account_type,
                normal_balance,
                description,
                organization_id: profile.organization_id,
                is_active: true
            }])
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json(data, { status: 201 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const body = await request.json();
        const { id, ...updates } = body;

        if (!id) {
            return NextResponse.json({ error: 'Account ID is required' }, { status: 400 });
        }

        // Only allow update if account belongs to user's organization
        const { data, error } = await supabaseAdmin
            .from('gl_accounts')
            .update({
                ...updates,
                updated_at: new Date().toISOString()
            })
            .eq('id', id)
            .eq('organization_id', profile.organization_id)
            .select()
            .single();

        if (error) {
            if (error.code === '23505') {
                return NextResponse.json({ error: 'Account code already exists in your organization.' }, { status: 409 });
            }
            throw error;
        }

        return NextResponse.json(data);
    } catch (error: any) {
        console.error('COA Update Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
