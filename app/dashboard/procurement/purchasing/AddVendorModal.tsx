'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Portal from '@/components/Portal';

interface AddVendorModalProps {
    onRefresh?: () => void;
    onSuccess?: (vendor: any) => void;
    trigger?: React.ReactNode;
}

export default function AddVendorModal({ onRefresh, onSuccess, trigger }: AddVendorModalProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const router = useRouter();

    const [formData, setFormData] = useState({
        vendor_code: '',
        vendor_name: '',
        vendor_category: 'Raw Materials',
        tax_id: '',
        payment_terms: 'Net-30',
        contact_email: '',
        address: ''
    });

    const resetForm = () => {
        setFormData({
            vendor_code: '',
            vendor_name: '',
            vendor_category: 'Raw Materials',
            tax_id: '',
            payment_terms: 'Net-30',
            contact_email: '',
            address: ''
        });
        setError(null);
    };

    const handleInvite = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const res = await fetch('/api/procurement/vendors', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to create vendor');
            }

            setSuccess(true);
            
            // New logic to handle the created vendor and callback
            if (onSuccess) onSuccess(data.vendor);
            if (onRefresh) onRefresh();
            
            setTimeout(() => {
                setIsOpen(false);
                setSuccess(false);
                resetForm();
            }, 1000);

        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            {trigger ? (
                <div onClick={() => setIsOpen(true)} style={{ cursor: 'pointer' }}>{trigger}</div>
            ) : (
                <button className="btn-primary" onClick={() => setIsOpen(true)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '8px' }}>
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    Register New Vendor
                </button>
            )}

            {isOpen && (
                <Portal>
                    <div className="modal-overlay">
                        <div className="modal-content" style={{ maxWidth: '600px' }}>
                            <div className="modal-header">
                                <h2>Add New Vendor</h2>
                                <button className="modal-close" onClick={() => { setIsOpen(false); resetForm(); }}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                                </button>
                            </div>

                            <form onSubmit={handleInvite}>
                                {error && <div className="alert-error" style={{ marginBottom: '24px' }}>{error}</div>}
                                {success && <div className="alert-success" style={{ marginBottom: '24px' }}>Vendor registered successfully!</div>}

                                <div className="modal-body" style={{ padding: 0 }}>
                                    {/* Section 1: Business Identity */}
                                    <div style={{ marginBottom: '28px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', color: 'var(--primary)' }}>
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                                            <h3 style={{ fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0, fontWeight: 700 }}>1. Business Identity</h3>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '16px' }}>
                                            <div className="form-group">
                                                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Vendor Code</label>
                                                <input
                                                    type="text"
                                                    placeholder="VEN-001"
                                                    required
                                                    value={formData.vendor_code}
                                                    onChange={(e) => setFormData({ ...formData, vendor_code: e.target.value })}
                                                    style={{ height: '42px', background: 'var(--bg-root)', border: '1px solid var(--border-light)' }}
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Company Name</label>
                                                <input
                                                    type="text"
                                                    placeholder="Industrial Supplies Inc."
                                                    required
                                                    value={formData.vendor_name}
                                                    onChange={(e) => setFormData({ ...formData, vendor_name: e.target.value })}
                                                    style={{ height: '42px', background: 'var(--bg-root)', border: '1px solid var(--border-light)' }}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Section 2: Financial & Terms */}
                                    <div style={{ marginBottom: '28px', background: 'var(--bg-card)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-light)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', color: 'var(--primary)' }}>
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
                                            <h3 style={{ fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0, fontWeight: 700 }}>2. Finance & Terms</h3>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                                            <div className="form-group">
                                                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Category</label>
                                                <select
                                                    value={formData.vendor_category}
                                                    onChange={(e) => setFormData({ ...formData, vendor_category: e.target.value })}
                                                    style={{ height: '42px', appearance: 'none', background: 'var(--bg-surface)' }}
                                                >
                                                    <option value="Raw Materials">Raw Materials</option>
                                                    <option value="Services">Services</option>
                                                    <option value="Office Supplies">Office Supplies</option>
                                                    <option value="Finished Goods">Finished Goods</option>
                                                    <option value="Logistics">Logistics Provider</option>
                                                </select>
                                            </div>
                                            <div className="form-group">
                                                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Payment Terms</label>
                                                <select
                                                    value={formData.payment_terms}
                                                    onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })}
                                                    style={{ height: '42px', appearance: 'none', background: 'var(--bg-surface)' }}
                                                >
                                                    <option value="Net-30">Net-30</option>
                                                    <option value="Net-60">Net-60</option>
                                                    <option value="Net-15">Net-15</option>
                                                    <option value="COD">Cash on Delivery</option>
                                                    <option value="Due on Receipt">Due on Receipt</option>
                                                </select>
                                            </div>
                                            <div className="form-group">
                                                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Tax / Reg ID</label>
                                                <input
                                                    type="text"
                                                    placeholder="TX-12345678"
                                                    value={formData.tax_id}
                                                    onChange={(e) => setFormData({ ...formData, tax_id: e.target.value })}
                                                    style={{ height: '42px', background: 'var(--bg-surface)' }}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Section 3: Contact Details */}
                                    <div style={{ marginBottom: '8px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', color: 'var(--primary)' }}>
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                                            <h3 style={{ fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0, fontWeight: 700 }}>3. Communication</h3>
                                        </div>
                                        <div className="form-group" style={{ marginBottom: '16px' }}>
                                            <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Primary Email</label>
                                            <input
                                                type="email"
                                                placeholder="sales@vendor.com"
                                                value={formData.contact_email}
                                                onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                                                style={{ height: '42px', background: 'var(--bg-root)' }}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Registered Address</label>
                                            <textarea
                                                placeholder="Suite 100, Global Park, NY 10001"
                                                rows={2}
                                                value={formData.address}
                                                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                                style={{
                                                    width: '100%',
                                                    padding: '12px 14px',
                                                    borderRadius: '10px',
                                                    border: '1px solid var(--border-light)',
                                                    background: 'var(--bg-root)',
                                                    color: 'var(--text-primary)',
                                                    outline: 'none',
                                                    resize: 'none',
                                                    fontSize: '14px',
                                                    fontFamily: 'inherit'
                                                }}
                                            ></textarea>
                                        </div>
                                    </div>
                                </div>

                                <div className="modal-footer" style={{ marginTop: '32px', borderTop: '1px solid var(--border-light)', paddingTop: '20px' }}>
                                    <button type="button" className="btn-secondary" onClick={() => setIsOpen(false)} style={{ padding: '10px 24px' }}>Discard</button>
                                    <button type="submit" className="btn-primary" disabled={loading} style={{ padding: '10px 32px' }}>
                                        {loading ? 'Processing...' : 'Register Vendor'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </Portal>
            )}
        </>
    );
}
