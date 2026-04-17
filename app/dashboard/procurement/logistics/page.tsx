'use client';

import { useState, useEffect } from 'react';
import { getSystemSettings, formatCurrency, formatDate } from '@/app/lib/settings';
import DatePicker from '@/components/DatePicker';

export default function LogisticsPage() {
    const [shipments, setShipments] = useState<any[]>([]);
    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [systemSettings, setSystemSettings] = useState<any>({ currency_symbol: '$', currency_code: 'USD' });

    // Form state
    const [newShipment, setNewShipment] = useState({
        po_id: '',
        carrier: '',
        tracking_number: '',
        shipment_status: 'shipped',
        estimated_arrival: '',
        shipping_cost: 0
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const [sRes, oRes, settings] = await Promise.all([
                fetch('/api/procurement/logistics'),
                fetch('/api/procurement/orders'),
                getSystemSettings()
            ]);
            
            const sData = await sRes.json();
            const oData = await oRes.json();
            
            if (Array.isArray(sData)) setShipments(sData);
            if (Array.isArray(oData)) {
                setOrders(oData.filter((o: any) => o.status === 'approved'));
            }
            setSystemSettings(settings);
        } catch (error) {
            console.error('Failed to fetch logistics data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/procurement/logistics', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newShipment),
            });
            if (res.ok) {
                setIsModalOpen(false);
                fetchData();
                setNewShipment({ po_id: '', carrier: '', tracking_number: '', shipment_status: 'shipped', estimated_arrival: '', shipping_cost: 0 });
            }
        } catch (error) {
            console.error('Failed to register shipment:', error);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'delivered': return 'var(--success)';
            case 'delayed': return 'var(--danger)';
            case 'customs': return 'var(--warning)';
            default: return 'var(--primary)';
        }
    };

    return (
        <div className="admin-page">
            <header className="dashboard__header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <h1>Logistics & Supply Chain</h1>
                        <p className="text-secondary">Oversee inbound shipments and monitor carrier performance.</p>
                    </div>
                    <button className="btn-primary" onClick={() => setIsModalOpen(true)}>+ Register New Shipment</button>
                </div>
            </header>

            <div className="dashboard__content">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '24px' }}>
                    <div className="panel">
                        <h2 className="panel__title">Active Inbound Shipments</h2>
                        <div className="table-responsive">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>PO Reference</th>
                                        <th>Carrier / Tracking</th>
                                        <th>Est. Arrival</th>
                                        <th>Status</th>
                                        <th className="text-right">Shipping Cost</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr><td colSpan={5} className="text-center py-8">Tracking shipments...</td></tr>
                                    ) : shipments.length > 0 ? (
                                        shipments.map((s) => (
                                            <tr key={s.id}>
                                                <td>
                                                    <span className="badge badge-outline">{s.purchase_orders?.po_number}</span>
                                                    <div style={{ fontSize: '11px', marginTop: '4px' }}>{s.purchase_orders?.vendors?.vendor_name}</div>
                                                </td>
                                                <td>
                                                    <div style={{ fontWeight: 600 }}>{s.carrier}</div>
                                                    <code style={{ fontSize: '12px', background: 'var(--bg-element)', padding: '2px 6px', borderRadius: '4px' }}>{s.tracking_number}</code>
                                                </td>
                                                <td>{formatDate(s.estimated_arrival)}</td>
                                                <td>
                                                    <span className="status-pill" style={{ color: getStatusColor(s.shipment_status), border: `1px solid ${getStatusColor(s.shipment_status)}`, background: 'none' }}>
                                                        <span className="status-dot" style={{ background: getStatusColor(s.shipment_status) }}></span>
                                                        {s.shipment_status.toUpperCase().replace('_', ' ')}
                                                    </span>
                                                </td>
                                                <td className="text-right" style={{ fontWeight: 700 }}>
                                                    {formatCurrency(s.shipping_cost, systemSettings.currency_symbol, systemSettings.currency_code)}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr><td colSpan={5} className="text-center py-8 text-secondary">No active shipments being tracked.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="panel secondary-panel">
                        <h2 className="panel__title">Logistics Timeline</h2>
                        <div className="timeline" style={{ padding: '4px' }}>
                            {shipments.slice(0, 5).map((s, idx) => (
                                <div key={idx} style={{ 
                                    paddingLeft: '20px', 
                                    borderLeft: `2px solid ${getStatusColor(s.shipment_status)}`, 
                                    paddingBottom: '24px', 
                                    position: 'relative' 
                                }}>
                                    <div style={{ 
                                        position: 'absolute', 
                                        left: '-7px', 
                                        top: '0', 
                                        width: '12px', 
                                        height: '12px', 
                                        borderRadius: '50%', 
                                        background: getStatusColor(s.shipment_status) 
                                    }}></div>
                                    <div style={{ fontSize: '12px', fontWeight: 700, color: getStatusColor(s.shipment_status) }}>{s.shipment_status.toUpperCase()}</div>
                                    <div style={{ fontSize: '14px', fontWeight: 600 }}>{s.purchase_orders?.po_number} - {s.carrier}</div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Arriving on {new Date(s.estimated_arrival).toDateString()}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Register Shipment Modal */}
            {isModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h2>Register Inbound Shipment</h2>
                            <button className="modal-close" onClick={() => setIsModalOpen(false)}>×</button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label>Selection Approved PO</label>
                                <select 
                                    required 
                                    value={newShipment.po_id} 
                                    onChange={(e) => setNewShipment({...newShipment, po_id: e.target.value})}
                                >
                                    <option value="">-- Select Order --</option>
                                    {orders.map(o => (
                                        <option key={o.id} value={o.id}>{o.po_number} ({o.vendors?.vendor_name})</option>
                                    ))}
                                </select>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                <div className="form-group">
                                    <label>Carrier Name</label>
                                    <input type="text" 
                                        required 
                                        placeholder="e.g. DHL, FedEx" 
                                        value={newShipment.carrier}
                                        onChange={(e) => setNewShipment({...newShipment, carrier: e.target.value})}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Tracking Number</label>
                                    <input type="text" 
                                        placeholder="1Z...." 
                                        value={newShipment.tracking_number}
                                        onChange={(e) => setNewShipment({...newShipment, tracking_number: e.target.value})}
                                    />
                                </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                <div className="form-group">
                                    <label>Shipment Status</label>
                                    <select 
                                        value={newShipment.shipment_status}
                                        onChange={(e) => setNewShipment({...newShipment, shipment_status: e.target.value})}
                                    >
                                        <option value="shipped">Shipped</option>
                                        <option value="in_transit">In Transit</option>
                                        <option value="customs">Customs</option>
                                        <option value="delivered">Delivered</option>
                                        <option value="delayed">Delayed</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Estimated Arrival</label>
                                    <DatePicker
                                        required
                                        value={newShipment.estimated_arrival}
                                        onChange={(date) => setNewShipment({...newShipment, estimated_arrival: date})}
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Shipping Cost ({systemSettings.currency_code})</label>
                                <input type="number" 
                                    step="0.01" 
                                    value={newShipment.shipping_cost}
                                    onChange={(e) => setNewShipment({...newShipment, shipping_cost: Number(e.target.value)})}
                                />
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                                <button type="submit" className="btn-primary">Register Shipment</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <style jsx>{`
                input, select {
                    width: 100%;
                    padding: 10px 12px;
                    border-radius: 8px;
                    border: 1px solid var(--border-light);
                    background: var(--bg-surface);
                    color: var(--text-primary);
                    outline: none;
                }
            `}</style>
        </div>
    );
}
