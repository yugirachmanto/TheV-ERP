import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize a Supabase client with the SERVICE ROLE key
// This bypasses RLS and should ONLY be used in secure server environments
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

        // 1. Invite the user via email using the Admin API
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.inviteUserByEmail(
            email,
            {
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

        // Note: The database trigger we created earlier (`handle_new_user`) 
        // will automatically catch this new user and insert them into the 
        // `profiles` table with the metadata we provided.

        // If we wanted to explicitly update the role (since the trigger defaults to 'user'), 
        // we do an explicit update using the Admin client to bypass RLS:
        if (role !== 'user' && authData?.user) {
            const { error: profileError } = await supabaseAdmin
                .from('profiles')
                .update({ role: role })
                .eq('id', authData.user.id);

            if (profileError) {
                console.error('Failed to update role in profile:', profileError);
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
