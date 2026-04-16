'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { formatCurrency, formatDate } from '@/app/lib/settings';

export default function TreasuryPage() {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/finance/treasury');
            if (res.ok) {
                const result = await res.json();
                setData(result);
            }
        } catch (error) {
            console.error('Failed to fetch treasury data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    if (loading && !data) {
        return <div className="admin-page"><div className="text-center py-20 text-secondary">Analyzing liquidity...</div></div>;
    }

    const { accounts, recent_activity, total_liquidity } = data || { accounts: [], recent_activity: [], total_liquidity: 0 };

    return (
        <div className="admin-page">
            <header className="dashboard__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1>Treasury & Liquidity</h1>
                    <p className="text-secondary">Monitor cash-on-hand, bank balances, and recent cash activity.</p>
                </div>
                <Link href="/dashboard/finance/gl" className="btn btn-secondary" style={{ padding: '10px 20px', borderRadius: '12px', fontWeight: 600 }}>
                    ← Back to General Ledger
                </Link>
            </header>

            <div className="dashboard__content">
                {/* Liquidity Counter */}
                <div className="panel" style={{ 
                    padding: '40px', 
                    textAlign: 'center', 
                    background: 'linear-gradient(135deg, var(--primary) 0%, #312e81 100%)', 
                    color: 'white',
                    border: 'none',
                    marginBottom: '32px'
                }}>
                    <p style={{ fontSize: '16px', opacity: 0.8, marginBottom: '8px' }}>Total Available Liquidity</p>
                    <h2 style={{ fontSize: '48px', fontWeight: 900 }}>{formatCurrency(total_liquidity)}</h2>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
                    {/* Bank Accounts */}
                    <div className="panel">
                        <h2 className="panel__title">Bank & Cash Accounts</h2>
                        <div className="table-responsive">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Account</th>
                                        <th className="text-right">Balance</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {accounts.map((acc: any) => (
                                        <tr key={acc.id}>
                                            <td>
                                                <div style={{ fontWeight: 600 }}>{acc.account_name}</div>
                                                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{acc.account_code}</div>
                                            </td>
                                            <td className="text-right" style={{ fontWeight: 700, color: acc.balance >= 0 ? 'var(--primary)' : '#ef4444' }}>
                                                {formatCurrency(acc.balance)}
                                            </td>
                                        </tr>
                                    ))}
                                    {accounts.length === 0 && (
                                        <tr><td colSpan={2} className="text-center py-8 text-secondary">No liquidity accounts identified. Mark specific CoA accounts as Cash/Bank.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Recent Movement */}
                    <div className="panel secondary-panel">
                        <h2 className="panel__title">Recent Cash Movement</h2>
                        <div className="table-responsive">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Ref / Description</th>
                                        <th className="text-right">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recent_activity.map((item: any) => (
                                        <tr key={item.id}>
                                            <td style={{ fontSize: '13px' }}>{formatDate(item.journal_entries.date)}</td>
                                            <td>
                                                <div style={{ fontWeight: 600, fontSize: '13px' }}>{item.journal_entries.reference_number}</div>
                                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                    {item.description}
                                                </div>
                                            </td>
                                            <td className="text-right" style={{ fontWeight: 600, color: item.debit > 0 ? '#10b981' : '#ef4444' }}>
                                                {item.debit > 0 ? `+ ${formatCurrency(item.debit)}` : `- ${formatCurrency(item.credit)}`}
                                            </td>
                                        </tr>
                                    ))}
                                    {recent_activity.length === 0 && (
                                        <tr><td colSpan={3} className="text-center py-8 text-secondary">No recent transactions.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
