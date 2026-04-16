'use client';

import { useState, useEffect } from 'react';
import { formatDate, formatCurrency } from '@/app/lib/settings';

export default function SalesOrdersPage() {
    const [orders, setOrders] = useState<any[]>([]);
    const [customers, setCustomers] = useState<any[]>([]);
    const [inventory, setInventory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    
    const [showNewModal, setShowNewModal] = useState(false);
    const [newOrder, setNewOrder] = useState({ 
        customer_id: '', 
        so_number: `SO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        lines: [] as { item_name: string; quantity: number; unit_price: number; tax_amount: number; total_amount: number }[]
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const [oRes, cRes, iRes] = await Promise.all([
                fetch('/api/sales/orders'),
                fetch('/api/sales/customers'),
                fetch('/api/procurement/inventory')
            ]);
            if (oRes.ok) {
                const oData = await oRes.json();
                if (Array.isArray(oData)) setOrders(oData);
            }
            if (cRes.ok) {
                const cData = await cRes.json();
                if (Array.isArray(cData)) setCustomers(cData);
            }
            if (iRes.ok) {
                const iData = await iRes.json();
                if (Array.isArray(iData)) setInventory(iData);
            }
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAddLine = () => {
        setNewOrder(prev => ({
            ...prev,
            lines: [...prev.lines, { item_name: '', quantity: 1, unit_price: 0, tax_amount: 0, total_amount: 0 }]
        }));
    };

    const handleLineChange = (index: number, field: string, value: any) => {
        const newLines = [...newOrder.lines];
        if (field === 'item_name' && value.includes('|')) {
            const [name, price] = value.split('|');
            newLines[index].item_name = name;
            newLines[index].unit_price = parseFloat(price) || 0;
        } else {
            (newLines[index] as any)[field] = field === 'item_name' ? value : parseFloat(value) || 0;
        }
        
        // Recalculate line total (basic implementation: Qty * Price + Tax)
        newLines[index].total_amount = (newLines[index].quantity * newLines[index].unit_price) + newLines[index].tax_amount;
        
        setNewOrder({ ...newOrder, lines: newLines });
    };

    const handleRemoveLine = (index: number) => {
        const newLines = [...newOrder.lines];
        newLines.splice(index, 1);
        setNewOrder({ ...newOrder, lines: newLines });
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        const total_amount = newOrder.lines.reduce((acc, l) => acc + l.total_amount, 0);
        
        try {
            const res = await fetch('/api/sales/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...newOrder, total_amount }),
            });
            if (res.ok) {
                setShowNewModal(false);
                setNewOrder({ 
                    customer_id: '', 
                    so_number: `SO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
                    lines: []
                });
                fetchData();
            } else {
                const err = await res.json();
                alert(err.error || 'Failed to create sales order');
            }
        } catch (error) {
            console.error('Failed to create order:', error);
        }
    };

    const totalNewOrder = newOrder.lines.reduce((acc, l) => acc + l.total_amount, 0);

    return (
        <div className="admin-page">
            <header className="dashboard__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1>Sales Orders</h1>
                    <p className="text-secondary">Process customer orders and track fulfillment status.</p>
                </div>
                <button 
                    onClick={() => setShowNewModal(true)}
                    className="btn btn-primary"
                    style={{ padding: '10px 20px', borderRadius: '12px', fontWeight: 600 }}
                >
                    + Create Sales Order
                </button>
            </header>

            <div className="dashboard__content">
                <div className="panel">
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>SO #</th>
                                    <th>Date</th>
                                    <th>Customer</th>
                                    <th>Total Amount</th>
                                    <th>Status</th>
                                    <th className="text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading && orders.length === 0 ? (
                                    <tr><td colSpan={6} className="text-center py-8 text-secondary">Loading orders...</td></tr>
                                ) : orders.length > 0 ? (
                                    orders.map((o) => (
                                        <tr key={o.id}>
                                            <td><span className="badge badge-outline">{o.so_number}</span></td>
                                            <td>{formatDate(o.order_date)}</td>
                                            <td style={{ fontWeight: 600 }}>{o.customers?.customer_name || '—'}</td>
                                            <td style={{ fontWeight: 600 }}>{formatCurrency(o.total_amount)}</td>
                                            <td>
                                                <span className={`status-pill ${o.status === 'draft' ? 'status-pending' : o.status === 'invoiced' ? 'status-active' : 'status-pending'}`}>
                                                    <span className="status-dot"></span>
                                                    {o.status.toUpperCase()}
                                                </span>
                                            </td>
                                            <td className="text-right">
                                                {o.status !== 'invoiced' && (
                                                    <button 
                                                        className="btn btn-secondary" 
                                                        style={{ padding: '6px 12px', fontSize: '11px' }}
                                                        onClick={() => {
                                                            if (confirm(`Generate invoice for ${o.so_number}? This will post to the General Ledger.`)) {
                                                                fetch('/api/sales/invoices', {
                                                                    method: 'POST',
                                                                    headers: { 'Content-Type': 'application/json' },
                                                                    body: JSON.stringify({ so_id: o.id })
                                                                }).then(res => {
                                                                    if (res.ok) fetchData();
                                                                    else res.json().then(e => alert(e.error));
                                                                });
                                                            }
                                                        }}
                                                    >
                                                        Invoice & Post
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan={6} className="text-center py-8 text-secondary">No sales orders found.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {showNewModal && (
                <div className="modal-overlay" onClick={() => setShowNewModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ width: '800px', maxHeight: '90vh', overflowY: 'auto' }}>
                        <div className="modal-header">
                            <h2>Create New Sales Order</h2>
                            <button className="close-btn" onClick={() => setShowNewModal(false)}>&times;</button>
                        </div>
                        <form onSubmit={handleCreate} style={{ padding: '24px', display: 'grid', gap: '16px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                <div className="form-group">
                                    <label>Customer *</label>
                                    <select 
                                        value={newOrder.customer_id}
                                        onChange={(e) => setNewOrder({ ...newOrder, customer_id: e.target.value })}
                                        required
                                        className="chat-input"
                                        style={{ height: '48px' }}
                                    >
                                        <option value="">-- Select Customer --</option>
                                        {customers.map((c) => (
                                            <option key={c.id} value={c.id}>{c.customer_name} ({c.customer_code})</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Sales Order #</label>
                                    <input 
                                        type="text" 
                                        value={newOrder.so_number} 
                                        readOnly
                                        disabled
                                    />
                                </div>
                            </div>
                            
                            <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '16px 0' }} />
                            
                            <div>
                                <h3 style={{ fontSize: '15px', marginBottom: '12px' }}>Order Line Items</h3>
                                {newOrder.lines.map((line, index) => (
                                    <div key={index} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr auto', gap: '10px', marginBottom: '10px', alignItems: 'center' }}>
                                        <select 
                                            value={`${line.item_name}|${line.unit_price}`}
                                            onChange={(e) => handleLineChange(index, 'item_name', e.target.value)}
                                            required
                                            className="chat-input"
                                        >
                                            <option value="">Select Item...</option>
                                            {inventory.map(i => (
                                                <option key={i.id} value={`${i.item_name}|${i.unit_cost || 0}`}>{i.sku_code} - {i.item_name}</option>
                                            ))}
                                        </select>
                                        <input 
                                            type="number" 
                                            min="1" 
                                            value={line.quantity || ''}
                                            onChange={(e) => handleLineChange(index, 'quantity', e.target.value)}
                                            placeholder="Qty"
                                            required
                                        />
                                        <input 
                                            type="number" 
                                            min="0" 
                                            step="0.01"
                                            value={line.unit_price}
                                            onChange={(e) => handleLineChange(index, 'unit_price', e.target.value)}
                                            placeholder="Price"
                                            required
                                        />
                                        <div style={{ padding: '10px', background: 'var(--bg-element)', borderRadius: '8px', fontSize: '13px', textAlign: 'right' }}>
                                            {formatCurrency(line.total_amount)}
                                        </div>
                                        <button type="button" onClick={() => handleRemoveLine(index)} style={{ padding: '8px', background: '#fee2e2', color: '#b91c1c', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>&times;</button>
                                    </div>
                                ))}
                                <button type="button" onClick={handleAddLine} className="btn" style={{ fontSize: '13px', background: 'var(--bg-element)' }}>+ Add Line Item</button>
                            </div>

                            <div style={{ padding: '20px', background: 'var(--bg-element)', borderRadius: '12px', textAlign: 'right' }}>
                                <span className="text-secondary" style={{ marginRight: '12px' }}>Grand Total:</span>
                                <span style={{ fontSize: '20px', fontWeight: 800, color: 'var(--primary)' }}>{formatCurrency(totalNewOrder)}</span>
                            </div>

                            <div style={{ marginTop: '12px', display: 'flex', gap: '12px' }}>
                                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={newOrder.lines.length === 0}>Save Sales Order</button>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowNewModal(false)} style={{ flex: 1 }}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
