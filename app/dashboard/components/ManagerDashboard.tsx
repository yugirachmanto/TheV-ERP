import Link from 'next/link';
import { UserProfile } from '@/app/lib/permissions';

interface ManagerDashboardProps {
    profile: UserProfile;
    kpiData: {
        pendingApprovals: number;
        activeWorkOrders: number;
        openPOs: number;
        inventoryAlerts: number;
    };
}

export default function ManagerDashboard({ profile, kpiData }: ManagerDashboardProps) {
    const kpis = [
        { icon: '⏳', label: 'Pending Approvals', value: String(kpiData.pendingApprovals), color: 'amber', href: '/dashboard/procurement/purchasing' },
        { icon: '🏭', label: 'Active Work Orders', value: String(kpiData.activeWorkOrders), color: 'blue', href: '/dashboard/mfg/production' },
        { icon: '📋', label: 'Open Purchase Orders', value: String(kpiData.openPOs), color: 'purple', href: '/dashboard/procurement/purchasing' },
        { icon: '📦', label: 'Low Stock Alerts', value: String(kpiData.inventoryAlerts), color: 'rose', href: '/dashboard/procurement/inventory' },
    ];

    return (
        <>
            <div className="dashboard__header">
                <h1>Welcome, {profile.first_name || 'Manager'} 👋</h1>
                <p>Department overview — approvals, production status, and inventory health.</p>
            </div>

            <div className="dashboard__kpi-grid">
                {kpis.map((k, i) => (
                    <Link href={k.href} key={k.label} className="kpi-card" style={{ textDecoration: 'none', animationDelay: `${i * 0.07}s`, display: 'flex', flexDirection: 'column' }}>
                        <div className={`kpi-card__icon ${k.color}`}>{k.icon}</div>
                        <span className="kpi-card__label">{k.label}</span>
                        <span className="kpi-card__value">{k.value}</span>
                        <span style={{ fontSize: '11px', color: 'var(--accent)', marginTop: '8px' }}>View details →</span>
                    </Link>
                ))}
            </div>

            <div className="dashboard__panels">
                <div className="panel" style={{ animationDelay: '0.4s' }}>
                    <div className="panel__title">Quick Actions</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '8px 0' }}>
                        {[
                            { label: 'Review Purchase Orders', href: '/dashboard/procurement/purchasing' },
                            { label: 'View Production Orders', href: '/dashboard/mfg/production' },
                            { label: 'Check Inventory Levels', href: '/dashboard/procurement/inventory' },
                            { label: 'View Reports', href: '/dashboard/analytics/reports' },
                        ].map((item) => (
                            <Link key={item.href} href={item.href} className="btn btn-secondary" style={{ fontSize: '13px', textAlign: 'center' }}>
                                {item.label}
                            </Link>
                        ))}
                    </div>
                </div>
                <div className="panel" style={{ animationDelay: '0.5s' }}>
                    <div className="panel__title">Module Access</div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '13px', lineHeight: '1.6' }}>
                        As a Manager, you have read access to all core modules and can approve procurement and manufacturing actions. Contact your Admin to adjust permissions.
                    </p>
                </div>
            </div>
        </>
    );
}
