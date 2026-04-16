'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

/* ─────────── SVG Line-Art Icons ─────────── */
const icons: Record<string, React.ReactNode> = {
    dashboard: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
    ),
    ledger: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
            <line x1="9" y1="7" x2="17" y2="7" />
            <line x1="9" y1="11" x2="17" y2="11" />
        </svg>
    ),
    creditCard: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
            <line x1="1" y1="10" x2="23" y2="10" />
        </svg>
    ),
    wallet: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12V7H5a2 2 0 010-4h14v4" />
            <path d="M3 5v14a2 2 0 002 2h16v-5" />
            <path d="M18 12a2 2 0 100 4h4v-4h-4z" />
        </svg>
    ),
    bank: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 21h18" />
            <path d="M3 10h18" />
            <path d="M12 3l9 7H3l9-7z" />
            <line x1="5" y1="10" x2="5" y2="21" />
            <line x1="9" y1="10" x2="9" y2="21" />
            <line x1="15" y1="10" x2="15" y2="21" />
            <line x1="19" y1="10" x2="19" y2="21" />
        </svg>
    ),
    cart: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9" cy="21" r="1" />
            <circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
        </svg>
    ),
    box: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
            <line x1="12" y1="22.08" x2="12" y2="12" />
        </svg>
    ),
    warehouse: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 21V8l9-5 9 5v13" />
            <rect x="7" y="13" width="10" height="8" rx="1" />
            <line x1="12" y1="13" x2="12" y2="21" />
        </svg>
    ),
    truck: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="1" y="3" width="15" height="13" />
            <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
            <circle cx="5.5" cy="18.5" r="2.5" />
            <circle cx="18.5" cy="18.5" r="2.5" />
        </svg>
    ),
    handshake: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.42 4.58a5.4 5.4 0 00-7.65 0l-.77.78-.77-.78a5.4 5.4 0 00-7.65 0A5.4 5.4 0 003.58 12L12 20.42 20.42 12a5.4 5.4 0 000-7.42z" />
        </svg>
    ),
    clipboard: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2" />
            <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
            <line x1="9" y1="12" x2="15" y2="12" />
            <line x1="9" y1="16" x2="13" y2="16" />
        </svg>
    ),
    headphones: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 18v-6a9 9 0 0118 0v6" />
            <path d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3v5zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3v5z" />
        </svg>
    ),
    users: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 00-3-3.87" />
            <path d="M16 3.13a4 4 0 010 7.75" />
        </svg>
    ),
    dollarSign: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="1" x2="12" y2="23" />
            <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
        </svg>
    ),
    clock: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
        </svg>
    ),
    star: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
    ),
    gear: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
        </svg>
    ),
    factory: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 20V8l5 4V8l5 4V8l5 4V4h5v16H2z" />
        </svg>
    ),
    wrench: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
        </svg>
    ),
    checkCircle: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
    ),
    tool: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
        </svg>
    ),
    compass: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
            <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
        </svg>
    ),
    building: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
            <line x1="9" y1="6" x2="9.01" y2="6" />
            <line x1="15" y1="6" x2="15.01" y2="6" />
            <line x1="9" y1="10" x2="9.01" y2="10" />
            <line x1="15" y1="10" x2="15.01" y2="10" />
            <line x1="9" y1="14" x2="9.01" y2="14" />
            <line x1="15" y1="14" x2="15.01" y2="14" />
            <path d="M9 22v-4h6v4" />
        </svg>
    ),
    barChart: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="20" x2="12" y2="10" />
            <line x1="18" y1="20" x2="18" y2="4" />
            <line x1="6" y1="20" x2="6" y2="16" />
        </svg>
    ),
    pieChart: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21.21 15.89A10 10 0 118 2.83" />
            <path d="M22 12A10 10 0 0012 2v10z" />
        </svg>
    ),
    shield: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
    ),
    refresh: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10" />
            <polyline points="1 20 1 14 7 14" />
            <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
        </svg>
    ),
    link: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" />
        </svg>
    ),
    settings: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <line x1="4" y1="21" x2="4" y2="14" />
            <line x1="4" y1="10" x2="4" y2="3" />
            <line x1="12" y1="21" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12" y2="3" />
            <line x1="20" y1="21" x2="20" y2="16" />
            <line x1="20" y1="12" x2="20" y2="3" />
            <line x1="1" y1="14" x2="7" y2="14" />
            <line x1="9" y1="8" x2="15" y2="8" />
            <line x1="17" y1="16" x2="23" y2="16" />
        </svg>
    ),
    chevronDown: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9" />
        </svg>
    ),
};

/* ─────────── Module Definitions ─────────── */
const modules = [
    {
        group: 'Core',
        items: [
            { label: 'Dashboard', icon: 'dashboard', href: '/dashboard' },
        ],
    },
    {
        group: 'Finance',
        permissionModule: 'finance',
        items: [
            { label: 'General Ledger', icon: 'ledger', href: '/dashboard/finance/gl' },
            { label: 'Accounts Payable', icon: 'creditCard', href: '/dashboard/finance/ap' },
            { label: 'Accounts Receivable', icon: 'wallet', href: '/dashboard/finance/ar' },
            { label: 'Treasury', icon: 'bank', href: '/dashboard/finance/treasury' },
        ],
    },
    {
        group: 'Procurement',
        permissionModule: 'procurement',
        items: [
            { label: 'Purchasing', icon: 'cart', href: '/dashboard/procurement/purchasing' },
            { label: 'Inventory', icon: 'box', href: '/dashboard/procurement/inventory' },
            { label: 'Warehouse', icon: 'warehouse', href: '/dashboard/procurement/warehouse' },
            { label: 'Logistics', icon: 'truck', href: '/dashboard/procurement/logistics' },
        ],
    },
    {
        group: 'Sales & CRM',
        permissionModule: 'sales',
        items: [
            { label: 'CRM', icon: 'handshake', href: '/dashboard/sales/crm' },
            { label: 'Order Management', icon: 'clipboard', href: '/dashboard/sales/orders' },
            { label: 'Customer Service', icon: 'headphones', href: '/dashboard/sales/service' },
        ],
    },
    {
        group: 'Human Resources',
        permissionModule: 'hr',
        items: [
            { label: 'Employee Master', icon: 'users', href: '/dashboard/hr/employees' },
        ],
    },
    {
        group: 'Manufacturing',
        permissionModule: 'mfg',
        items: [
            { label: 'Bill of Materials', icon: 'clipboard', href: '/dashboard/mfg/bom' },
            { label: 'Production', icon: 'factory', href: '/dashboard/mfg/production' },
            { label: 'Shop Floor', icon: 'wrench', href: '/dashboard/mfg/shopfloor' },
            { label: 'Quality', icon: 'checkCircle', href: '/dashboard/mfg/quality' },
            { label: 'Maintenance', icon: 'tool', href: '/dashboard/mfg/maintenance' },
        ],
    },
    {
        group: 'Projects',
        permissionModule: 'projects',
        items: [
            { label: 'Project Mgmt', icon: 'compass', href: '/dashboard/projects' },
        ],
    },
    {
        group: 'Assets',
        permissionModule: 'assets',
        items: [
            { label: 'Fixed Assets', icon: 'building', href: '/dashboard/assets' },
        ],
    },
    {
        group: 'Analytics',
        permissionModule: 'analytics',
        items: [
            { label: 'Reports', icon: 'barChart', href: '/dashboard/analytics/reports' },
            { label: 'Dashboards', icon: 'pieChart', href: '/dashboard/analytics/dashboards' },
        ],
    },
    {
        group: 'System',
        permissionModule: 'admin',
        items: [
            { label: 'Users & Roles', icon: 'shield', href: '/dashboard/admin/users' },
            { label: 'Workflows', icon: 'refresh', href: '/dashboard/admin/workflows' },
            { label: 'Integrations', icon: 'link', href: '/dashboard/admin/integrations' },
            { label: 'Settings', icon: 'settings', href: '/dashboard/admin/settings' },
        ],
    },
];

import { UserProfile, hasPermission } from '@/app/lib/permissions';

interface SidebarProps {
    collapsed: boolean;
    onToggle: () => void;
    profile: UserProfile | null;
}

export default function Sidebar({ collapsed, onToggle, profile }: SidebarProps) {
    const pathname = usePathname();

    // Determine which modules are visible based on user role/permissions
    const visibleModules = modules.filter((mod: any) => {
        // Core is always visible
        if (mod.group === 'Core') return true;
        
        // Use granular permissions check
        if (mod.permissionModule) {
            return hasPermission(profile, mod.permissionModule, 'read');
        }

        return true;
    });

    // "Core" is always expanded; others can be toggled.
    // Default-open the group whose child is currently active.
    const defaultOpen = new Set<string>(['Core']);
    visibleModules.forEach((mod) => {
        if (mod.items.some((it) => pathname === it.href || pathname.startsWith(it.href + '/'))) {
            defaultOpen.add(mod.group);
        }
    });

    const [openGroups, setOpenGroups] = useState<Set<string>>(defaultOpen);

    const toggle = (group: string) => {
        setOpenGroups((prev) => {
            const next = new Set(prev);
            if (next.has(group)) next.delete(group);
            else next.add(group);
            return next;
        });
    };

    return (
        <aside className={`sidebar${collapsed ? ' collapsed' : ''}`}>
            {/* Brand */}
            <div className="sidebar__brand">
                <div className="sidebar__logo">dV</div>
                <span className="sidebar__title">d&apos;Virtue ERP</span>
            </div>

            {/* Navigation */}
            <nav className="sidebar__nav">
                {visibleModules.map((mod) => {
                    const isOpen = openGroups.has(mod.group);
                    const hasActiveChild = mod.items.some(
                        (it) => pathname === it.href || pathname.startsWith(it.href + '/')
                    );

                    return (
                        <div key={mod.group} className="sidebar__group">
                            <button
                                className={`sidebar__group-label${hasActiveChild ? ' has-active' : ''}`}
                                onClick={() => toggle(mod.group)}
                                aria-expanded={isOpen}
                            >
                                <span className="sidebar__group-label-text">{mod.group}</span>
                                <span className={`sidebar__chevron${isOpen ? ' open' : ''}`}>
                                    {icons.chevronDown}
                                </span>
                            </button>

                            <div className={`sidebar__group-items${isOpen ? ' expanded' : ''}`}>
                                <div className="sidebar__group-items-inner">
                                    {mod.items.map((item) => {
                                        const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                                        return (
                                            <Link
                                                key={item.href}
                                                href={item.href}
                                                className={`sidebar__link${isActive ? ' active' : ''}`}
                                            >
                                                <span className="sidebar__icon">{icons[item.icon]}</span>
                                                <span className="sidebar__link-text">{item.label}</span>
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </nav>

            {/* Collapse Toggle */}
            <div className="sidebar__toggle">
                <button onClick={onToggle} aria-label="Toggle sidebar">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        {collapsed ? (
                            <polyline points="9 18 15 12 9 6" />
                        ) : (
                            <polyline points="15 18 9 12 15 6" />
                        )}
                    </svg>
                </button>
            </div>
        </aside>
    );
}
