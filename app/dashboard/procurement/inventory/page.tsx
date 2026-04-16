"use client";

import { useState, useEffect } from 'react';
import AddItemModal from './AddItemModal';
import AdjustStockModal from './AdjustStockModal';
import ViewTransactionsModal from './ViewTransactionsModal';
import { getSystemSettings, formatCurrency } from '@/app/lib/settings';

export default function InventoryPage() {
    const [items, setItems] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [systemSettings, setSystemSettings] = useState<any>({ currency_symbol: '$', currency_code: 'USD' });
    
    const [adjustItem, setAdjustItem] = useState<any | null>(null);
    const [viewItem, setViewItem] = useState<any | null>(null);

    const fetchItems = async () => {
        setLoading(true);
        try {
            const [res, sData] = await Promise.all([
                fetch('/api/procurement/inventory'),
                getSystemSettings()
            ]);
            const data = await res.json();
            setItems(data);
            setSystemSettings(sData);
        } catch (error) {
            console.error('Failed to fetch inventory:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchItems();
    }, []);

    const handleRefresh = () => {
        fetchItems();
    };

    return (
        <div className="admin-page">
            <header className="dashboard__header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <h1>Inventory & SKUs</h1>
                        <p className="text-secondary">Track stock on hand, manage reorder points, and oversee units of measure.</p>
                    </div>
                    <AddItemModal onRefresh={handleRefresh} />
                </div>
            </header>

            <div className="dashboard__content">
                <div className="panel">
                    <div className="panel__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h2 className="panel__title" style={{ margin: 0 }}>Item Master</h2>
                        <div className="table-actions">
                            <input 
                                type="text" 
                                placeholder="Search SKUs or names..." 
                                className="search-input"
                                style={{
                                    padding: '8px 12px',
                                    borderRadius: '6px',
                                    border: '1px solid var(--border-light)',
                                    background: 'var(--bg-surface)',
                                    color: 'var(--text-primary)',
                                    fontSize: '14px',
                                    minWidth: '240px'
                                }}
                            />
                        </div>
                    </div>

                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>SKU Code</th>
                                    <th>Item Name</th>
                                    <th>Category</th>
                                    <th>UOM</th>
                                    <th>Stock Level</th>
                                    <th>Reorder Point</th>
                                    <th>Status</th>
                                    <th className="text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items && items.length > 0 ? (
                                    items.map((item) => {
                                        const isLowStock = Number(item.stock_on_hand) <= Number(item.reorder_point);
                                        return (
                                            <tr key={item.id}>
                                                <td>
                                                    <span className="badge badge-outline" style={{ fontWeight: 600 }}>{item.sku_code}</span>
                                                </td>
                                                <td>
                                                    <div className="user-info">
                                                        <div className="user-avatar" style={{ background: 'var(--success-light)', color: 'var(--success)', borderRadius: '6px' }}>
                                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                                <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
                                                            </svg>
                                                        </div>
                                                        <div>
                                                            <div className="user-name">{item.item_name}</div>
                                                            <div className="user-id">
                                                                Unit Cost: {formatCurrency(item.unit_cost, systemSettings.currency_symbol, systemSettings.currency_code)}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>{item.item_category}</td>
                                                <td>{item.uom}</td>
                                                <td>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                        <span style={{ 
                                                            fontWeight: 700, 
                                                            color: isLowStock ? 'var(--danger)' : 'var(--text-primary)',
                                                            fontSize: '15px'
                                                        }}>
                                                            {Number(item.stock_on_hand).toLocaleString()}
                                                        </span>
                                                        {isLowStock && (
                                                            <span className="badge" style={{ 
                                                                background: 'rgba(239, 68, 68, 0.1)', 
                                                                color: 'var(--danger)',
                                                                fontSize: '10px',
                                                                padding: '1px 6px'
                                                            }}>LOW</span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td>{item.reorder_point}</td>
                                                <td>
                                                    <span className={`status-pill ${item.status === 'active' ? 'status-active' : 'status-inactive'}`}>
                                                        <span className="status-dot"></span>
                                                        {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                                                    </span>
                                                </td>
                                                <td className="text-right">
                                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                                                        <button 
                                                            className="btn-icon" 
                                                            title="Adjust Stock"
                                                            onClick={() => setAdjustItem(item)}
                                                        >
                                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                                <path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                                                            </svg>
                                                        </button>
                                                        <button 
                                                            className="btn-icon" 
                                                            title="View Transactions"
                                                            onClick={() => setViewItem(item)}
                                                        >
                                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={8} className="text-center py-8">
                                            <div className="text-secondary">No items found. Register your first SKU to manage inventory.</div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {adjustItem && (
                <AdjustStockModal 
                    item={adjustItem} 
                    onRefresh={handleRefresh} 
                    onClose={() => setAdjustItem(null)} 
                />
            )}

            {viewItem && (
                <ViewTransactionsModal 
                    item={viewItem} 
                    onClose={() => setViewItem(null)} 
                />
            )}
        </div>
    );
}
