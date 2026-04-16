'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ThemeToggle from './ThemeToggle';
import { createClient } from '@/lib/supabase/client';
import { UserProfile } from '@/app/lib/permissions';

interface TopbarProps {
    sidebarCollapsed: boolean;
    profile: UserProfile | null;
}

export default function Topbar({ sidebarCollapsed, profile }: TopbarProps) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const router = useRouter();
    const supabase = createClient();

    // Close dropdown on outside click
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    const handleSignOut = async () => {
        setLoggingOut(true);
        await supabase.auth.signOut();
        router.push('/login');
    };

    const initials = profile
        ? `${profile.first_name?.[0] ?? ''}${profile.last_name?.[0] ?? ''}`.toUpperCase() || '?'
        : '?';

    const displayName = profile
        ? `${profile.first_name} ${profile.last_name}`.trim() || 'User'
        : 'User';

    const tierLabel = profile?.plan_tier
        ? profile.plan_tier.charAt(0).toUpperCase() + profile.plan_tier.slice(1)
        : 'Free';

    const tierColor = profile?.plan_tier === 'pro' || profile?.plan_tier === 'enterprise'
        ? '#a78bfa'
        : '#6b7280';

    return (
        <header className={`topbar${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
            {/* Search */}
            <div className="topbar__search">
                <span className="topbar__search-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="11" cy="11" r="8"></circle>
                        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                </span>
                <input type="text" placeholder="Search modules, reports, records…" />
            </div>

            {/* Actions */}
            <div className="topbar__actions">
                <ThemeToggle />

                <button className="topbar__icon-btn" title="Notifications">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                        <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                    </svg>
                    <span className="topbar__badge"></span>
                </button>

                {/* Profile Dropdown */}
                <div className="topbar__profile-wrapper" ref={menuRef}>
                    <button
                        className="topbar__avatar"
                        title={displayName}
                        onClick={() => setMenuOpen((v) => !v)}
                        aria-haspopup="true"
                        aria-expanded={menuOpen}
                        style={{ cursor: 'pointer' }}
                    >
                        {initials}
                    </button>

                    {menuOpen && (
                        <div className="topbar__dropdown" role="menu">
                            {/* User info header */}
                            <div className="topbar__dropdown-header">
                                <div className="topbar__dropdown-avatar">{initials}</div>
                                <div>
                                    <div className="topbar__dropdown-name">{displayName}</div>
                                    <div className="topbar__dropdown-role">
                                        {profile?.role ?? 'user'}
                                        <span
                                            className="topbar__dropdown-tier"
                                            style={{ color: tierColor, borderColor: tierColor + '55', background: tierColor + '18' }}
                                        >
                                            {tierLabel}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="topbar__dropdown-divider" />

                            {/* Menu items */}
                            <button
                                className="topbar__dropdown-item"
                                role="menuitem"
                                onClick={() => { setMenuOpen(false); router.push('/dashboard/admin/settings'); }}
                            >
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                                Settings
                            </button>

                            <div className="topbar__dropdown-divider" />

                            <button
                                className="topbar__dropdown-item topbar__dropdown-item--danger"
                                role="menuitem"
                                onClick={handleSignOut}
                                disabled={loggingOut}
                            >
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                                {loggingOut ? 'Signing out…' : 'Sign Out'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
