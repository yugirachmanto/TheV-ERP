import Link from 'next/link';
import { UserProfile } from '@/app/lib/permissions';

interface StaffDashboardProps {
    profile: UserProfile;
    kpiData: {
        myWorkOrders: number;
        myPOs: number;
    };
}

export default function StaffDashboard({ profile, kpiData }: StaffDashboardProps) {
    return (
        <>
            <div className="dashboard__header">
                <h1>Hi, {profile.first_name || 'there'} 👋</h1>
                <p>Your personal workspace — your assigned tasks and actions.</p>
            </div>

            <div className="dashboard__kpi-grid">
                <div className="kpi-card" style={{ animationDelay: '0s' }}>
                    <div className="kpi-card__icon blue">🏭</div>
                    <span className="kpi-card__label">My Work Orders</span>
                    <span className="kpi-card__value">{kpiData.myWorkOrders}</span>
                </div>
                <div className="kpi-card" style={{ animationDelay: '0.07s' }}>
                    <div className="kpi-card__icon purple">📋</div>
                    <span className="kpi-card__label">My Purchase Orders</span>
                    <span className="kpi-card__value">{kpiData.myPOs}</span>
                </div>
            </div>

            <div className="dashboard__panels">
                <div className="panel" style={{ animationDelay: '0.3s' }}>
                    <div className="panel__title">My Quick Actions</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '8px 0' }}>
                        {[
                            { label: 'View My Work Orders', href: '/dashboard/mfg/production' },
                            { label: 'Raise a Purchase Order', href: '/dashboard/procurement/purchasing' },
                            { label: 'Check Inventory', href: '/dashboard/procurement/inventory' },
                        ].map((item) => (
                            <Link key={item.href} href={item.href} className="btn btn-secondary" style={{ fontSize: '13px', textAlign: 'center' }}>
                                {item.label}
                            </Link>
                        ))}
                    </div>
                </div>
                <div className="panel" style={{ animationDelay: '0.4s' }}>
                    <div className="panel__title">Need Help?</div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '13px', lineHeight: '1.6' }}>
                        Contact your manager or system administrator to unlock additional modules or request permissions.
                    </p>
                </div>
            </div>
        </>
    );
}
