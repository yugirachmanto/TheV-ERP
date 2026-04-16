import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
    const { data: accounts, count, error } = await supabaseAdmin
        .from('gl_accounts')
        .select('*', { count: 'exact' });
        
    const { data: profiles } = await supabaseAdmin
        .from('profiles')
        .select('id, organization_id');

    return NextResponse.json({ 
        total_accounts: count, 
        sample_accounts: accounts?.slice(0, 5),
        profiles: profiles
    });
}
