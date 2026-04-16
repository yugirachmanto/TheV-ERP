'use client';

import { useState, useEffect } from 'react';
import { getSystemSettings, formatCurrency, formatDate } from '@/app/lib/settings';

export default function APPage() {
    const [invoices, setInvoices] = useState<any[]>([]);
    const [orders, setOrders] = useState<any[]>([]);
    const [accounts, setAccounts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [systemSettings, setSystemSettings] = useState<any>({ currency_symbol: 'Rp', currency_code: 'IDR' });
    
    // Payment specific state
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
    const [paymentAccount, setPaymentAccount] = useState('');
    const [apAccount, setApAccount] = useState('');
    const [paymentError, setPaymentError] = useState('');

    const fetchData = async () => {
        setLoading(true);
        try {
            const [iRes, oRes, cRes, sData] = await Promise.all([
                fetch('/api/finance/ap/invoices'),
                fetch('/api/procurement/orders'),
                fetch('/api/finance/gl/coa'),
                getSystemSettings()
            ]);
            
            if (iRes.ok) {
                const iData = await iRes.json();
                if (Array.isArray(iData)) setInvoices(iData);
            }
            if (oRes.ok) {
                const oData = await oRes.json();
                if (Array.isArray(oData)) {
                    setOrders(oData.filter((o: any) => o.status === 'closed' || o.status === 'approved'));
                }
            }
            if (cRes.ok) {
                const cData = await cRes.json();
                if (Array.isArray(cData)) {
                    setAccounts(cData.filter((a: any) => a.is_active));
                    
                    // Auto-select defaults trying to match names
                    const defaultAP = cData.find((a: any) => a.account_name.toLowerCase().includes('payable') && a.account_type === 'Liability');
                    const defaultCash = cData.find((a: any) => (a.account_name.toLowerCase().includes('cash') || a.account_name.toLowerCase().includes('bank')) && a.account_type === 'Asset');
                    
                    if (defaultAP) setApAccount(defaultAP.id);
                    if (defaultCash) setPaymentAccount(defaultCash.id);
                }
            }
            setSystemSettings(sData);
        } catch (error) {
            console.error('Failed to fetch AP data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const generateInvoice = async (order: any) => {
        setLoading(true);
        try {
            const res = await fetch('/api/finance/ap/invoices', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    po_id: order.id,
                    vendor_id: order.vendor_id,
                    total_amount: order.total_amount
                }),
            });

            if (res.ok) {
                fetchData();
            } else {
                const err = await res.json();
                alert(err.error || 'Failed to generate invoice');
            }
        } catch (error) {
            console.error('Invoice generation error:', error);
        } finally {
            setLoading(false);
        }
    };

    const processPayment = async (e: React.FormEvent) => {
        e.preventDefault();
        setPaymentError('');

        if (!paymentAccount || !apAccount) {
            setPaymentError('Both Payment (Bank/Cash) and Liability (AP) accounts must be selected to process.');
            return;
        }

        setLoading(true);
        try {
            const res = await fetch('/api/finance/ap/pay', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    invoice_id: selectedInvoice.id,
                    payment_account_id: paymentAccount,
                    ap_account_id: apAccount
                }),
            });

            if (res.ok) {
                const data = await res.json();
                alert(`Payment processed! Journal reference: ${data.journal_ref}`);
                setShowPaymentModal(false);
                fetchData();
            } else {
                const err = await res.json();
                setPaymentError(err.error || 'Failed to process payment');
            }
        } catch (error) {
            setPaymentError('Critical error during payment processing.');
        } finally {
            setLoading(false);
        }
    };

    const openPaymentModal = (invoice: any) => {
        setSelectedInvoice(invoice);
        setShowPaymentModal(true);
    };

    return (
        <div className="admin-page">
            <header className="dashboard__header">
                <div>
                    <h1>Accounts Payable (AP)</h1>
                    <p className="text-secondary">Process vendor invoices, register payments, and manage automated ledger mapping.</p>
                </div>
            </header>

            <div className="dashboard__content" style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '24px' }}>
                <div className="panel">
                    <h2 className="panel__title">Vendor Invoices (Payables)</h2>
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Invoice #</th>
                                    <th>Vendor</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                    <th className="text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading && invoices.length === 0 ? (
                                    <tr><td colSpan={5} className="text-center py-8">Loading invoices...</td></tr>
                                ) : invoices.length > 0 ? (
                                    invoices.map((inv) => (
                                        <tr key={inv.id}>
                                            <td><span className="badge badge-outline">{inv.invoice_number}</span></td>
                                            <td style={{ fontWeight: 600 }}>{inv.vendors?.vendor_name}</td>
                                            <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                                                {formatCurrency(inv.total_amount, systemSettings.currency_symbol, systemSettings.currency_code)}
                                            </td>
                                            <td>
                                                <span className={`status-pill ${inv.status === 'paid' ? 'status-active' : 'status-inactive'}`}>
                                                    <span className="status-dot"></span>
                                                    {inv.status.toUpperCase()}
                                                </span>
                                            </td>
                                            <td className="text-right">
                                                {inv.status !== 'paid' && (
                                                    <button 
                                                        className="btn btn-primary" 
                                                        style={{ padding: '6px 12px', fontSize: '12px' }}
                                                        onClick={() => openPaymentModal(inv)}
                                                    >
                                                        Pay & Settle
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan={5} className="text-center py-8 text-secondary">No invoices generated yet.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="panel secondary-panel">
                    <h2 className="panel__title">Orders Pending Invoicing</h2>
                    <p className="text-secondary" style={{ marginBottom: '16px', fontSize: '13px' }}>Generate AP invoices from approved Purchase Orders.</p>
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Order #</th>
                                    <th>Vendor</th>
                                    <th className="text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading && orders.length === 0 ? (
                                    <tr><td colSpan={3} className="text-center py-8">Scanning POs...</td></tr>
                                ) : orders.filter(o => !invoices.some(i => i.po_id === o.id)).length > 0 ? (
                                    orders.filter(o => !invoices.some(i => i.po_id === o.id)).map((o) => (
                                        <tr key={o.id}>
                                            <td>{o.po_number}</td>
                                            <td>
                                                <div style={{ fontWeight: 600 }}>{o.vendors?.vendor_name}</div>
                                                <div style={{ fontSize: '11px', color: 'var(--primary)' }}>{formatCurrency(o.total_amount, systemSettings.currency_symbol, systemSettings.currency_code)}</div>
                                            </td>
                                            <td className="text-right">
                                                <button className="btn-icon" title="Generate Invoice" onClick={() => generateInvoice(o)}>
                                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
                                                    </svg>
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan={3} className="text-center py-8 text-secondary">All orders invoiced.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Payment Orchestrator Modal */}
            {showPaymentModal && selectedInvoice && (
                <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ width: '500px' }}>
                        <div className="modal-header">
                            <h2>Process Invoice Payment</h2>
                            <button className="close-btn" onClick={() => setShowPaymentModal(false)}>&times;</button>
                        </div>
                        <form onSubmit={processPayment} style={{ padding: '24px' }}>
                            <div style={{ background: 'var(--bg-element)', padding: '16px', borderRadius: '12px', marginBottom: '24px', textAlign: 'center' }}>
                                <p className="text-secondary" style={{ fontSize: '13px', marginBottom: '8px' }}>Amount Due ({selectedInvoice.invoice_number})</p>
                                <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--primary)' }}>
                                    {formatCurrency(selectedInvoice.total_amount, systemSettings.currency_symbol, systemSettings.currency_code)}
                                </div>
                            </div>

                            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                                This action will permanently settle the invoice and generate an automated, balanced Double-Entry Journal record in the General Ledger.
                            </p>

                            <div className="form-group" style={{ marginBottom: '16px' }}>
                                <label>Payment Origin (Credit to Asset)</label>
                                <select 
                                    value={paymentAccount} 
                                    onChange={(e) => setPaymentAccount(e.target.value)} 
                                    required
                                    style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-light)' }}
                                >
                                    <option value="">Select Cash/Bank Account...</option>
                                    {accounts.filter(a => a.account_type === 'Asset').map(acc => (
                                        <option key={acc.id} value={acc.id}>{acc.account_code} - {acc.account_name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group" style={{ marginBottom: '24px' }}>
                                <label>Liability Settled (Debit to Liability)</label>
                                <select 
                                    value={apAccount} 
                                    onChange={(e) => setApAccount(e.target.value)} 
                                    required
                                    style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-light)' }}
                                >
                                    <option value="">Select Accounts Payable Account...</option>
                                    {accounts.filter(a => a.account_type === 'Liability').map(acc => (
                                        <option key={acc.id} value={acc.id}>{acc.account_code} - {acc.account_name}</option>
                                    ))}
                                </select>
                            </div>

                            {paymentError && (
                                <div style={{ background: '#ef444415', color: '#ef4444', padding: '12px', borderRadius: '8px', marginBottom: '24px', fontSize: '13px' }}>
                                    {paymentError}
                                </div>
                            )}

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button type="submit" className="btn btn-primary" disabled={loading} style={{ flex: 1, padding: '12px', borderRadius: '8px' }}>
                                    {loading ? 'Processing...' : 'Confirm & Post to Ledger'}
                                </button>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowPaymentModal(false)} style={{ flex: 1, padding: '12px', borderRadius: '8px' }}>
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
