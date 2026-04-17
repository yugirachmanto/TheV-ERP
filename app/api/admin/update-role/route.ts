import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { recordAuditLog } from '@/lib/audit';
import { createNotification } from '@/lib/notifications';

// Initialize a Supabase client with the SERVICE ROLE key
const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
    try {
        const supabase = await createClient();
        
        // 1. Get current logged-in user
        const { data: { user: requester }, error: authError } = await supabase.auth.getUser();

        if (!requester || authError) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // 2. Fetch requester's own role from profiles
        const { data: requesterProfile, error: profileError } = await supabaseAdmin
            .from('profiles')
            .select('role')
            .eq('id', requester.id)
            .single();
        
        if (profileError || !requesterProfile) {
            return NextResponse.json({ error: 'User profile not found' }, { status: 404 });
        }

        const requesterRole = requesterProfile.role || 'user';

        // 3. Authorization check: STRICTLY ONLY ADMIN
        if (requesterRole !== 'admin') {
            return NextResponse.json({ error: 'Forbidden: Only system admins can change user roles' }, { status: 403 });
        }

        const { userId, newRole } = await request.json();

        if (!userId || !newRole) {
            return NextResponse.json({ error: 'Missing userId or newRole' }, { status: 400 });
        }

        // 4. Prevent self-editing of roles
        if (userId === requester.id) {
            return NextResponse.json({ error: 'Forbidden: You cannot change your own role' }, { status: 403 });
        }

        // 5. Fetch old role for audit trail
        const { data: targetProfile } = await supabaseAdmin
            .from('profiles')
            .select('role')
            .eq('id', userId)
            .single();

        // 6. Perform the update using admin client (to bypass RLS)
        const { error: updateError } = await supabaseAdmin
            .from('profiles')
            .update({ role: newRole })
            .eq('id', userId);

        if (updateError) {
            console.error('Failed to update role:', updateError);
            return NextResponse.json({ error: updateError.message }, { status: 500 });
        }

        // 7. Audit Log
        await recordAuditLog(
            requester.id,
            'USER_ROLE_CHANGED',
            'profiles',
            userId,
            { role: targetProfile?.role || 'unknown' },
            { role: newRole }
        );

        // Notification: notify the affected user
        await createNotification({
            userId: userId,
            title: `Your role has been updated`,
            message: `Changed from ${targetProfile?.role || 'unknown'} to ${newRole}`,
            type: 'warning',
            module: 'admin',
            actionUrl: '/dashboard/admin/users',
        });

        return NextResponse.json({ 
            success: true, 
            message: `Role updated successfully to ${newRole}` 
        });

    } catch (error: any) {
        console.error('API Error in update-role:', error);
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
