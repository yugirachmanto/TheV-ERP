'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, ChevronsRight } from 'lucide-react';
import { UserProfile, hasPermission } from '@/app/lib/permissions';

/* ─────────── SVG Line-Art Icons ─────────── */
const icons: Record<string, React.ReactNode> = {
    dashboard: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
    ),
    ledger: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
            <line x1="9" y1="7" x2="17" y2="7" />
            <line x1="9" y1="11" x2="17" y2="11" />
        </svg>
    ),
    creditCard: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
            <line x1="1" y1="10" x2="23" y2="10" />
        </svg>
    ),
    wallet: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12V7H5a2 2 0 010-4h14v4" />
            <path d="M3 5v14a2 2 0 002 2h16v-5" />
            <path d="M18 12a2 2 0 100 4h4v-4h-4z" />
        </svg>
    ),
    bank: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9" cy="21" r="1" />
            <circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
        </svg>
    ),
    box: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
            <line x1="12" y1="22.08" x2="12" y2="12" />
        </svg>
    ),
    warehouse: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 21V8l9-5 9 5v13" />
            <rect x="7" y="13" width="10" height="8" rx="1" />
            <line x1="12" y1="13" x2="12" y2="21" />
        </svg>
    ),
    truck: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="1" y="3" width="15" height="13" />
            <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
            <circle cx="5.5" cy="18.5" r="2.5" />
            <circle cx="18.5" cy="18.5" r="2.5" />
        </svg>
    ),
    handshake: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.42 4.58a5.4 5.4 0 00-7.65 0l-.77.78-.77-.78a5.4 5.4 0 00-7.65 0A5.4 5.4 0 003.58 12L12 20.42 20.42 12a5.4 5.4 0 000-7.42z" />
        </svg>
    ),
    clipboard: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2" />
            <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
            <line x1="9" y1="12" x2="15" y2="12" />
            <line x1="9" y1="16" x2="13" y2="16" />
        </svg>
    ),
    users: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 00-3-3.87" />
            <path d="M16 3.13a4 4 0 010 7.75" />
        </svg>
    ),
    factory: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 20V8l5 4V8l5 4V8l5 4V4h5v16H2z" />
        </svg>
    ),
    wrench: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
        </svg>
    ),
    checkCircle: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
    ),
    tool: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
        </svg>
    ),
    compass: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
            <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
        </svg>
    ),
    building: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="20" x2="12" y2="10" />
            <line x1="18" y1="20" x2="18" y2="4" />
            <line x1="6" y1="20" x2="6" y2="16" />
        </svg>
    ),
    pieChart: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21.21 15.89A10 10 0 118 2.83" />
            <path d="M22 12A10 10 0 0012 2v10z" />
        </svg>
    ),
    shield: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
    ),
    refresh: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10" />
            <polyline points="1 20 1 14 7 14" />
            <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
        </svg>
    ),
    link: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" />
        </svg>
    ),
    settings: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
};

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

interface SidebarProps {
    collapsed: boolean;
    onToggle: () => void;
    profile: UserProfile | null;
}

const Logo = () => {
    return (
      <div className="grid size-10 shrink-0 place-content-center border border-gray-100 dark:border-gray-800 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 shadow-sm">
        <svg
          width="20"
          height="auto"
          viewBox="0 0 50 39"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="fill-white"
        >
          <path
            d="M16.4992 2H37.5808L22.0816 24.9729H1L16.4992 2Z"
          />
          <path
            d="M17.4224 27.102L11.4192 36H33.5008L49 13.0271H32.7024L23.2064 27.102H17.4224Z"
          />
        </svg>
      </div>
    );
};

const TitleSection = ({ open, profile }: { open: boolean; profile: UserProfile | null }) => {
    return (
      <div className="mb-6 border-b border-gray-200 dark:border-gray-800 pb-4">
        <div className="flex cursor-pointer items-center justify-between rounded-md p-2 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800">
          <div className="flex items-center gap-3">
            <Logo />
            {open && (
              <div className={`transition-opacity duration-200 ${open ? 'opacity-100' : 'opacity-0'}`}>
                <div className="flex items-center gap-2">
                  <div>
                    <span className="block text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {profile?.first_name || 'Admin'} {profile?.last_name || 'User'}
                    </span>
                    <span className="block text-xs text-gray-500 dark:text-gray-400 capitalize">
                      {profile?.role || 'Pro Plan'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
          {open && (
            <ChevronDown className="h-4 w-4 text-gray-400 dark:text-gray-500" />
          )}
        </div>
      </div>
    );
};

const Option = ({ 
    iconNode, 
    title, 
    href, 
    pathname, 
    open 
}: { 
    iconNode: React.ReactNode; 
    title: string; 
    href: string; 
    pathname: string; 
    open: boolean;
}) => {
    const isSelected = pathname === href || pathname.startsWith(href + '/');
    
    return (
      <Link
        href={href}
        className={`relative flex h-11 w-full items-center rounded-md transition-all duration-200 ${
          isSelected 
            ? "bg-blue-50 dark:bg-gray-800 text-blue-700 dark:text-white shadow-sm border-l-2 border-blue-500" 
            : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200"
        }`}
      >
        <div className="grid h-full w-12 place-content-center text-current">
          {iconNode}
        </div>
        
        {open && (
          <span
            className={`text-sm font-medium transition-opacity duration-200 ${
              open ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {title}
          </span>
        )}
      </Link>
    );
};

const ToggleClose = ({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) => {
    return (
      <button
        onClick={() => setOpen(!open)}
        className="absolute bottom-0 left-0 right-0 border-t border-gray-200 dark:border-gray-800 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800"
      >
        <div className="flex items-center p-3">
          <div className="grid size-10 place-content-center">
            <ChevronsRight
              className={`h-4 w-4 transition-transform duration-300 text-gray-500 dark:text-gray-400 ${
                open ? "rotate-180" : ""
              }`}
            />
          </div>
          {open && (
            <span
              className={`text-sm font-medium text-gray-600 dark:text-gray-300 transition-opacity duration-200 ${
                open ? 'opacity-100' : 'opacity-0'
              }`}
            >
              Collapse
            </span>
          )}
        </div>
      </button>
    );
};

export default function Sidebar({ collapsed, onToggle, profile }: SidebarProps) {
    const pathname = usePathname();
    const open = !collapsed;

    // Filter modules by role
    const visibleModules = modules.filter((mod: any) => {
        if (mod.group === 'Core') return true;
        if (mod.permissionModule) {
            return hasPermission(profile, mod.permissionModule, 'read');
        }
        return true;
    });

    return (
        <aside
          className={`sticky top-0 h-screen shrink-0 border-r transition-all duration-300 ease-in-out ${
            open ? 'w-[260px]' : 'w-[72px]'
          } border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0a0a0a] p-2 shadow-sm z-50 overflow-hidden flex flex-col`}
        >
          <TitleSection open={open} profile={profile} />
    
          <div className="flex-1 overflow-y-auto overflow-x-hidden pb-16 space-y-4">
            {visibleModules.map((mod) => (
                <div key={mod.group} className="space-y-1">
                    {/* Only show headers if it's not the Core group, or just hide entirely if closed */}
                    {open && mod.group !== 'Core' && (
                        <div className="px-3 py-2 text-xs font-semibold text-gray-500 dark:text-gray-500 uppercase tracking-wider">
                            {mod.group}
                        </div>
                    )}
                    {mod.items.map((item) => (
                        <Option
                           key={item.href}
                           iconNode={icons[item.icon]}
                           title={item.label}
                           href={item.href}
                           pathname={pathname}
                           open={open}
                        />
                    ))}
                </div>
            ))}
          </div>
    
          <ToggleClose open={open} setOpen={(v) => onToggle()} />
        </aside>
    );
}
