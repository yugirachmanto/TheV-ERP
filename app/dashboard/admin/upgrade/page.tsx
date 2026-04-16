'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function UpgradePlanPage() {
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        // Simulate an API call to record the lead
        await new Promise(resolve => setTimeout(resolve, 1500));
        setSuccess(true);
        setSubmitting(false);
    };

    return (
        <div className="admin-page">
            <header className="dashboard__header">
                <div>
                    <h1>Upgrade to d'Virtue Pro</h1>
                    <p className="text-secondary">Unlock enterprise-grade features including Advanced Manufacturing, full Financial Reporting, and unlimited User Invitations.</p>
                </div>
                <Link href="/dashboard" className="btn btn-secondary">← Back to Dashboard</Link>
            </header>

            <div className="dashboard__content">
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1.2fr) minmax(300px, 1fr)', gap: '32px', alignItems: 'start' }}>
                    
                    {/* Benefits Panel */}
                    <div className="panel" style={{ padding: '32px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
                            <div style={{ fontSize: '32px', background: 'var(--bg-raised)', height: '64px', width: '64px', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                🚀
                            </div>
                            <div>
                                <h2 style={{ fontSize: '24px', margin: 0, fontWeight: '700' }}>Pro Edition</h2>
                                <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>Tailored for scale</p>
                            </div>
                        </div>
                        
                        <div style={{ borderTop: '1px dashed var(--border-color)', margin: '24px 0' }}></div>
                        
                        <h3 style={{ fontSize: '14px', textTransform: 'uppercase', color: 'var(--primary)', letterSpacing: '0.1em', marginBottom: '20px' }}>What's Included:</h3>
                        
                        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {[
                                'Complete Advanced Manufacturing Module (WIP & BOMs)',
                                'Unlimited organizational user invitations & role management',
                                'Automated General Ledger workflows',
                                'Real-time Premium Analytics & Board Reports',
                                'Priority B2B Email & Live Chat Support'
                            ].map((feature, i) => (
                                <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '15px' }}>
                                    <span style={{ color: 'var(--accent-green)', fontWeight: 'bold' }}>✓</span> {feature}
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Contact Form Panel */}
                    <div className="panel" style={{ padding: '32px', background: 'var(--bg-raised)', border: '1px solid var(--border-light)' }}>
                        {success ? (
                            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                                <div style={{ fontSize: '48px', marginBottom: '16px' }}>✨</div>
                                <h2>Request Received!</h2>
                                <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', marginTop: '16px' }}>
                                    Thank you for your interest in upgrading. An enterprise account executive will review your organization details and contact you shortly with a tailored invoice setup.
                                </p>
                                <button onClick={() => router.push('/dashboard')} className="btn btn-primary" style={{ marginTop: '32px', width: '100%', padding: '12px' }}>
                                    Return to Dashboard
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit}>
                                <h3 style={{ marginBottom: '8px', fontSize: '20px' }}>Contact Enterprise Sales</h3>
                                <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px' }}>
                                    Tell us a bit about your organization and our team will get in touch with an upgrade plan and invoice.
                                </p>

                                <div className="form-group" style={{ marginBottom: '16px' }}>
                                    <label>Estimated Employee Count</label>
                                    <select style={inputStyle}>
                                        <option value="1-10">1 - 10 Employees</option>
                                        <option value="11-50">11 - 50 Employees</option>
                                        <option value="51-200">51 - 200 Employees</option>
                                        <option value="201+">201+ Employees</option>
                                    </select>
                                </div>
                                
                                <div className="form-group" style={{ marginBottom: '16px' }}>
                                    <label>Primary Use Case Goal</label>
                                    <select style={inputStyle}>
                                        <option value="manufacturing">Manufacturing & Supply Chain</option>
                                        <option value="finance">Finance & Auditing</option>
                                        <option value="complete">Complete Operations Suite</option>
                                    </select>
                                </div>

                                <div className="form-group" style={{ marginBottom: '24px' }}>
                                    <label>Additional Notes (Optional)</label>
                                    <textarea 
                                        placeholder="Any specific questions about invoicing or features?"
                                        style={{ ...inputStyle, minHeight: '80px', resize: 'vertical' }}
                                    />
                                </div>

                                <button 
                                    type="submit" 
                                    className="btn btn-primary" 
                                    disabled={submitting}
                                    style={{ width: '100%', padding: '14px', fontSize: '16px', fontWeight: 'bold' }}
                                >
                                    {submitting ? 'Sending Request...' : 'Send Upgrade Request'}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

const inputStyle = {
    width: '100%',
    padding: '10px 14px',
    borderRadius: '8px',
    border: '1px solid var(--border-light)',
    background: 'var(--bg-card)',
    color: 'var(--text-primary)',
    outline: 'none',
    fontSize: '14px'
};
