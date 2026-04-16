'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { formatCurrency } from '@/app/lib/settings';

export default function BalanceSheetReport() {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const res = await fetch('/api/analytics/financials');
                if (res.ok) {
                    const result = await res.json();
                    setData(result);
                }
            } catch (error) {
                console.error('Failed to fetch financials:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    if (loading && !data) return <div className="admin-page text-center py-20">Formatting ledger...</div>;

    const { assets, liabilities, equity, net_income, totals } = data;

    return (
        <div className="admin-page">
            <header className="dashboard__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <Link href="/dashboard/analytics/reports" className="text-secondary" style={{ fontSize: '12px' }}>← Back to Reports</Link>
                    <h1>Balance Sheet</h1>
                    <p className="text-secondary">A snapshot of your company&apos;s financial position at a single point in time.</p>
                </div>
                <button onClick={() => window.print()} className="btn btn-secondary">Print Report</button>
            </header>

            <div className="dashboard__content" id="report-printable">
                <div className="panel" style={{ padding: '40px' }}>
                    <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                        <h2 style={{ fontSize: '24px', margin: 0 }}>Statement of Financial Position</h2>
                        <p className="text-secondary">As of {new Date().toLocaleDateString()}</p>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '60px' }}>
                        {/* ASSETS COLUMN */}
                        <div>
                            <h3 style={{ borderBottom: '2px solid var(--primary)', paddingBottom: '8px', marginBottom: '16px' }}>ASSETS</h3>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <tbody>
                                    {assets.map((acc: any) => (
                                        <tr key={acc.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                            <td style={{ padding: '12px 0' }}>{acc.account_name}</td>
                                            <td style={{ textAlign: 'right', padding: '12px 0' }}>{formatCurrency(acc.current_balance)}</td>
                                        </tr>
                                    ))}
                                    <tr style={{ background: 'var(--bg-element)', fontWeight: 800 }}>
                                        <td style={{ padding: '16px 8px' }}>TOTAL ASSETS</td>
                                        <td style={{ textAlign: 'right', padding: '16px 8px' }}>{formatCurrency(totals.assets)}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        {/* LIABILITIES & EQUITY COLUMN */}
                        <div>
                            <h3 style={{ borderBottom: '2px solid #ef4444', paddingBottom: '8px', marginBottom: '16px' }}>LIABILITIES & EQUITY</h3>
                            
                            <h4 style={{ fontSize: '12px', opacity: 0.6, textTransform: 'uppercase', marginBottom: '8px' }}>Liabilities</h4>
                            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '24px' }}>
                                <tbody>
                                    {liabilities.map((acc: any) => (
                                        <tr key={acc.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                            <td style={{ padding: '12px 0' }}>{acc.account_name}</td>
                                            <td style={{ textAlign: 'right', padding: '12px 0' }}>{formatCurrency(acc.current_balance)}</td>
                                        </tr>
                                    ))}
                                    <tr style={{ fontWeight: 600 }}>
                                        <td style={{ padding: '12px 0' }}>Total Liabilities</td>
                                        <td style={{ textAlign: 'right', padding: '12px 0' }}>{formatCurrency(totals.liabilities)}</td>
                                    </tr>
                                </tbody>
                            </table>

                            <h4 style={{ fontSize: '12px', opacity: 0.6, textTransform: 'uppercase', marginBottom: '8px' }}>Equity</h4>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <tbody>
                                    {equity.map((acc: any) => (
                                        <tr key={acc.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                            <td style={{ padding: '12px 0' }}>{acc.account_name}</td>
                                            <td style={{ textAlign: 'right', padding: '12px 0' }}>{formatCurrency(acc.current_balance)}</td>
                                        </tr>
                                    ))}
                                    <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--primary)' }}>
                                        <td style={{ padding: '12px 0' }}>Current Period Earnings (Net Income)</td>
                                        <td style={{ textAlign: 'right', padding: '12px 0' }}>{formatCurrency(net_income)}</td>
                                    </tr>
                                    <tr style={{ background: 'var(--bg-element)', fontWeight: 800 }}>
                                        <td style={{ padding: '16px 8px' }}>TOTAL LIABILITIES & EQUITY</td>
                                        <td style={{ textAlign: 'right', padding: '16px 8px' }}>{formatCurrency(totals.liabilities + totals.equity)}</td>
                                    </tr>
                                </tbody>
                            </table>
                            {/* Integrity Check */}
                            <div style={{ marginTop: '32px', textAlign: 'right', fontSize: '12px', opacity: 0.5 }}>
                                {Math.abs(totals.assets - (totals.liabilities + totals.equity)) < 0.01 
                                    ? '✓ Ledger is balanced.' 
                                    : '⚠ OUT OF BALANCE: Check GL Entries.'}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
