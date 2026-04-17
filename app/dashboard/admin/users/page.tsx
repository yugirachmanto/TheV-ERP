import { createClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import InviteUserModal from './InviteUserModal';
import EditUserRole from './EditUserRole';
import { formatDate } from '@/app/lib/settings';

export const revalidate = 0;

export const metadata = {
    title: 'Users & Roles | d\'Virtue ERP',
    description: 'Manage system users and access roles',
};

const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function UsersPage() {
    const supabase = await createClient();

    // 1. Get current logged-in user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (!user || userError) {
        redirect('/');
    }

    // 2. Fetch requester's own profile to check role
    const { data: currentUserProfile } = await supabase
        .from('profiles')
        .select('id, role')
        .eq('id', user.id)
        .single();
    
    const currentUserRole = currentUserProfile?.role || 'user';

    // 3. Authorization check: Only admin or manager can access this page
    if (currentUserRole !== 'admin' && currentUserRole !== 'manager') {
        redirect('/dashboard');
    }

    // 4. Fetch ALL profiles using admin client (bypasses RLS)
    const { data: profiles, error } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching profiles:', error);
    }

    return (
        <div className="admin-page">
            <div className="dashboard__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1>Users & Roles</h1>
                    <p>Manage system access, roles, and profile information.</p>
                </div>
                <InviteUserModal />
            </div>

            <div className="panel">
                <div className="table-responsive">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>User</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Joined Date</th>
                                <th>Status</th>
                                <th style={{ textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {profiles && profiles.length > 0 ? (
                                profiles.map((profile) => {
                                    const isInvited = profile.status === 'invited';
                                    const displayName = (profile.first_name || profile.last_name)
                                        ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim()
                                        : 'Pending Setup';
                                    const initials = ((profile.first_name?.[0] || '') + (profile.last_name?.[0] || '')).toUpperCase() || '?';
                                    
                                    return (
                                        <tr key={profile.id} style={{ opacity: isInvited ? 0.7 : 1 }}>
                                            <td>
                                                <div className="user-cell">
                                                    <div className="user-avatar" style={{ 
                                                        background: isInvited ? 'var(--border-light)' : undefined,
                                                        color: isInvited ? 'var(--text-muted)' : undefined
                                                    }}>
                                                        {isInvited ? '✉' : initials}
                                                    </div>
                                                    <div>
                                                        <strong>{displayName}</strong>
                                                        <div className="user-subtext">ID: {profile.id.substring(0, 8)}...</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                                                    {profile.email || '—'}
                                                </span>
                                            </td>
                                            <td>
                                                <span className={`role-badge ${profile.role === 'admin' ? 'admin' : (profile.role === 'manager' ? 'manager' : '')}`}>
                                                    {profile.role || 'user'}
                                                </span>
                                            </td>
                                            <td>{formatDate(profile.created_at)}</td>
                                            <td>
                                                {isInvited ? (
                                                    <span className="status-badge" style={{ 
                                                        background: 'rgba(245, 158, 11, 0.1)', 
                                                        color: '#f59e0b', 
                                                        border: '1px solid rgba(245, 158, 11, 0.25)' 
                                                    }}>
                                                        Invited
                                                    </span>
                                                ) : (
                                                    <span className="status-badge active">Active</span>
                                                )}
                                            </td>
                                            <td style={{ textAlign: 'right' }}>
                                                <EditUserRole 
                                                    userProfile={profile} 
                                                    currentUserId={user.id}
                                                    currentUserRole={currentUserRole}
                                                />
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan={6} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                                        No users found. Invite your first user!
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
