'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { formatCurrency } from '@/app/lib/settings';

export default function PNLReport() {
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

    if (loading && !data) return <div className="admin-page text-center py-20">Computing margins...</div>;

    const { revenue, expense, net_income, totals } = data;

    return (
        <div className="admin-page">
            <header className="dashboard__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <Link href="/dashboard/analytics/reports" className="text-secondary" style={{ fontSize: '12px' }}>← Back to Reports</Link>
                    <h1>Profit & Loss Statement</h1>
                    <p className="text-secondary">Summary of income and expenses for the current fiscal period.</p>
                </div>
                <button onClick={() => window.print()} className="btn btn-secondary">Print Report</button>
            </header>

            <div className="dashboard__content" id="report-printable">
                <div className="panel" style={{ padding: '40px' }}>
                    <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                        <h2 style={{ fontSize: '24px', margin: 0 }}>Statement of Income</h2>
                        <p className="text-secondary">As of {new Date().toLocaleDateString()}</p>
                    </div>

                    {/* Revenue Section */}
                    <section style={{ marginBottom: '32px' }}>
                        <h3 style={{ borderBottom: '2px solid var(--primary)', paddingBottom: '8px', marginBottom: '16px' }}>Operating Revenue</h3>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <tbody>
                                {revenue.map((acc: any) => (
                                    <tr key={acc.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                        <td style={{ padding: '12px 0' }}>{acc.account_name}</td>
                                        <td style={{ textAlign: 'right', padding: '12px 0' }}>{formatCurrency(acc.current_balance)}</td>
                                    </tr>
                                ))}
                                <tr>
                                    <td style={{ padding: '16px 0', fontWeight: 800 }}>Total Revenue</td>
                                    <td style={{ textAlign: 'right', padding: '16px 0', fontWeight: 800 }}>{formatCurrency(totals.revenue)}</td>
                                </tr>
                            </tbody>
                        </table>
                    </section>

                    {/* Expense Section */}
                    <section style={{ marginBottom: '32px' }}>
                        <h3 style={{ borderBottom: '2px solid #ef4444', paddingBottom: '8px', marginBottom: '16px' }}>Operating Expenses</h3>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <tbody>
                                {expense.map((acc: any) => (
                                    <tr key={acc.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                        <td style={{ padding: '12px 0' }}>{acc.account_name}</td>
                                        <td style={{ textAlign: 'right', padding: '12px 0' }}>{formatCurrency(acc.current_balance)}</td>
                                    </tr>
                                ))}
                                <tr>
                                    <td style={{ padding: '16px 0', fontWeight: 800 }}>Total Operating Expenses</td>
                                    <td style={{ textAlign: 'right', padding: '16px 0', fontWeight: 800 }}>{formatCurrency(totals.expense)}</td>
                                </tr>
                            </tbody>
                        </table>
                    </section>

                    {/* Net Income */}
                    <div style={{ 
                        marginTop: '48px', 
                        padding: '24px', 
                        background: net_income >= 0 ? '#dcfce7' : '#fee2e2', 
                        borderRadius: '12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                    }}>
                        <h2 style={{ margin: 0, fontSize: '22px' }}>Net Income / Profit</h2>
                        <div style={{ fontSize: '28px', fontWeight: 900, color: net_income >= 0 ? '#166534' : '#991b1b' }}>
                            {formatCurrency(net_income)}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
