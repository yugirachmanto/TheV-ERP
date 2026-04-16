import { getCurrentUser } from '@/app/lib/auth-utils';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import AdminDashboard from './components/AdminDashboard';
import ManagerDashboard from './components/ManagerDashboard';
import StaffDashboard from './components/StaffDashboard';

// Lightweight DB helpers (best-effort — fall back to 0 on error)
async function getAdminKPIs() {
    try {
        const supabase = await createClient();
        const [pos, workOrders, users] = await Promise.all([
            supabase.from('purchase_orders').select('id', { count: 'exact', head: true }),
            supabase.from('production_orders').select('id', { count: 'exact', head: true }).eq('status', 'in_progress'),
            supabase.from('profiles').select('id', { count: 'exact', head: true }),
        ]);
        return {
            totalRevenue: 'Live (GL)',
            openPOs: pos.count ?? 0,
            activeWorkOrders: workOrders.count ?? 0,
            overdueAR: 'Live (AR)',
            totalUsers: users.count ?? 0,
            productionYield: '—',
        };
    } catch {
        return { totalRevenue: '—', openPOs: 0, activeWorkOrders: 0, overdueAR: '—', totalUsers: 0, productionYield: '—' };
    }
}

async function getManagerKPIs() {
    try {
        const supabase = await createClient();
        const [pos, workOrders] = await Promise.all([
            supabase.from('purchase_orders').select('id', { count: 'exact', head: true }),
            supabase.from('production_orders').select('id', { count: 'exact', head: true }).eq('status', 'in_progress'),
        ]);
        return {
            pendingApprovals: pos.count ?? 0,
            activeWorkOrders: workOrders.count ?? 0,
            openPOs: pos.count ?? 0,
            inventoryAlerts: 0, // future: query items with qty < reorder_point
        };
    } catch {
        return { pendingApprovals: 0, activeWorkOrders: 0, openPOs: 0, inventoryAlerts: 0 };
    }
}

async function getStaffKPIs(userId: string) {
    try {
        const supabase = await createClient();
        const [workOrders, myPOs] = await Promise.all([
            supabase.from('production_orders').select('id', { count: 'exact', head: true }).eq('created_by', userId),
            supabase.from('purchase_orders').select('id', { count: 'exact', head: true }).eq('created_by', userId),
        ]);
        return {
            myWorkOrders: workOrders.count ?? 0,
            myPOs: myPOs.count ?? 0,
        };
    } catch {
        return { myWorkOrders: 0, myPOs: 0 };
    }
}

async function getRecentActivity() {
    try {
        const supabase = await createClient();
        const { data } = await supabase
            .from('audit_logs')
            .select('action, created_at, user_id')
            .order('created_at', { ascending: false })
            .limit(5);
        if (!data) return [];
        return data.map((log) => ({
            text: log.action || 'System event',
            time: new Date(log.created_at).toLocaleString(),
        }));
    } catch {
        return [];
    }
}

export default async function DashboardPage() {
    const profile = await getCurrentUser();

    if (!profile) {
        redirect('/login');
    }

    const role = profile.role;

    if (role === 'admin') {
        const [kpiData, recentActivity] = await Promise.all([
            getAdminKPIs(),
            getRecentActivity(),
        ]);
        return <AdminDashboard profile={profile} kpiData={kpiData} recentActivity={recentActivity} />;
    }

    if (role === 'manager') {
        const kpiData = await getManagerKPIs();
        return <ManagerDashboard profile={profile} kpiData={kpiData} />;
    }

    // Default: staff / user
    const kpiData = await getStaffKPIs(profile.id);
    return <StaffDashboard profile={profile} kpiData={kpiData} />;
}
