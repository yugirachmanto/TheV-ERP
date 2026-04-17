'use client';

import { useState, useEffect } from 'react';
import { formatDate } from '@/app/lib/settings';

export default function CustomersPage() {
    const [customers, setCustomers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showNewModal, setShowNewModal] = useState(false);
    const [newCustomer, setNewCustomer] = useState({ 
        customer_code: '', 
        customer_name: '', 
        customer_type: 'B2B',
        email: '',
        phone: '',
        npwp: '',
        billing_address: ''
    });

    const fetchCustomers = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/sales/customers');
            if (res.ok) {
                const data = await res.json();
                setCustomers(data);
            }
        } catch (error) {
            console.error('Failed to fetch customers:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCustomers();
    }, []);

    const [formError, setFormError] = useState<string | null>(null);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);
        try {
            const res = await fetch('/api/sales/customers', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newCustomer),
            });
            if (res.ok) {
                setShowNewModal(false);
                setNewCustomer({ 
                    customer_code: '', 
                    customer_name: '', 
                    customer_type: 'B2B',
                    email: '',
                    phone: '',
                    npwp: '',
                    billing_address: ''
                });
                fetchCustomers();
            } else {
                const data = await res.json();
                setFormError(data.error || 'Failed to create customer');
            }
        } catch (error: any) {
            console.error('Failed to create customer:', error);
            setFormError(error.message || 'An unexpected error occurred');
        }
    };

    return (
        <div className="admin-page">
            <header className="dashboard__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1>Customer Registry</h1>
                    <p className="text-secondary">Manage B2B and B2C client relationships and master data.</p>
                </div>
                <button 
                    onClick={() => {
                        const code = `CUST-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
                        setNewCustomer({ 
                            customer_code: code, 
                            customer_name: '', 
                            customer_type: 'B2B',
                            email: '',
                            phone: '',
                            npwp: '',
                            billing_address: ''
                        });
                        setShowNewModal(true);
                    }}
                    className="btn btn-primary"
                    style={{ padding: '10px 20px', borderRadius: '12px', fontWeight: 600 }}
                >
                    + Add Customer
                </button>
            </header>

            <div className="dashboard__content">
                <div className="panel">
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Code</th>
                                    <th>Customer Name</th>
                                    <th>Type</th>
                                    <th>Email / Phone</th>
                                    <th>NPWP (Tax ID)</th>
                                    <th>Status</th>
                                    <th>Registered</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={7} className="text-center py-8 text-secondary">Loading client base...</td></tr>
                                ) : customers.length > 0 ? (
                                    customers.map((c) => (
                                        <tr key={c.id}>
                                            <td><span className="badge badge-outline">{c.customer_code}</span></td>
                                            <td style={{ fontWeight: 600 }}>{c.customer_name}</td>
                                            <td><span style={{ fontSize: '12px', background: 'var(--bg-element)', padding: '4px 8px', borderRadius: '4px' }}>{c.customer_type}</span></td>
                                            <td>
                                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                    <span style={{ fontSize: '13px' }}>{c.email || '—'}</span>
                                                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{c.phone || ''}</span>
                                                </div>
                                            </td>
                                            <td>{c.npwp || <span className="text-muted">N/A</span>}</td>
                                            <td>
                                                <span className={`status-pill ${c.status === 'active' ? 'status-active' : 'status-inactive'}`}>
                                                    <span className="status-dot"></span>
                                                    {c.status.toUpperCase()}
                                                </span>
                                            </td>
                                            <td>{formatDate(c.created_at)}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan={7} className="text-center py-8 text-secondary">No customers found. Register your first client to start sales operations.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {showNewModal && (
                <div className="modal-overlay" onClick={() => setShowNewModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ width: '600px' }}>
                        <div className="modal-header">
                            <h2>Register New Customer</h2>
                            <button className="close-btn" onClick={() => setShowNewModal(false)}>&times;</button>
                        </div>
                        <form onSubmit={handleCreate} style={{ padding: '24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            {formError && (
                                <div style={{ gridColumn: 'span 2', padding: '12px 16px', borderRadius: '8px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)', fontSize: '14px' }}>
                                    ⚠️ {formError}
                                </div>
                            )}
                            <div className="form-group">
                                <label>Customer Code *</label>
                                <input 
                                    type="text" 
                                    value={newCustomer.customer_code} 
                                    onChange={(e) => setNewCustomer({ ...newCustomer, customer_code: e.target.value })} 
                                    required 
                                    placeholder="CUST-001"
                                    style={{ background: 'rgba(99, 102, 241, 0.05)', fontWeight: 700, color: 'var(--primary)' }}
                                />
                            </div>
                            <div className="form-group">
                                <label>Customer Name *</label>
                                <input 
                                    type="text" 
                                    value={newCustomer.customer_name} 
                                    onChange={(e) => setNewCustomer({ ...newCustomer, customer_name: e.target.value })} 
                                    required 
                                    placeholder="Company or Individual Name"
                                />
                            </div>
                            <div className="form-group">
                                <label>Customer Type</label>
                                <select 
                                    value={newCustomer.customer_type}
                                    onChange={(e) => setNewCustomer({ ...newCustomer, customer_type: e.target.value })}
                                    className="chat-input"
                                    style={{ height: '48px' }}
                                >
                                    <option value="B2B">B2B (Corporate)</option>
                                    <option value="B2C">B2C (Individual)</option>
                                    <option value="Government">Government</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label>NPWP (Indonesian Tax ID)</label>
                                <input 
                                    type="text" 
                                    value={newCustomer.npwp} 
                                    onChange={(e) => setNewCustomer({ ...newCustomer, npwp: e.target.value })} 
                                    placeholder="00.000.000.0-000.000"
                                />
                            </div>
                            <div className="form-group">
                                <label>Email Address</label>
                                <input 
                                    type="email" 
                                    value={newCustomer.email} 
                                    onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })} 
                                    placeholder="billing@client.com"
                                />
                            </div>
                            <div className="form-group">
                                <label>Phone Number</label>
                                <input 
                                    type="tel" 
                                    value={newCustomer.phone} 
                                    onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })} 
                                    placeholder="+62..."
                                />
                            </div>
                            <div className="form-group" style={{ gridColumn: 'span 2' }}>
                                <label>Billing Address</label>
                                <textarea 
                                    value={newCustomer.billing_address} 
                                    onChange={(e) => setNewCustomer({ ...newCustomer, billing_address: e.target.value })} 
                                    placeholder="Full billing address..."
                                />
                            </div>
                            <div style={{ marginTop: '12px', display: 'flex', gap: '12px', gridColumn: 'span 2' }}>
                                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Register Customer</button>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowNewModal(false)} style={{ flex: 1 }}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
