'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function InviteUserModal() {
    const [isOpen, setIsOpen] = useState(false);
    const [email, setEmail] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [role, setRole] = useState('user');
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    const supabase = createClient();
    const router = useRouter();

    const handleInvite = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setErrorMsg('');
        setSuccessMsg('');

        // Note: In a real production app, inviting users usually requires 
        // a secure Server Action calling the Supabase Admin API with a Service Role key.
        // For this Phase 1 setup, we will simulate the creation by signing them up,
        // which triggers our database function to create their profile.

        // However, standard signUp auto-logs in the new user in the browser.
        // To prevent the admin from being logged out, we must use a workaround 
        // or a secure server route. For now, we will use a basic API route we will create.

        try {
            const res = await fetch('/api/admin/invite-user', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, firstName, lastName, role })
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to invite user');
            }

            setSuccessMsg('User invited successfully!');
            setTimeout(() => {
                setIsOpen(false);
                setSuccessMsg('');
                setEmail('');
                setFirstName('');
                setLastName('');
                router.refresh(); // Refresh the page to show the new user
            }, 1500);

        } catch (err: any) {
            setErrorMsg(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <button className="btn-primary" onClick={() => setIsOpen(true)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '8px' }}>
                    <line x1="12" y1="5" x2="12" y2="19"></line>
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                Invite User
            </button>

            {isOpen && (
                <div className="modal-overlay" onClick={() => !loading && setIsOpen(false)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Invite New User</h2>
                            <button className="modal-close" onClick={() => setIsOpen(false)}>&times;</button>
                        </div>

                        <form onSubmit={handleInvite} className="modal-body">
                            {errorMsg && <div className="alert-error">{errorMsg}</div>}
                            {successMsg && <div className="alert-success">{successMsg}</div>}

                            <div className="form-group">
                                <label>Email Address</label>
                                <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="colleague@dvirtue.com" />
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label>First Name</label>
                                    <input type="text" required value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="Jane" />
                                </div>
                                <div className="form-group">
                                    <label>Last Name</label>
                                    <input type="text" required value={lastName} onChange={e => setLastName(e.target.value)} placeholder="Doe" />
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Role</label>
                                <select value={role} onChange={e => setRole(e.target.value)}>
                                    <option value="user">User</option>
                                    <option value="manager">Manager</option>
                                    <option value="admin">System Admin</option>
                                </select>
                            </div>

                            <div className="modal-footer">
                                <button type="button" className="btn-secondary" onClick={() => setIsOpen(false)}>Cancel</button>
                                <button type="submit" className="btn-primary" disabled={loading}>
                                    {loading ? 'Inviting...' : 'Send Invite'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
