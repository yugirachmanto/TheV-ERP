'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { formatCurrency } from '@/app/lib/settings';

export default function GLDashboard() {
    const [summary, setSummary] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/finance/gl/summary');
            if (res.ok) {
                const data = await res.json();
                setSummary(data);
            }
        } catch (error) {
            console.error('Failed to fetch GL summary:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    if (loading && !summary) {
        return <div className="admin-page"><div className="text-center py-20 text-secondary">Loading financial summaries...</div></div>;
    }

    const { accounts, totals } = summary || { accounts: [], totals: { assets: 0, liabilities: 0, equity: 0, is_balanced: true } };

    return (
        <div className="admin-page">
            <header className="dashboard__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1>General Ledger</h1>
                    <p className="text-secondary">Central control for financial integrity and trial balance monitoring.</p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <Link href="/dashboard/finance/gl/journal" className="btn btn-secondary" style={{ padding: '10px 20px', borderRadius: '12px', fontWeight: 600 }}>
                        Journal Entries
                    </Link>
                    <Link href="/dashboard/finance/gl/coa" className="btn btn-primary" style={{ padding: '10px 20px', borderRadius: '12px', fontWeight: 600 }}>
                        Chart of Accounts
                    </Link>
                </div>
            </header>

            <div className="dashboard__content">
                {/* Scorecards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px', marginBottom: '32px' }}>
                    <div className="panel" style={{ textAlign: 'center', padding: '32px' }}>
                        <p className="text-secondary" style={{ fontSize: '14px', marginBottom: '8px' }}>Total Assets</p>
                        <h2 style={{ fontSize: '32px', fontWeight: 800, color: 'var(--primary)' }}>{formatCurrency(totals.assets)}</h2>
                    </div>
                    <div className="panel" style={{ textAlign: 'center', padding: '32px' }}>
                        <p className="text-secondary" style={{ fontSize: '14px', marginBottom: '8px' }}>Total Liabilities</p>
                        <h2 style={{ fontSize: '32px', fontWeight: 800, color: '#ef4444' }}>{formatCurrency(totals.liabilities)}</h2>
                    </div>
                    <div className="panel" style={{ textAlign: 'center', padding: '32px' }}>
                        <p className="text-secondary" style={{ fontSize: '14px', marginBottom: '8px' }}>Consolidated Equity</p>
                        <h2 style={{ fontSize: '32px', fontWeight: 800, color: '#10b981' }}>{formatCurrency(totals.equity)}</h2>
                    </div>
                </div>

                {/* Ledger Status */}
                <div className="panel" style={{ 
                    marginBottom: '32px', 
                    padding: '16px 24px', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'space-between',
                    background: totals.is_balanced ? '#dcfce7' : '#fee2e2',
                    border: 'none'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ 
                            width: '12px', height: '12px', borderRadius: '50%', 
                            background: totals.is_balanced ? '#10b981' : '#ef4444' 
                        }}></div>
                        <span style={{ fontWeight: 600, color: totals.is_balanced ? '#166534' : '#991b1b' }}>
                            {totals.is_balanced ? 'Sub-ledgers are balanced.' : 'Warning: Ledger is out of balance. Check journal entries.'}
                        </span>
                    </div>
                    <span className="text-secondary" style={{ fontSize: '12px' }}>Last computed: just now</span>
                </div>

                {/* Trial Balance Table */}
                <div className="panel">
                    <h2 className="panel__title">Real-time Trial Balance</h2>
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Code</th>
                                    <th>Account Name</th>
                                    <th>Type</th>
                                    <th className="text-right">Total Debit</th>
                                    <th className="text-right">Total Credit</th>
                                    <th className="text-right">Current Balance</th>
                                </tr>
                            </thead>
                            <tbody>
                                {accounts.map((acc: any) => (
                                    <tr key={acc.id}>
                                        <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{acc.account_code}</td>
                                        <td>{acc.account_name}</td>
                                        <td><span className="badge badge-outline">{acc.account_type}</span></td>
                                        <td className="text-right">{formatCurrency(acc.debit_total)}</td>
                                        <td className="text-right">{formatCurrency(acc.credit_total)}</td>
                                        <td className="text-right" style={{ fontWeight: 700 }}>
                                            {formatCurrency(acc.current_balance)}
                                        </td>
                                    </tr>
                                ))}
                                {accounts.length === 0 && (
                                    <tr><td colSpan={6} className="text-center py-8 text-secondary">No activity detected in the Chart of Accounts.</td></tr>
                                )}
                            </tbody>
                            {accounts.length > 0 && (
                                <tfoot style={{ borderTop: '2px solid var(--border-color)', fontWeight: 800 }}>
                                    <tr>
                                        <td colSpan={3} className="text-right" style={{ padding: '16px' }}>Ledger Totals:</td>
                                        <td className="text-right" style={{ padding: '16px' }}>{formatCurrency(accounts.reduce((s: any, a: any) => s + a.debit_total, 0))}</td>
                                        <td className="text-right" style={{ padding: '16px' }}>{formatCurrency(accounts.reduce((s: any, a: any) => s + a.credit_total, 0))}</td>
                                        <td></td>
                                    </tr>
                                </tfoot>
                            )}
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}
