'use client';

import { useState, useEffect } from 'react';
import { formatDate, formatCurrency } from '@/app/lib/settings';

export default function ProductionPage() {
    const [orders, setOrders] = useState<any[]>([]);
    const [inventory, setInventory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showNewModal, setShowNewModal] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<any>(null);
    const [updatingId, setUpdatingId] = useState<string | null>(null);
    const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

    const [newOrder, setNewOrder] = useState({
        item_id: '',
        planned_quantity: 1,
        start_date: new Date().toISOString().split('T')[0],
        end_date: '',
        labor_hours_estimated: 0,
        labor_rate_estimated: 0,
        overhead_percentage: 0
    });

    const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 4000);
    };

    const fetchData = async () => {
        setLoading(true);
        try {
            const [orderRes, invRes] = await Promise.all([
                fetch('/api/mfg/production'),
                fetch('/api/procurement/inventory')
            ]);
            if (orderRes.ok) setOrders(await orderRes.json());
            if (invRes.ok) setInventory(await invRes.json());
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, []);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/mfg/production', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newOrder),
            });
            if (res.ok) {
                setShowNewModal(false);
                setNewOrder({ item_id: '', planned_quantity: 1, start_date: new Date().toISOString().split('T')[0], end_date: '', labor_hours_estimated: 0, labor_rate_estimated: 0, overhead_percentage: 0 });
                fetchData();
                showToast('Work Order created successfully');
            } else {
                const d = await res.json();
                showToast(d.error || 'Failed to create order', 'error');
            }
        } catch {
            showToast('Network error', 'error');
        }
    };

    const handleUpdateStatus = async (id: string, newStatus: string) => {
        setUpdatingId(id);
        try {
            const res = await fetch('/api/mfg/production', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, status: newStatus }),
            });
            const data = await res.json();
            if (res.ok) {
                fetchData();
                if (newStatus === 'in_progress') showToast('Materials issued — Journal Entry created ✓');
                else if (newStatus === 'completed') {
                    const b = data.integration?.breakdown;
                    if (b) showToast(`Order complete — Mat: ${formatCurrency(b.material)} | Labor: ${formatCurrency(b.labor)} | OH: ${formatCurrency(b.overhead)}`);
                    else showToast('Order completed ✓');
                }
            } else {
                showToast(data.error || 'Update failed', 'error');
            }
        } catch {
            showToast('Network error', 'error');
        } finally {
            setUpdatingId(null);
        }
    };

    // --- Helpers ---

    const getShortageStatus = (mat: any) => {
        const stockItem = inventory.find(i => i.id === mat.component?.id);
        const stock = stockItem?.stock_on_hand || 0;
        const isShort = stock < mat.required_quantity;
        return { isShort, stock, shortage: isShort ? mat.required_quantity - stock : 0 };
    };

    const estimateOrderCost = (order: any) => {
        const matCost = (order.materials || []).reduce((acc: number, m: any) => {
            const inv = inventory.find(i => i.id === m.component?.id);
            return acc + ((inv?.unit_cost || 0) * m.required_quantity);
        }, 0);
        const laborCost = (order.labor_hours_estimated || 0) * (order.labor_rate_estimated || 0);
        const overheadCost = (matCost + laborCost) * ((order.overhead_percentage || 0) / 100);
        return { matCost, laborCost, overheadCost, total: matCost + laborCost + overheadCost };
    };

    const getMaterialReadiness = (order: any) => {
        if (!order.materials?.length) return { label: 'No BOM', ok: true, count: 0, total: 0 };
        const shortCount = order.materials.filter((m: any) => getShortageStatus(m).isShort).length;
        return {
            label: shortCount > 0 ? `${shortCount} short` : 'Ready',
            ok: shortCount === 0,
            count: shortCount,
            total: order.materials.length
        };
    };

    // Cost preview for the modal
    const previewLaborCost = newOrder.labor_hours_estimated * newOrder.labor_rate_estimated;
    const previewOverhead = previewLaborCost * (newOrder.overhead_percentage / 100);
    const previewTotal = previewLaborCost + previewOverhead;

    // KPI data
    const inProgressOrders = orders.filter(o => o.status === 'in_progress');
    const wipValue = inProgressOrders.reduce((a, o) => a + estimateOrderCost(o).total, 0);

    return (
        <div className="admin-page">
            {/* Toast */}
            {toast && (
                <div className={`toast toast--${toast.type}`}>
                    {toast.msg}
                </div>
            )}

            {/* Header */}
            <header className="dashboard__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1>Production Control</h1>
                    <p className="text-secondary">Manage work orders, track materials and financial impact.</p>
                </div>
                <button onClick={() => setShowNewModal(true)} className="btn-primary">
                    + New Work Order
                </button>
            </header>

            {/* KPI Strip */}
            <div className="kpi-strip">
                <div className="kpi-metric">
                    <span className="kpi-metric__label">Total Orders</span>
                    <span className="kpi-metric__value">{orders.length}</span>
                </div>
                <div className="kpi-metric">
                    <span className="kpi-metric__label">In Progress</span>
                    <span className="kpi-metric__value">{inProgressOrders.length}</span>
                </div>
                <div className="kpi-metric">
                    <span className="kpi-metric__label">Completed</span>
                    <span className="kpi-metric__value">{orders.filter(o => o.status === 'completed').length}</span>
                </div>
                <div className="kpi-metric">
                    <span className="kpi-metric__label">Est. WIP Value</span>
                    <span className="kpi-metric__value kpi-metric__value--accent">{formatCurrency(wipValue)}</span>
                </div>
            </div>

            {/* Orders Table */}
            <div className="panel">
                <div className="table-responsive">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Work Order</th>
                                <th>Produced Item</th>
                                <th>Qty</th>
                                <th>Materials</th>
                                <th>Est. Cost</th>
                                <th>Status</th>
                                <th>Timeline</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading && orders.length === 0 ? (
                                <tr><td colSpan={8} className="text-center py-8 text-secondary">Loading work orders...</td></tr>
                            ) : orders.length > 0 ? orders.map((o) => {
                                const cost = estimateOrderCost(o);
                                const readiness = getMaterialReadiness(o);
                                const isBusy = updatingId === o.id;
                                const isSelected = selectedOrder?.id === o.id;

                                return (
                                    <tr key={o.id} style={{ opacity: isBusy ? 0.5 : 1 }}>
                                        <td>
                                            <button
                                                className="table-link"
                                                onClick={() => setSelectedOrder(isSelected ? null : o)}
                                            >
                                                {o.order_number}
                                            </button>
                                        </td>
                                        <td>
                                            <div style={{ fontWeight: 500 }}>{o.item?.item_name}</div>
                                            <div className="table-sub">{o.item?.sku_code}</div>
                                        </td>
                                        <td style={{ fontWeight: 600 }}>
                                            {o.planned_quantity} <span className="text-muted">{o.item?.uom}</span>
                                        </td>
                                        <td>
                                            <span className={readiness.ok ? 'stock-ok' : 'stock-short'}>
                                                {readiness.ok ? '✓' : '⚠'} {readiness.label}
                                            </span>
                                            {readiness.total > 0 && (
                                                <div className="table-sub">{readiness.total} component{readiness.total > 1 ? 's' : ''}</div>
                                            )}
                                        </td>
                                        <td>
                                            {o.status === 'completed' && o.actual_labor_cost !== null ? (
                                                <div>
                                                    <div style={{ fontWeight: 600 }}>{formatCurrency((o.actual_labor_cost || 0) + (o.actual_overhead_cost || 0) + cost.matCost)}</div>
                                                    <div className="table-sub">Actual</div>
                                                </div>
                                            ) : cost.total > 0 ? (
                                                <div>
                                                    <div style={{ fontWeight: 600 }}>{formatCurrency(cost.total)}</div>
                                                    <div className="table-sub">Estimated</div>
                                                </div>
                                            ) : (
                                                <span className="text-muted">—</span>
                                            )}
                                        </td>
                                        <td>
                                            <span className={`status-pill status-pill--${o.status}`}>
                                                <span className="status-pill__dot" />
                                                {o.status.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="table-sub">
                                                {o.start_date ? formatDate(o.start_date) : '—'}
                                                {' → '}
                                                {o.end_date ? formatDate(o.end_date) : '—'}
                                            </div>
                                        </td>
                                        <td>
                                            <select
                                                className="table-action-select"
                                                value={o.status}
                                                disabled={isBusy || o.status === 'completed' || o.status === 'cancelled'}
                                                onChange={(e) => handleUpdateStatus(o.id, e.target.value)}
                                            >
                                                <option value="planned">Planned</option>
                                                <option value="in_progress">In Progress</option>
                                                <option value="completed">Completed</option>
                                                <option value="cancelled">Cancelled</option>
                                            </select>
                                        </td>
                                    </tr>
                                );
                            }) : (
                                <tr><td colSpan={8} className="text-center py-8 text-secondary">No production orders yet. Create your first work order above.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Detail Panel */}
            {selectedOrder && (() => {
                const o = orders.find(x => x.id === selectedOrder.id) || selectedOrder;
                const cost = estimateOrderCost(o);
                return (
                    <div className="detail-panel">
                        <div className="detail-panel__header">
                            <span className="detail-panel__title">
                                Work Order Detail — {o.order_number}
                            </span>
                            <button className="detail-panel__close" onClick={() => setSelectedOrder(null)}>✕</button>
                        </div>
                        <div className="detail-panel__body">
                            {/* Left: Bill of Materials */}
                            <div className="detail-panel__section">
                                <div className="detail-panel__section-title">Bill of Materials</div>
                                {o.materials?.length > 0 ? (
                                    <table className="data-table" style={{ fontSize: '13px' }}>
                                        <thead>
                                            <tr>
                                                <th>Component</th>
                                                <th className="text-right">Required</th>
                                                <th className="text-right">In Stock</th>
                                                <th className="text-right">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {o.materials.map((m: any) => {
                                                const c = getShortageStatus(m);
                                                return (
                                                    <tr key={m.id}>
                                                        <td style={{ fontWeight: 500 }}>{m.component?.item_name}</td>
                                                        <td className="text-right">{m.required_quantity} {m.component?.uom}</td>
                                                        <td className={`text-right ${c.isShort ? 'stock-short' : 'stock-ok'}`}>{c.stock}</td>
                                                        <td className="text-right">
                                                            {c.isShort
                                                                ? <span className="stock-short">Short {c.shortage}</span>
                                                                : <span className="stock-ok">OK</span>
                                                            }
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                ) : <p className="text-secondary" style={{ fontSize: '13px' }}>No BOM linked to this item.</p>}
                            </div>

                            {/* Right: Cost Breakdown */}
                            <div className="detail-panel__section">
                                <div className="detail-panel__section-title">Cost Breakdown</div>
                                <div className="cost-list">
                                    <div className="cost-row">
                                        <span className="cost-row__label">Materials</span>
                                        <span className="cost-row__value">{formatCurrency(cost.matCost)}</span>
                                    </div>
                                    <div className="cost-row">
                                        <span className="cost-row__label">
                                            Labor ({o.labor_hours_estimated || 0}h × {formatCurrency(o.labor_rate_estimated || 0)}/hr)
                                        </span>
                                        <span className="cost-row__value">{formatCurrency(cost.laborCost)}</span>
                                    </div>
                                    <div className="cost-row">
                                        <span className="cost-row__label">Overhead ({o.overhead_percentage || 0}%)</span>
                                        <span className="cost-row__value">{formatCurrency(cost.overheadCost)}</span>
                                    </div>
                                    <div className="cost-total">
                                        <span className="cost-total__label">Total Estimated Cost</span>
                                        <span className="cost-total__value">{formatCurrency(cost.total)}</span>
                                    </div>
                                    {o.planned_quantity > 0 && cost.total > 0 && (
                                        <div className="table-sub" style={{ textAlign: 'right', marginTop: '8px' }}>
                                            Unit cost: <strong>{formatCurrency(cost.total / o.planned_quantity)}</strong> / {o.item?.uom}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* New Work Order Modal */}
            {showNewModal && (
                <div className="modal-overlay" onClick={() => setShowNewModal(false)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: '600px' }}>
                        <div className="modal-header">
                            <h2>New Work Order</h2>
                            <button className="detail-panel__close" onClick={() => setShowNewModal(false)}>✕</button>
                        </div>
                        
                        {inventory.length === 0 ? (
                            <div style={{ padding: '24px' }}>
                                <div className="alert-error">
                                    <strong>Master Data Missing:</strong> There are no inventory items defined in the system.
                                </div>
                                <p className="text-secondary" style={{ fontSize: '14px', marginBottom: '24px' }}>
                                    Before you can launch a work order, you must first create an item to produce. Go to the Procurement module to set up your inventory catalog.
                                </p>
                                <div className="modal-actions">
                                    <button type="button" className="btn-secondary" onClick={() => setShowNewModal(false)}>Close</button>
                                </div>
                            </div>
                        ) : (
                        <form onSubmit={handleCreate} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {/* Item & Quantity */}
                            <div className="form-grid form-grid--2col">
                                <div className="form-group">
                                    <label>Item to Produce *</label>
                                    <select value={newOrder.item_id} onChange={e => setNewOrder({ ...newOrder, item_id: e.target.value })} required>
                                        <option value="">Select item…</option>
                                        {inventory.map(i => <option key={i.id} value={i.id}>{i.item_name} ({i.sku_code})</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Planned Qty *</label>
                                    <input type="number" min="1" value={newOrder.planned_quantity} onChange={e => setNewOrder({ ...newOrder, planned_quantity: parseFloat(e.target.value) || 1 })} required />
                                </div>
                            </div>

                            {/* Timeline */}
                            <div className="form-grid form-grid--2col">
                                <div className="form-group">
                                    <label>Start Date</label>
                                    <input type="date" value={newOrder.start_date} onChange={e => setNewOrder({ ...newOrder, start_date: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label>Target Completion</label>
                                    <input type="date" value={newOrder.end_date} onChange={e => setNewOrder({ ...newOrder, end_date: e.target.value })} />
                                </div>
                            </div>

                            {/* Labor & Overhead */}
                            <div className="form-section">
                                <div className="form-section__title">Labor & Overhead Costing</div>
                                <div className="form-grid form-grid--3col">
                                    <div className="form-group">
                                        <label>Est. Labor Hours</label>
                                        <input type="number" min="0" step="0.5" value={newOrder.labor_hours_estimated} onChange={e => setNewOrder({ ...newOrder, labor_hours_estimated: parseFloat(e.target.value) || 0 })} />
                                    </div>
                                    <div className="form-group">
                                        <label>Labor Rate ($/hr)</label>
                                        <input type="number" min="0" step="0.01" value={newOrder.labor_rate_estimated} onChange={e => setNewOrder({ ...newOrder, labor_rate_estimated: parseFloat(e.target.value) || 0 })} />
                                    </div>
                                    <div className="form-group">
                                        <label>Overhead (%)</label>
                                        <input type="number" min="0" max="100" step="0.5" value={newOrder.overhead_percentage} onChange={e => setNewOrder({ ...newOrder, overhead_percentage: parseFloat(e.target.value) || 0 })} />
                                    </div>
                                </div>
                            </div>

                            {/* Cost Preview */}
                            {previewTotal > 0 && (
                                <div className="form-summary">
                                    <span className="form-summary__label">
                                        Est. job cost (excl. materials): Labor {formatCurrency(previewLaborCost)}
                                        {previewOverhead > 0 && ` + OH ${formatCurrency(previewOverhead)}`}
                                    </span>
                                    <span className="form-summary__value">{formatCurrency(previewTotal)}</span>
                                </div>
                            )}

                            <p className="form-hint">
                                Material costs are calculated automatically from the BOM when the order starts.
                            </p>

                            {/* Actions */}
                            <div className="modal-actions">
                                <button type="submit" className="btn-primary" disabled={!newOrder.item_id}>Launch Order</button>
                                <button type="button" className="btn-secondary" onClick={() => setShowNewModal(false)}>Cancel</button>
                            </div>
                        </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
