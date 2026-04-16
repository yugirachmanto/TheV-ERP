'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import DatePicker from '@/components/DatePicker';

function GlobalDateFilter() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    // Default to 'This Month' or something similar
    const startParam = searchParams.get('start_date');
    const endParam = searchParams.get('end_date');
    
    const [dateRange, setDateRange] = useState(() => {
        if (startParam && endParam) return `${startParam} to ${endParam}`;
        
        // Default to beginning of the current month to today
        const today = new Date();
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const format = (d: Date) => d.toISOString().split('T')[0];
        return `${format(startOfMonth)} to ${format(today)}`;
    });

    // We only want the date filter on actual report pages, 
    // not on the main Reports Hub (index) page
    const isHub = pathname === '/dashboard/analytics/reports';

    useEffect(() => {
        if (!isHub && dateRange) {
            const parts = dateRange.split(' to ');
            if (parts.length === 2 && parts[0] && parts[1]) {
                const params = new URLSearchParams(searchParams.toString());
                params.set('start_date', parts[0]);
                params.set('end_date', parts[1]);
                router.push(`${pathname}?${params.toString()}`);
            }
        }
    }, [dateRange, pathname, isHub]);

    if (isHub) return null;

    return (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            background: 'var(--bg-surface)',
            padding: '12px 24px',
            borderBottom: '1px solid var(--border-color)',
            position: 'sticky',
            top: 0,
            zIndex: 10
        }}>
            <div style={{ flex: 1 }}>
                <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 500 }}>Global Reporting Period</span>
            </div>
            <div style={{ width: '300px' }}>
                <DatePicker 
                    value={dateRange}
                    onChange={(val) => setDateRange(val)}
                    mode="range"
                    placeholder="Select date range..."
                />
            </div>
        </div>
    );
}

export default function ReportsLayout({ children }: { children: React.ReactNode }) {
    return (
        <section style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Suspense fallback={<div style={{ padding: '12px 24px' }}>Loading dates...</div>}>
                <GlobalDateFilter />
            </Suspense>
            <div style={{ flex: 1, overflowY: 'auto' }}>
                {children}
            </div>
        </section>
    );
}
