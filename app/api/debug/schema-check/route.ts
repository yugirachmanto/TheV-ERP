import { NextResponse } from 'next/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { getCurrentUser } from '@/app/lib/auth-utils';

const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
    try {
        const { data, error } = await supabaseAdmin.rpc('get_table_constraints', { t_name: 'gl_accounts' });
        
        if (error) {
            // Fallback: try to query information_schema if RPC doesn't exist
            const { data: constraints, error: schemaError } = await supabaseAdmin.from('pg_constraint' as any).select('*').eq('conrelid', "'gl_accounts'::regclass" as any);
             // This might not work due to permissions or table access
            
            // Second fallback: check columns
            const { data: sample } = await supabaseAdmin.from('gl_accounts').select('*').limit(1);
            
            return NextResponse.json({ 
                error: 'RPC Failed', 
                details: error.message,
                columns: sample ? Object.keys(sample[0] || {}) : 'none'
            });
        }

        return NextResponse.json(data);
    } catch (err: any) {
        return NextResponse.json({ error: err.message });
    }
}
