'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function EditUserRole({ 
    userProfile, 
    currentUserId, 
    currentUserRole 
}: { 
    userProfile: any;
    currentUserId: string;
    currentUserRole: string;
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [role, setRole] = useState(userProfile.role || 'user');
    const [loading, setLoading] = useState(false);

    const router = useRouter();

    // Prevent self-editing of roles
    const isSelf = userProfile.id === currentUserId;

    const handleUpdateRole = async () => {
        if (role === userProfile.role) {
            setIsOpen(false);
            return;
        }

        setLoading(true);
        try {
            const response = await fetch('/api/admin/update-role', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    userId: userProfile.id,
                    newRole: role,
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'Failed to update role');
            }

            setIsOpen(false);
            router.refresh();
        } catch (error: any) {
            console.error('Failed to update role:', error.message);
            alert('Failed to update role: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    if (isSelf) return null;

    return (
        <div style={{ position: 'relative', display: 'inline-block' }}>
            <button
                className="btn-icon"
                title="Edit Role"
                onClick={() => setIsOpen(!isOpen)}
            >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 20h9"></path>
                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                </svg>
            </button>

            {isOpen && (
                <div style={{
                    position: 'absolute',
                    right: 0,
                    top: '100%',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-light)',
                    borderRadius: 'var(--radius-md)',
                    padding: '12px',
                    boxShadow: '0 10px 15px -3px rgba(0,0,0,0.2)',
                    zIndex: 500,
                    minWidth: '180px',
                    textAlign: 'left'
                }}>
                    <div style={{ marginBottom: '10px', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                        CHANGE ROLE
                    </div>
                    <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        style={{
                            width: '100%',
                            padding: '8px',
                            background: 'var(--bg-body)',
                            border: '1px solid var(--border-light)',
                            borderRadius: '4px',
                            color: 'var(--text-primary)',
                            marginBottom: '10px',
                            fontSize: '13px'
                        }}
                    >
                        <option value="user">User</option>
                        <option value="manager">Manager</option>
                        {currentUserRole === 'admin' && (
                            <option value="admin">System Admin</option>
                        )}
                    </select>

                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        <button
                            onClick={() => setIsOpen(false)}
                            style={{ background: 'none', border: 'none', fontSize: '12px', color: 'var(--text-muted)', cursor: 'pointer' }}
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleUpdateRole}
                            disabled={loading}
                            style={{ background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: '4px', padding: '4px 10px', fontSize: '12px', cursor: 'pointer' }}
                        >
                            {loading ? '...' : 'Save'}
                        </button>
                    </div>
                </div>
            )}

            {/* Click outside listener overlay */}
            {isOpen && (
                <div
                    style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9 }}
                    onClick={() => setIsOpen(false)}
                />
            )}
        </div>
    );
}
