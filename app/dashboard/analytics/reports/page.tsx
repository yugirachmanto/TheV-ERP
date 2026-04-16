'use client';

import Link from 'next/link';

export default function ReportsHub() {
    const reportCategories = [
        {
            title: 'Finance',
            description: 'Core accounting reports for fiscal monitoring.',
            items: [
                { name: 'Profit & Loss (Income Statement)', href: '/dashboard/analytics/reports/pnl', icon: '📊' },
                { name: 'Balance Sheet', href: '/dashboard/analytics/reports/balance-sheet', icon: '⚖️' },
            ]
        },
        {
            title: 'Procurement & Inventory',
            description: 'Tracking physical assets and stock movements.',
            items: [
                { name: 'Inventory Valuation & Spend', href: '/dashboard/analytics/reports/inventory-valuation', icon: '📦' },
                { name: 'Purchase Order Trends', href: '/dashboard/analytics/reports/purchase-orders', icon: '🛒' },
            ]
        },
        {
            title: 'Manufacturing',
            description: 'Analyze production yield and resource utilization.',
            items: [
                { name: 'Production Efficiency', href: '/dashboard/analytics/reports/production-efficiency', icon: '🏭' },
                { name: 'Scrap & Quality Rates', href: '/dashboard/analytics/reports/manufacturing-quality', icon: '⚙️' },
            ]
        },
        {
            title: 'Sales & CRM',
            description: 'Analyze pipeline, revenue conversion, and customer orders.',
            items: [
                { name: 'Revenue Pipeline Summary', href: '/dashboard/analytics/reports/sales', icon: '📈' },
            ]
        },
        {
            title: 'Human Resources',
            description: 'Labor force metrics, payroll summary, and department allocations.',
            items: [
                { name: 'Headcount & Payroll', href: '/dashboard/analytics/reports/hr', icon: '👥' },
            ]
        },
        {
            title: 'Projects',
            description: 'Track project budgets, timelines, and profitability.',
            items: [
                { name: 'Project Budget Burn', href: '/dashboard/analytics/reports/projects', icon: '🗺️' },
            ]
        },
        {
            title: 'Assets',
            description: 'Fixed asset depreciation and maintenance logs.',
            items: [
                { name: 'Asset Depreciation Schedule', href: '/dashboard/analytics/reports/assets', icon: '🏢' },
            ]
        },
        {
            title: 'System & Audit',
            description: 'Audit logs corresponding to user actions and data security.',
            items: [
                { name: 'System Activity Log', href: '/dashboard/analytics/reports/system-audit', icon: '🛡️' },
            ]
        }
    ];

    return (
        <div className="admin-page">
            <header className="dashboard__header" style={{ padding: '24px 32px' }}>
                <h1>Reporting & Analytics</h1>
                <p className="text-secondary">Explore business performance through real-time data extracts across all ERP modules.</p>
            </header>

            <div className="dashboard__content" style={{ padding: '0 32px 32px 32px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '24px' }}>
                    {reportCategories.map((cat, i) => (
                        <div key={i} className="panel" style={{ display: 'flex', flexDirection: 'column' }}>
                            <div style={{ flex: 1 }}>
                                <h2 className="panel__title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    {cat.title}
                                </h2>
                                <p className="text-secondary" style={{ fontSize: '14px', marginBottom: '20px' }}>{cat.description}</p>
                            </div>
                            
                            <div style={{ display: 'grid', gap: '12px' }}>
                                {cat.items.map((item, j) => (
                                    <Link 
                                        key={j} 
                                        href={item.href}
                                        className="btn btn-secondary"
                                        style={{ 
                                            display: 'flex', 
                                            justifyContent: 'space-between', 
                                            alignItems: 'center',
                                            padding: '16px',
                                            textAlign: 'left',
                                            border: '1px solid var(--border-color)',
                                            background: 'var(--bg-element)'
                                        }}
                                    >
                                        <span style={{ fontWeight: 600 }}>
                                            <span style={{ marginRight: '10px' }}>{item.icon}</span> 
                                            {item.name}
                                        </span>
                                        <span style={{ color: 'var(--text-muted)' }}>→</span>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
