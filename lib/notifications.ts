import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export type NotificationType = 'info' | 'warning' | 'success' | 'error';
export type NotificationModule = 'crm' | 'procurement' | 'finance' | 'projects' | 'hr' | 'mfg' | 'assets' | 'admin' | 'system';

interface CreateNotificationParams {
    userId: string;
    title: string;
    message?: string;
    type?: NotificationType;
    module?: NotificationModule;
    actionUrl?: string;
    organizationId?: string;
}

/**
 * Create a notification for a specific user.
 * Use this on the server-side only (API routes).
 */
export async function createNotification({
    userId,
    title,
    message = '',
    type = 'info',
    module = 'system',
    actionUrl,
    organizationId,
}: CreateNotificationParams) {
    try {
        const { error } = await supabaseAdmin
            .from('notifications')
            .insert({
                user_id: userId,
                title,
                message,
                type,
                module,
                action_url: actionUrl,
                organization_id: organizationId || null,
            });

        if (error) {
            console.error('🔔 Notification insert failed:', error.message);
        }
    } catch (e: any) {
        console.error('🔔 Notification exception:', e.message);
    }
}

/**
 * Create notifications for multiple users at once.
 */
export async function createNotificationBulk(
    userIds: string[],
    title: string,
    message: string = '',
    type: NotificationType = 'info',
    module: NotificationModule = 'system',
    actionUrl?: string,
    organizationId?: string,
) {
    if (!userIds.length) return;

    const rows = userIds.map(uid => ({
        user_id: uid,
        title,
        message,
        type,
        module,
        action_url: actionUrl || null,
        organization_id: organizationId || null,
    }));

    try {
        const { error } = await supabaseAdmin
            .from('notifications')
            .insert(rows);

        if (error) {
            console.error('🔔 Bulk notification insert failed:', error.message);
        }
    } catch (e: any) {
        console.error('🔔 Bulk notification exception:', e.message);
    }
}

/**
 * Get all user IDs with a specific role in the organization.
 * Useful for sending notifications to "all finance users", etc.
 */
export async function getUsersByRole(role: string): Promise<string[]> {
    try {
        const { data, error } = await supabaseAdmin
            .from('profiles')
            .select('id')
            .eq('role', role);

        if (error || !data) return [];
        return data.map(u => u.id);
    } catch {
        return [];
    }
}

/**
 * Get the assigned user of a project.
 */
export async function getProjectAssignedUser(projectId: string): Promise<string | null> {
    try {
        const { data, error } = await supabaseAdmin
            .from('projects')
            .select('assigned_user_id')
            .eq('id', projectId)
            .single();

        if (error || !data) return null;
        return data.assigned_user_id || null;
    } catch {
        return null;
    }
}
