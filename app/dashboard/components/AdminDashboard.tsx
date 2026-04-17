import Link from 'next/link';
import { UserProfile } from '@/app/lib/permissions';
import { DollarSign, Users, ShoppingCart, Package, TrendingUp, Activity, Bell } from 'lucide-react';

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

    return (
        <div className="w-full">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                        Welcome back, {profile.first_name || 'Admin'} 👋
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                        Here&apos;s your organization&apos;s full operational overview.
                    </p>
                </div>
                
                {isFreeTier && (
                    <div className="flex items-center gap-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-3 rounded-xl shadow-sm">
                        <div className="text-2xl">🚀</div>
                        <div>
                            <strong className="block text-sm font-semibold text-gray-900 dark:text-gray-100">Free Plan</strong>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Unlock full manufacturing</p>
                        </div>
                        <Link href="/dashboard/admin/upgrade" className="ml-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors">
                            Upgrade
                        </Link>
                    </div>
                )}
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <div className="p-6 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111111] shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-4">
                        <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                            <DollarSign className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <TrendingUp className="h-4 w-4 text-emerald-500" />
                    </div>
                    <h3 className="font-medium text-gray-600 dark:text-gray-400 mb-1">Total Revenue</h3>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{kpiData.totalRevenue}</p>
                    <p className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">AR Overdue: {kpiData.overdueAR}</p>
                </div>
                
                <div className="p-6 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111111] shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-4">
                        <div className="p-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
                            <Users className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <Activity className="h-4 w-4 text-blue-500" />
                    </div>
                    <h3 className="font-medium text-gray-600 dark:text-gray-400 mb-1">Active Users</h3>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{kpiData.totalUsers}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Registered accounts</p>
                </div>
                
                <div className="p-6 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111111] shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-4">
                        <div className="p-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                            <ShoppingCart className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                        </div>
                        <TrendingUp className="h-4 w-4 text-emerald-500" />
                    </div>
                    <h3 className="font-medium text-gray-600 dark:text-gray-400 mb-1">Open POs</h3>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{kpiData.openPOs}</p>
                    <p className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">Awaiting fulfillments</p>
                </div>

                <div className="p-6 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111111] shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-4">
                        <div className="p-2 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                            <Package className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                        </div>
                        <Activity className="h-4 w-4 text-emerald-500" />
                    </div>
                    <h3 className="font-medium text-gray-600 dark:text-gray-400 mb-1">Active Work Orders</h3>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{kpiData.activeWorkOrders}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Yield: {kpiData.productionYield}</p>
                </div>
            </div>

            {/* Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Recent Activity */}
                <div className="lg:col-span-2">
                    <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111111] p-6 shadow-sm">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Recent Activity</h3>
                            <Link href="/dashboard/admin/workflows" className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium">
                                View all audit logs
                            </Link>
                        </div>
                        <div className="space-y-4">
                            {recentActivity.length > 0 ? recentActivity.map((activity, i) => (
                                <div key={i} className="flex items-center space-x-4 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors cursor-pointer group">
                                    <div className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 group-hover:bg-blue-50 dark:group-hover:bg-blue-900/20 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                                        <Bell className="h-4 w-4" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p 
                                            className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate"
                                            dangerouslySetInnerHTML={{ __html: activity.text }}
                                        />
                                    </div>
                                    <div className="text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap">
                                        {activity.time}
                                    </div>
                                </div>
                            )) : (
                                <p className="text-sm text-gray-500 dark:text-gray-400 py-4">No recent activity to display.</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Quick Actions / Stats */}
                <div className="space-y-6">
                    <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111111] p-6 shadow-sm">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Quick Stats</h3>
                        <div className="space-y-5">
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-sm text-gray-600 dark:text-gray-400">Monthly Target</span>
                                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">82%</span>
                                </div>
                                <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-2">
                                    <div className="bg-blue-500 h-2 rounded-full" style={{ width: '82%' }}></div>
                                </div>
                            </div>
                            
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-sm text-gray-600 dark:text-gray-400">Server Status</span>
                                    <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">99.9% Uptime</span>
                                </div>
                                <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-2">
                                    <div className="bg-emerald-500 h-2 rounded-full" style={{ width: '99%' }}></div>
                                </div>
                            </div>
                            
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-sm text-gray-600 dark:text-gray-400">Storage Used</span>
                                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">45%</span>
                                </div>
                                <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-2">
                                    <div className="bg-amber-500 h-2 rounded-full" style={{ width: '45%' }}></div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111111] p-6 shadow-sm">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Quick Actions</h3>
                        <div className="space-y-3">
                            {[
                                { label: '+ New Purchase Order', href: '/dashboard/procurement/purchasing' },
                                { label: '+ New Work Order', href: '/dashboard/mfg/production' },
                                { label: '+ New Journal Entry', href: '/dashboard/finance/gl' },
                                { label: 'View Users & Roles', href: '/dashboard/admin/users' },
                            ].map((item, i) => (
                                <Link 
                                    key={i} 
                                    href={item.href}
                                    className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors group"
                                >
                                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400">{item.label}</span>
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
