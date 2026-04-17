'use client';

import { useState, useEffect, useMemo } from 'react';
import AddVendorModal from './AddVendorModal';
import AddOrderModal from './AddOrderModal';
import ViewOrderModal from './ViewOrderModal';
import { getSystemSettings, formatCurrency, formatDate } from '@/app/lib/settings';
import { createClient } from '@/lib/supabase/client';

export default function PurchasingPage() {
    const supabase = createClient();
    const [activeTab, setActiveTab] = useState<'vendors' | 'orders'>('vendors');
    const [vendors, setVendors] = useState<any[]>([]);
    const [orders, setOrders] = useState<any[]>([]);
    const [items, setItems] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewingOrder, setViewingOrder] = useState<any | null>(null);
    const [systemSettings, setSystemSettings] = useState<any>({ currency_symbol: '$', currency_code: 'USD' });
    const [currentUser, setCurrentUser] = useState<any>(null);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [vRes, oRes, iRes, sData, { data: { user } }] = await Promise.all([
                fetch('/api/procurement/vendors'),
                fetch('/api/procurement/orders'),
                fetch('/api/procurement/inventory'),
                getSystemSettings(),
                supabase.auth.getUser()
            ]);
            
            const [vData, oData, iData] = await Promise.all([
                vRes.json(),
                oRes.json(),
                iRes.json()
            ]);

            setVendors(Array.isArray(vData) ? vData : []);
            setOrders(Array.isArray(oData) ? oData : []);
            setItems(Array.isArray(iData) ? iData : []);
            setSystemSettings(sData);

            if (user) {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', user.id)
                    .single();
                setCurrentUser({ ...user, ...profile });
            }
        } catch (error) {
            console.error('Failed to fetch purchasing data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleRefresh = () => {
        fetchData();
    };

    const canActionOrder = (order: any, action: 'approve' | 'edit' | 'cancel') => {
        if (!currentUser) return false;
        
        const isManagerOrAdmin = currentUser.role === 'admin' || currentUser.role === 'manager';
        const isOwner = order.user_id === currentUser.id;
        
        // Time window check (30 mins)
        const createdAt = new Date(order.created_at).getTime();
        const now = new Date().getTime();
        const minutesPassed = (now - createdAt) / (1000 * 60);
        const isWithinWindow = minutesPassed <= 30;

        if (action === 'approve') {
            return isManagerOrAdmin;
        }

        if (action === 'edit' || action === 'cancel') {
            if (isManagerOrAdmin) return true;
            return isOwner && isWithinWindow && order.status === 'pending';
        }

        return false;
    };

    return (
        <div className="admin-page">
            <header className="dashboard__header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <h1>Purchasing & Supply Chain</h1>
                        <p className="text-secondary">Manage procurement workflows, supplier relations, and purchase orders.</p>
                    </div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                        {activeTab === 'vendors' ? (
                            <AddVendorModal onRefresh={handleRefresh} />
                        ) : (
                            <AddOrderModal vendors={vendors} items={items} currency={systemSettings} onRefresh={handleRefresh} />
                        )}
                    </div>
                </div>
            </header>

            <div className="dashboard__content">
                <div className="tabs-container" style={{ marginBottom: '24px' }}>
                    <div className="tabs" style={{ display: 'flex', gap: '32px', borderBottom: '1px solid var(--border-light)' }}>
                        <button 
                            className={`tab-btn ${activeTab === 'vendors' ? 'active' : ''}`}
                            onClick={() => setActiveTab('vendors')}
                            style={{
                                padding: '12px 4px',
                                background: 'none',
                                border: 'none',
                                color: activeTab === 'vendors' ? 'var(--primary)' : 'var(--text-secondary)',
                                fontWeight: 600,
                                fontSize: '15px',
                                cursor: 'pointer',
                                borderBottom: activeTab === 'vendors' ? '2px solid var(--primary)' : '2px solid transparent',
                                transition: 'all 0.2s',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                                <circle cx="9" cy="7" r="4" />
                                <path d="M23 21v-2a4 4 0 00-3-3.87" />
                                <path d="M16 3.13a4 4 0 010 7.75" />
                            </svg>
                            Vendor Management
                        </button>
                        <button 
                            className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
                            onClick={() => setActiveTab('orders')}
                            style={{
                                padding: '12px 4px',
                                background: 'none',
                                border: 'none',
                                color: activeTab === 'orders' ? 'var(--primary)' : 'var(--text-secondary)',
                                fontWeight: 600,
                                fontSize: '15px',
                                cursor: 'pointer',
                                borderBottom: activeTab === 'orders' ? '2px solid var(--primary)' : '2px solid transparent',
                                transition: 'all 0.2s',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2" />
                                <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
                                <line x1="9" y1="12" x2="15" y2="12" />
                                <line x1="9" y1="16" x2="13" y2="16" />
                            </svg>
                            Purchase Orders
                        </button>
                    </div>
                </div>

                {activeTab === 'vendors' ? (
                    <div className="panel">
                        <div className="panel__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2 className="panel__title" style={{ margin: 0 }}>Approved Vendors</h2>
                            <input type="text" placeholder="Search vendors..." className="search-input-small" />
                        </div>
                        <div className="table-responsive">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Code</th>
                                        <th>Vendor Name</th>
                                        <th>Category</th>
                                        <th>Terms</th>
                                        <th>Status</th>
                                        <th className="text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr><td colSpan={6} className="text-center py-8">Loading suppliers...</td></tr>
                                    ) : vendors.length > 0 ? (
                                        vendors.map((v) => (
                                            <tr key={v.id}>
                                                <td><span className="badge badge-outline">{v.vendor_code}</span></td>
                                                <td style={{ fontWeight: 600 }}>{v.vendor_name}</td>
                                                <td>{v.vendor_category}</td>
                                                <td>{v.payment_terms}</td>
                                                <td><span className="status-pill status-active"><span className="status-dot"></span>Active</span></td>
                                                <td className="text-right">
                                                    <button className="btn-icon" title="Edit Vendor">
                                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                            <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                                                        </svg>
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr><td colSpan={6} className="text-center py-8 text-secondary">No vendors registered yet.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <div className="panel">
                        <div className="panel__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2 className="panel__title" style={{ margin: 0 }}>Active Purchase Orders</h2>
                            <input type="text" placeholder="Search POs..." className="search-input-small" />
                        </div>
                        <div className="table-responsive">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>PO Number</th>
                                        <th>Vendor</th>
                                        <th>Order Date</th>
                                        <th>Total Amount</th>
                                        <th>Status</th>
                                        <th className="text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr><td colSpan={6} className="text-center py-8">Loading orders...</td></tr>
                                    ) : orders.length > 0 ? (
                                        orders.map((o) => (
                                            <tr key={o.id}>
                                                <td><span className="badge badge-outline" style={{ fontWeight: 700 }}>{o.po_number}</span></td>
                                                <td style={{ fontWeight: 600 }}>{o.vendors?.vendor_name}</td>
                                                <td>{new Date(o.order_date).toLocaleDateString()}</td>
                                                <td style={{ fontWeight: 700 }}>{formatCurrency(o.total_amount, systemSettings.currency_symbol, systemSettings.currency_code)}</td>
                                                <td>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                        <span className={`status-pill ${o.status === 'pending' ? 'status-pending' : o.status === 'approved' ? 'status-active' : 'status-inactive'}`}>
                                                            <span className="status-dot"></span>
                                                            {o.status.toUpperCase()}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="text-right">
                                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                                                        {o.status === 'pending' && (
                                                            <>
                                                                {canActionOrder(o, 'approve') && (
                                                                    <button 
                                                                        className="btn-icon success" 
                                                                        title="Approve Order"
                                                                        onClick={async () => {
                                                                            const res = await fetch('/api/procurement/orders', {
                                                                                method: 'PATCH',
                                                                                headers: { 'Content-Type': 'application/json' },
                                                                                body: JSON.stringify({ id: o.id, status: 'approved' })
                                                                            });
                                                                            if (res.ok) handleRefresh();
                                                                        }}
                                                                        style={{ color: 'var(--success)' }}
                                                                    >
                                                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                                                            <polyline points="20 6 9 17 4 12" />
                                                                        </svg>
                                                                    </button>
                                                                )}
                                                                {canActionOrder(o, 'edit') && (
                                                                    <AddOrderModal 
                                                                        vendors={vendors} 
                                                                        items={items} 
                                                                        currency={systemSettings} 
                                                                        onRefresh={handleRefresh}
                                                                        initialOrder={o}
                                                                        trigger={
                                                                            <button className="btn-icon" title="Edit Order" style={{ color: 'var(--primary)' }}>
                                                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                                                    <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                                                                                </svg>
                                                                            </button>
                                                                        }
                                                                    />
                                                                )}
                                                                {canActionOrder(o, 'cancel') && (
                                                                    <button 
                                                                        className="btn-icon danger" 
                                                                        title="Cancel Order"
                                                                        onClick={async () => {
                                                                            const res = await fetch('/api/procurement/orders', {
                                                                                method: 'PATCH',
                                                                                headers: { 'Content-Type': 'application/json' },
                                                                                body: JSON.stringify({ id: o.id, status: 'cancelled' })
                                                                            });
                                                                            if (res.ok) handleRefresh();
                                                                        }}
                                                                        style={{ color: 'var(--danger)' }}
                                                                    >
                                                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                                                                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                                                                            </svg>
                                                                    </button>
                                                                )}
                                                            </>
                                                        )}
                                                        <button className="btn-icon" onClick={() => setViewingOrder(o)} title="View Order">
                                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr><td colSpan={6} className="text-center py-8 text-secondary">No purchase orders found. Create your first PO to start procurement.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {viewingOrder && (
                    <ViewOrderModal 
                        order={viewingOrder} 
                        currency={systemSettings} 
                        onClose={() => setViewingOrder(null)} 
                    />
                )}
            </div>

            <style jsx>{`
                .search-input-small {
                    padding: 8px 12px;
                    border-radius: 6px;
                    border: 1px solid var(--border-light);
                    background: var(--bg-surface);
                    color: var(--text-primary);
                    font-size: 13px;
                    minWidth: 200px;
                }
                .status-pending {
                    background: rgba(245, 158, 11, 0.1);
                    color: #d97706;
                }
                .status-pending .status-dot {
                    background: #d97706;
                }
            `}</style>
        </div>
    );
}
