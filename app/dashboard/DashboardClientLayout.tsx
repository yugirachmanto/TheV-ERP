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
            <div className="flex h-screen w-full bg-gray-50 dark:bg-[#0a0a0a] text-gray-900 dark:text-gray-100 font-sans overflow-hidden">
                <Sidebar 
                    collapsed={collapsed} 
                    onToggle={() => setCollapsed(!collapsed)} 
                    profile={profile}
                />
                
                <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
                    <Topbar sidebarCollapsed={collapsed} profile={profile} />
                    
                    <main className="flex-1 overflow-y-auto p-6 md:p-8">
                        {children}
                    </main>
                </div>
            </div>
        </ThemeProvider>
    );
}
