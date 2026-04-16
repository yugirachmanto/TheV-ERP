import Link from 'next/link';
import { UserProfile } from '@/app/lib/permissions';

interface AdminDashboardProps {
    profile: UserProfile;
    kpiData: {
        totalRevenue: string;
        openPOs: number;
        activeWorkOrders: number;
        overdueAR: string;
        totalUsers: number;
        productionYield: string;
    };
    recentActivity: { text: string; time: string }[];
}

export default function AdminDashboard({ profile, kpiData, recentActivity }: AdminDashboardProps) {
    const isFreeTier = !profile.plan_tier || profile.plan_tier === 'free';

    const kpis = [
        { icon: '💰', label: 'Total Revenue', value: kpiData.totalRevenue, color: 'purple' },
        { icon: '📋', label: 'Open Purchase Orders', value: String(kpiData.openPOs), color: 'blue' },
        { icon: '🏭', label: 'Active Work Orders', value: String(kpiData.activeWorkOrders), color: 'amber' },
        { icon: '⚠️', label: 'AR Overdue', value: kpiData.overdueAR, color: 'rose' },
        { icon: '👥', label: 'Total Users', value: String(kpiData.totalUsers), color: 'green' },
        { icon: '🎯', label: 'Production Yield', value: kpiData.productionYield, color: 'cyan' },
    ];

    return (
        <>
            {/* Header */}
            <div className="dashboard__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1>Welcome back, {profile.first_name || 'Admin'} 👋</h1>
                    <p>Here&apos;s your organization&apos;s full operational overview.</p>
                </div>
                {isFreeTier && (
                    <div className="plan-upgrade-nudge">
                        <span>🚀</span>
                        <div>
                            <strong>You&apos;re on the Free Plan</strong>
                            <p>Manufacturing module & user invitations are locked. Upgrade to unlock.</p>
                        </div>
                        <Link href="/dashboard/admin/upgrade" className="btn btn-primary" style={{ whiteSpace: 'nowrap', fontSize: '13px', padding: '8px 16px' }}>
                            Upgrade to Pro →
                        </Link>
                    </div>
                )}
            </div>

            {/* KPI Grid */}
            <div className="dashboard__kpi-grid">
                {kpis.map((k, i) => (
                    <div className="kpi-card" key={k.label} style={{ animationDelay: `${i * 0.07}s` }}>
                        <div className={`kpi-card__icon ${k.color}`}>{k.icon}</div>
                        <span className="kpi-card__label">{k.label}</span>
                        <span className="kpi-card__value">{k.value}</span>
                    </div>
                ))}
            </div>

            {/* Panels */}
            <div className="dashboard__panels">
                {/* Recent Activity */}
                <div className="panel" style={{ animationDelay: '0.4s' }}>
                    <div className="panel__title">Recent Activity</div>
                    <div className="activity-list">
                        {recentActivity.length > 0 ? recentActivity.map((a, i) => (
                            <div className="activity-item" key={i}>
                                <span className="activity-dot" />
                                <div>
                                    <div className="activity-item__text" dangerouslySetInnerHTML={{ __html: a.text }} />
                                    <div className="activity-item__time">{a.time}</div>
                                </div>
                            </div>
                        )) : (
                            <p style={{ color: 'var(--text-muted)', fontSize: '14px', padding: '16px 0' }}>No recent activity to display.</p>
                        )}
                    </div>
                </div>

                {/* Pro feature lock or quick links */}
                {isFreeTier ? (
                    <div className="panel" style={{ animationDelay: '0.5s' }}>
                        <div className="panel__title">Manufacturing Module</div>
                        <div className="plan-feature-lock">
                            <div className="plan-feature-lock__icon">🏭</div>
                            <h3>Pro Plan Feature</h3>
                            <p>The full Manufacturing module — including Bill of Materials, Production Orders, and WIP cost tracking — is available on the Pro plan.</p>
                            <Link href="/dashboard/admin/upgrade" className="btn btn-primary" style={{ marginTop: '8px', fontSize: '14px' }}>
                                Upgrade to Pro
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div className="panel" style={{ animationDelay: '0.5s' }}>
                        <div className="panel__title">Quick Actions</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '8px 0' }}>
                            {[
                                { label: '+ New Purchase Order', href: '/dashboard/procurement/purchasing' },
                                { label: '+ New Work Order', href: '/dashboard/mfg/production' },
                                { label: '+ New Journal Entry', href: '/dashboard/finance/gl' },
                                { label: 'View Users & Roles', href: '/dashboard/admin/users' },
                            ].map((item) => (
                                <Link key={item.href} href={item.href} className="btn btn-secondary" style={{ fontSize: '13px', textAlign: 'center' }}>
                                    {item.label}
                                </Link>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}
