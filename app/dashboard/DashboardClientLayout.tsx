'use client';

import { useState } from 'react';
import ThemeProvider from '@/components/ThemeProvider';
import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';

import { UserProfile } from '@/app/lib/permissions';

interface DashboardClientLayoutProps {
    children: React.ReactNode;
    profile: UserProfile | null;
}

export default function DashboardClientLayout({
    children,
    profile,
}: DashboardClientLayoutProps) {
    const [collapsed, setCollapsed] = useState(false);

    return (
        <ThemeProvider>
            <Sidebar 
                collapsed={collapsed} 
                onToggle={() => setCollapsed(!collapsed)} 
                profile={profile}
            />
            <Topbar sidebarCollapsed={collapsed} profile={profile} />
            <main className={`main-content${collapsed ? ' sidebar-collapsed' : ''}`}>
                {children}
            </main>
        </ThemeProvider>
    );
}
