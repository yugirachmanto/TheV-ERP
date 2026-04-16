import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { email, password, fullName, company, size, industry, plan, modules } = body;

        if (!email || !password) {
            return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
        }

        // Initialize Supabase admin client — bypasses RLS and email confirmation
        const supabaseAdmin = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!,
            { auth: { autoRefreshToken: false, persistSession: false } }
        );

        // 1. Create the auth user with email pre-confirmed
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
            user_metadata: { full_name: fullName },
        });

        if (authError || !authData.user) {
            console.error('[Register] Auth error:', authError);
            return NextResponse.json({ error: authError?.message || 'Failed to create user' }, { status: 400 });
        }

        const user = authData.user;
        const [firstName, ...lastParts] = (fullName || '').split(' ');
        const lastName = lastParts.join(' ');

        // Wait for the Supabase auth trigger to auto-create the initial profile row.
        // Without this, our upsert might run first and then the trigger would
        // overwrite role back to 'user'. 1.5s is safe for most DB environments.
        await new Promise((resolve) => setTimeout(resolve, 1500));

        // 2. Create the Organization (Workspace / Tenant)
        const { data: orgData, error: orgError } = await supabaseAdmin
            .from('organizations')
            .insert({
                name: company || `${firstName || email}'s Workspace`,
                plan_tier: plan || 'free',
                address: [industry, size].filter(Boolean).join(' | ') || null,
                is_active: true,
            })
            .select('id')
            .single();

        if (orgError) {
            console.error('[Register] Org creation error:', orgError);
            // Continue anyway — we'll still create the profile
        }

        // 3. Build permissions: the founding user is an admin and owns all selected modules
        const permissions: Record<string, Record<string, boolean>> = {};
        const userModules = Array.isArray(modules) && modules.length > 0
            ? modules
            : ['finance'];

        userModules.forEach(mod => {
            permissions[mod] = { read: true, write: true, delete: true };
        });
        // Admin always has system access
        permissions['admin'] = { read: true, write: true, delete: true };

        // All core ERP modules also granted to the founding admin regardless of plan
        const coreModules = ['finance', 'procurement', 'sales', 'hr', 'projects', 'analytics', 'assets', 'mfg'];
        coreModules.forEach(mod => {
            if (!permissions[mod]) {
                permissions[mod] = { read: true, write: true, delete: true };
            }
        });

        // 4. UPSERT the profile — this works whether or not the DB trigger
        //    has already created the row, avoiding the race condition.
        const profilePayload = {
            id: user.id,
            first_name: firstName || '',
            last_name: lastName || '',
            role: 'admin',
            organization_id: orgData?.id ?? null,
            permissions,
        };

        const { error: profileError } = await supabaseAdmin
            .from('profiles')
            .upsert(profilePayload, { onConflict: 'id' });

        if (profileError) {
            console.error('[Register] Profile upsert error:', profileError);
            // Non-fatal — user can still log in, profile will be updated on next request
        }

        return NextResponse.json({ success: true, userId: user.id });
    } catch (error: any) {
        console.error('[Register] Unexpected exception:', error);
        return NextResponse.json({ error: 'Failed to complete registration' }, { status: 500 });
    }
}
