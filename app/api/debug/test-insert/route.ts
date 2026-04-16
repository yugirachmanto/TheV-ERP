import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
    try {
        // Test insert using Admin Client (should work even if RLS is blocked for anon/auth)
        // This confirms the table exists and schema is correct
        const { data: adminInsert, error: adminError } = await supabaseAdmin
            .from('project_discussions')
            .insert({
                project_id: 'any-id', // Use a dummy ID or a real one
                sender_id: 'your-user-id', // Needs a real ID if FK exists
                sender_name: 'Debug Admin',
                content: 'Admin Debug Message'
            })
            .select()
            .single();

        return NextResponse.json({
            admin_test: adminInsert ? 'Success' : 'Failed',
            admin_error: adminError
        });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
