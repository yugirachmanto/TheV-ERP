'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Bell, Search, User, LogOut, Settings as SettingsIcon } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { createClient } from '@/lib/supabase/client';
import { UserProfile } from '@/app/lib/permissions';

interface TopbarProps {
    sidebarCollapsed: boolean;
    profile: UserProfile | null;
}

interface Notification {
    id: string;
    title: string;
    message: string;
    type: 'info' | 'warning' | 'success' | 'error';
    module: string;
    action_url: string | null;
    is_read: boolean;
    created_at: string;
}

const MODULE_ICONS: Record<string, string> = {
    crm: '🤝',
    procurement: '🛒',
    finance: '💰',
    projects: '📐',
    hr: '👥',
    mfg: '🏭',
    assets: '🏢',
    admin: '🛡️',
    system: '⚙️',
};

const TYPE_COLORS: Record<string, string> = {
    info: 'text-blue-500 bg-blue-50 dark:bg-blue-900/20',
    warning: 'text-amber-500 bg-amber-50 dark:bg-amber-900/20',
    success: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20',
    error: 'text-red-500 bg-red-50 dark:bg-red-900/20',
};

function timeAgo(dateStr: string) {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString();
}

export default function Topbar({ sidebarCollapsed, profile }: TopbarProps) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loadingNotifications, setLoadingNotifications] = useState(false);

    const menuRef = useRef<HTMLDivElement>(null);
    const notifRef = useRef<HTMLDivElement>(null);
    const router = useRouter();
    const pathname = usePathname();
    const supabase = createClient();

    // Close dropdowns on outside click
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setMenuOpen(false);
            }
            if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
                setNotifOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    // Fetch notifications
    const fetchNotifications = useCallback(async () => {
        try {
            const res = await fetch('/api/notifications?limit=30');
            if (res.ok) {
                const data = await res.json();
                setNotifications(data.notifications || []);
                setUnreadCount(data.unread_count || 0);
            }
        } catch (e) {
            console.error('Failed to fetch notifications:', e);
        }
    }, []);

    // Initial fetch + polling every 30 seconds
    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 30000);
        return () => clearInterval(interval);
    }, [fetchNotifications]);

    const markAsRead = async (id: string) => {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
        try {
            await fetch('/api/notifications', { method: 'PATCH', body: JSON.stringify({ id }) });
        } catch {}
    };

    const markAllRead = async () => {
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
        setUnreadCount(0);
        try {
            await fetch('/api/notifications', { method: 'PATCH', body: JSON.stringify({ mark_all_read: true }) });
        } catch {}
    };

    const handleNotifClick = (notif: Notification) => {
        if (!notif.is_read) markAsRead(notif.id);
        if (notif.action_url) {
            setNotifOpen(false);
            router.push(notif.action_url);
        }
    };

    const handleSignOut = async () => {
        setLoggingOut(true);
        await supabase.auth.signOut();
        router.push('/login');
    };

    const initials = profile ? `${profile.first_name?.[0] ?? ''}${profile.last_name?.[0] ?? ''}`.toUpperCase() || '?' : '?';
    const displayName = profile ? `${profile.first_name} ${profile.last_name}`.trim() || 'User' : 'User';
    const tierLabel = profile?.plan_tier ? profile.plan_tier.charAt(0).toUpperCase() + profile.plan_tier.slice(1) : 'Free';
    const tierStyle = profile?.plan_tier === 'pro' || profile?.plan_tier === 'enterprise' 
        ? "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 border-purple-200 dark:border-purple-800" 
        : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 border-gray-200 dark:border-gray-700";

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayNotifs = notifications.filter(n => new Date(n.created_at) >= today);
    const earlierNotifs = notifications.filter(n => new Date(n.created_at) < today);

    return (
        <header className="sticky top-0 z-30 flex items-center justify-between w-full h-16 px-6 bg-gray-50/80 dark:bg-[#0a0a0a]/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 transition-colors">
            
            {/* Search */}
            <div className="flex items-center flex-1 max-w-md bg-white dark:bg-[#111111] border border-gray-200 dark:border-gray-800 rounded-lg px-3 py-2 shadow-sm transition-focus-within focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent">
                <Search className="h-4 w-4 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                <input 
                    type="text" 
                    placeholder="Search modules, reports, records…" 
                    className="flex-1 bg-transparent border-none outline-none px-3 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600"
                />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 ml-4">
                <ThemeToggle />

                {/* Notifications */}
                <div className="relative" ref={notifRef}>
                    <button
                        onClick={() => setNotifOpen(!notifOpen)}
                        className="relative flex items-center justify-center h-10 w-10 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111111] text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                        <Bell className="h-4 w-4" />
                        {unreadCount > 0 && (
                            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-white dark:ring-[#0a0a0a]">
                                {unreadCount > 99 ? '99+' : unreadCount}
                            </span>
                        )}
                    </button>

                    {notifOpen && (
                        <div className="absolute right-0 mt-2 w-80 lg:w-96 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111111] shadow-xl overflow-hidden z-50">
                            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800/60 bg-gray-50/50 dark:bg-gray-900/50">
                                <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                    Notifications
                                </span>
                                {unreadCount > 0 && (
                                    <button onClick={markAllRead} className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
                                        Mark all read
                                    </button>
                                )}
                            </div>

                            <div className="max-h-[350px] overflow-y-auto">
                                {loadingNotifications && notifications.length === 0 ? (
                                    <div className="p-8 text-center text-sm text-gray-500 dark:text-gray-400">Loading…</div>
                                ) : notifications.length === 0 ? (
                                    <div className="p-8 text-center flex flex-col items-center justify-center">
                                        <div className="text-3xl mb-2 opacity-50">🔔</div>
                                        <div className="text-sm text-gray-500 dark:text-gray-400">No notifications yet</div>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-gray-100 dark:divide-gray-800/60">
                                        {todayNotifs.length > 0 && (
                                            <div>
                                                <div className="px-4 py-2 text-xs font-semibold text-gray-500 dark:text-gray-500 bg-gray-50 dark:bg-gray-900/20">Today</div>
                                                {todayNotifs.map(n => (
                                                    <button
                                                        key={n.id}
                                                        onClick={() => handleNotifClick(n)}
                                                        className={`w-full text-left p-4 hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors flex gap-3 ${!n.is_read ? 'bg-blue-50/30 dark:bg-blue-900/10' : ''}`}
                                                    >
                                                        <div className={`shrink-0 h-10 w-10 flex items-center justify-center rounded-lg ${TYPE_COLORS[n.type] || TYPE_COLORS.info} text-lg`}>
                                                            {MODULE_ICONS[n.module] || '📌'}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className={`text-sm ${!n.is_read ? 'font-semibold text-gray-900 dark:text-white' : 'font-medium text-gray-700 dark:text-gray-300'} truncate`}>
                                                                {n.title}
                                                            </div>
                                                            {n.message && <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">{n.message}</div>}
                                                            <div className="text-[11px] text-gray-400 dark:text-gray-500 mt-1.5">{timeAgo(n.created_at)}</div>
                                                        </div>
                                                        {!n.is_read && <div className="shrink-0 w-2 h-2 rounded-full bg-blue-500 self-center" />}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                        {earlierNotifs.length > 0 && (
                                            <div>
                                                <div className="px-4 py-2 text-xs font-semibold text-gray-500 dark:text-gray-500 bg-gray-50 dark:bg-gray-900/20">Earlier</div>
                                                {earlierNotifs.map(n => (
                                                    <button
                                                        key={n.id}
                                                        onClick={() => handleNotifClick(n)}
                                                        className={`w-full text-left p-4 hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors flex gap-3 ${!n.is_read ? 'bg-blue-50/30 dark:bg-blue-900/10' : ''}`}
                                                    >
                                                        <div className={`shrink-0 h-10 w-10 flex items-center justify-center rounded-lg ${TYPE_COLORS[n.type] || TYPE_COLORS.info} text-lg`}>
                                                            {MODULE_ICONS[n.module] || '📌'}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className={`text-sm ${!n.is_read ? 'font-semibold text-gray-900 dark:text-white' : 'font-medium text-gray-700 dark:text-gray-300'} truncate`}>
                                                                {n.title}
                                                            </div>
                                                            {n.message && <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">{n.message}</div>}
                                                            <div className="text-[11px] text-gray-400 dark:text-gray-500 mt-1.5">{timeAgo(n.created_at)}</div>
                                                        </div>
                                                        {!n.is_read && <div className="shrink-0 w-2 h-2 rounded-full bg-blue-500 self-center" />}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Profile Avatar */}
                <div className="relative ml-2" ref={menuRef}>
                    <button
                        onClick={() => setMenuOpen(!menuOpen)}
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111111] text-sm font-bold text-gray-700 dark:text-gray-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800"
                    >
                        {initials}
                    </button>

                    {menuOpen && (
                        <div className="absolute right-0 mt-2 w-64 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111111] shadow-xl z-50 overflow-hidden">
                            <div className="flex items-center gap-3 p-4 border-b border-gray-100 dark:border-gray-800/60 bg-gray-50/50 dark:bg-gray-900/30">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-lg font-bold text-white shadow-sm">
                                    {initials}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="truncate font-semibold text-gray-900 dark:text-white text-sm">
                                        {displayName}
                                    </div>
                                    <div className="flex items-center mt-1">
                                        <span className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase rounded-md border ${tierStyle}`}>
                                            {tierLabel}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="p-2 space-y-1">
                                <button
                                    onClick={() => { setMenuOpen(false); router.push('/dashboard/admin/settings'); }}
                                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
                                >
                                    <SettingsIcon className="h-4 w-4" />
                                    Settings
                                </button>
                            </div>

                            <div className="border-t border-gray-100 dark:border-gray-800 p-2">
                                <button
                                    onClick={handleSignOut}
                                    disabled={loggingOut}
                                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-red-600 dark:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                >
                                    <LogOut className="h-4 w-4" />
                                    {loggingOut ? 'Signing out…' : 'Sign Out'}
                                </button>
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </header>
    );
}
