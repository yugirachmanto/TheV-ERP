import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
    try {
        const { email, firstName, lastName, role } = await request.json();

        if (!email || !firstName || !lastName || !role) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            );
        }

        // Get the origin from the request headers for the redirect URL
        const origin = request.headers.get('origin') || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

        // 1. Invite the user via email using the Admin API
        //    redirectTo sends them to /auth/callback which exchanges the token,
        //    then redirects to /update-password for password setup
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.inviteUserByEmail(
            email,
            {
                redirectTo: `${origin}/auth/callback?next=/update-password`,
                data: {
                    first_name: firstName,
                    last_name: lastName,
                    role: role,
                }
            }
        );

        if (authError) {
            return NextResponse.json({ error: authError.message }, { status: 400 });
        }

        // 2. Ensure the profile row exists with the correct name and role.
        //    The DB trigger may have created it, but we update to be sure.
        if (authData?.user) {
            // Upsert: insert if trigger didn't fire, update if it did
            const { error: profileError } = await supabaseAdmin
                .from('profiles')
                .upsert({
                    id: authData.user.id,
                    first_name: firstName,
                    last_name: lastName,
                    role: role,
                    status: 'invited',
                }, { onConflict: 'id' });

            if (profileError) {
                console.error('Failed to upsert profile:', profileError);
            }
        }

        return NextResponse.json(
            { message: 'User invited successfully', user: authData.user },
            { status: 200 }
        );
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
