'use client';

import { useState, useEffect } from 'react';

export default function OrganizationsPage() {
    const [organizations, setOrganizations] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showNewModal, setShowNewModal] = useState(false);
    const [newOrg, setNewOrg] = useState({ name: '', tax_id: '', address: '', website: '' });

    const fetchOrgs = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/organizations');
            if (res.ok) {
                const data = await res.json();
                setOrganizations(data);
            }
        } catch (error) {
            console.error('Failed to fetch organizations:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrgs();
    }, []);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/admin/organizations', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newOrg),
            });
            if (res.ok) {
                setShowNewModal(false);
                setNewOrg({ name: '', tax_id: '', address: '', website: '' });
                fetchOrgs();
            }
        } catch (error) {
            console.error('Failed to create organization:', error);
        }
    };

    return (
        <div className="admin-page">
            <header className="dashboard__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1>Organizations & Tenancy</h1>
                    <p className="text-secondary">Manage multi-tenant company structures and isolation.</p>
                </div>
                <button 
                    onClick={() => setShowNewModal(true)}
                    className="btn btn-primary"
                    style={{ padding: '10px 20px', borderRadius: '12px', fontWeight: 600 }}
                >
                    + New Organization
                </button>
            </header>

            <div className="dashboard__content">
                <div className="panel">
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Organization Name</th>
                                    <th>Tax ID / NPWP</th>
                                    <th>Website</th>
                                    <th>Status</th>
                                    <th>Created At</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={5} className="text-center py-8 text-secondary">Loading organizations...</td></tr>
                                ) : organizations.length > 0 ? (
                                    organizations.map((org) => (
                                        <tr key={org.id}>
                                            <td style={{ fontWeight: 600 }}>{org.name}</td>
                                            <td>{org.tax_id || <span className="text-muted">N/A</span>}</td>
                                            <td>{org.website || <span className="text-muted">N/A</span>}</td>
                                            <td>
                                                <span className={`status-pill ${org.is_active ? 'status-active' : 'status-inactive'}`}>
                                                    <span className="status-dot"></span>
                                                    {org.is_active ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                            <td>{new Date(org.created_at).toLocaleDateString()}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan={5} className="text-center py-8 text-secondary">No organizations found. Establish your first tenant company.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {showNewModal && (
                <div className="modal-overlay" onClick={() => setShowNewModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ width: '500px' }}>
                        <div className="modal-header">
                            <h2>Establish New Organization</h2>
                            <button className="close-btn" onClick={() => setShowNewModal(false)}>&times;</button>
                        </div>
                        <form onSubmit={handleCreate} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div className="form-group">
                                <label>Organization Name *</label>
                                <input 
                                    type="text" 
                                    value={newOrg.name} 
                                    onChange={(e) => setNewOrg({ ...newOrg, name: e.target.value })} 
                                    required 
                                    placeholder="e.g. Acme Corp Indonesia"
                                />
                            </div>
                            <div className="form-group">
                                <label>Tax ID (NPWP)</label>
                                <input 
                                    type="text" 
                                    value={newOrg.tax_id} 
                                    onChange={(e) => setNewOrg({ ...newOrg, tax_id: e.target.value })} 
                                    placeholder="00.000.000.0-000.000"
                                />
                            </div>
                            <div className="form-group">
                                <label>Website</label>
                                <input 
                                    type="url" 
                                    value={newOrg.website} 
                                    onChange={(e) => setNewOrg({ ...newOrg, website: e.target.value })} 
                                    placeholder="https://acme.co.id"
                                />
                            </div>
                            <div className="form-group">
                                <label>Business Address</label>
                                <textarea 
                                    value={newOrg.address} 
                                    onChange={(e) => setNewOrg({ ...newOrg, address: e.target.value })} 
                                    placeholder="Full office address..."
                                />
                            </div>
                            <div style={{ marginTop: '12px', display: 'flex', gap: '12px' }}>
                                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Register Organization</button>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowNewModal(false)} style={{ flex: 1 }}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
