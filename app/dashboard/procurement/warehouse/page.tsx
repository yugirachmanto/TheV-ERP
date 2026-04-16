'use client';

import { useState, useEffect } from 'react';
import { formatDate } from '@/app/lib/settings';

export default function WarehousePage() {
    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [receivingOrder, setReceivingOrder] = useState<any | null>(null);
    const [receiptData, setReceiptData] = useState<any[]>([]);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/procurement/orders');
            const data = await res.json();
            // Only show APPROVED orders in the warehouse
            setOrders(data.filter((o: any) => o.status === 'approved'));
        } catch (error) {
            console.error('Failed to fetch orders:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    const startReceipt = async (order: any) => {
        // Fetch original line items for this PO
        // (In a real ERP, we'd have a separate endpoint for PO lines)
        // For now, we'll just mock the items based on the order
        setReceivingOrder(order);
        setReceiptData([]); 
        
        // We'll need to fetch the PO lines from the database
        const res = await fetch(`/api/procurement/orders/${order.id}/lines`);
        if (res.ok) {
            const lines = await res.json();
            setReceiptData(lines.map((l: any) => ({
                item_id: l.item_id,
                sku_code: l.inventory_items?.sku_code,
                item_name: l.inventory_items?.item_name,
                quantity_ordered: l.quantity,
                quantity_received: l.quantity // Default to full receipt
            })));
        }
    };

    const [uploading, setUploading] = useState(false);
    const [fileUrl, setFileUrl] = useState<string | null>(null);

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        try {
            // In a real app, we'd upload to Supabase Storage here
            // For now, we'll mock the URL or provide a placeholder
            // (The user needs to create the bucket 'erp-documents' first)
            setFileUrl(`https://placeholder.vault/docs/${file.name}`);
            console.log('File pending upload:', file.name);
        } catch (error) {
            console.error('Upload failed:', error);
        } finally {
            setUploading(false);
        }
    };

    const postReceipt = async () => {
        setLoading(true);
        try {
            const grNumber = `GR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
            const res = await fetch('/api/procurement/warehouse/receive', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    po_id: receivingOrder.id,
                    gr_number: grNumber,
                    lines: receiptData,
                    attachment_url: fileUrl // Link the physical document
                }),
            });

            if (res.ok) {
                setReceivingOrder(null);
                setFileUrl(null);
                fetchOrders();
            } else {
                const err = await res.json();
                alert(err.error || 'Failed to post receipt');
            }
        } catch (error) {
            console.error('Receipt posting error:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="admin-page">
            <header className="dashboard__header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <h1>Warehouse & Receiving</h1>
                        <p className="text-secondary">Track inbound shipments and update stock levels on arrival.</p>
                    </div>
                </div>
            </header>

            <div className="dashboard__content">
                <div className="panel">
                    <h2 className="panel__title">Pending Inbound Shipments (Approved POs)</h2>
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>PO Number</th>
                                    <th>Vendor</th>
                                    <th>Order Date</th>
                                    <th>Total Qty</th>
                                    <th>Status</th>
                                    <th className="text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={6} className="text-center py-8">Updating list...</td></tr>
                                ) : orders.length > 0 ? (
                                    orders.map((o) => (
                                        <tr key={o.id}>
                                            <td><span className="badge badge-outline">{o.po_number}</span></td>
                                            <td style={{ fontWeight: 600 }}>{o.vendors?.vendor_name}</td>
                                            <td>{new Date(o.order_date).toLocaleDateString()}</td>
                                            <td>(Various Items)</td>
                                            <td><span className="status-pill status-active"><span className="status-dot"></span>APPROVED</span></td>
                                            <td className="text-right">
                                                <button className="btn-primary" onClick={() => startReceipt(o)} style={{ padding: '6px 16px', fontSize: '12px' }}>
                                                    Post Goods Receipt
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan={6} className="text-center py-8 text-secondary">No approved orders waiting to be received.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Receipt Modal */}
            {receivingOrder && (
                <div className="modal-overlay">
                    <div className="modal-content" style={{ maxWidth: '700px' }}>
                        <div className="modal-header">
                            <h2>Receive Goods: {receivingOrder.po_number}</h2>
                            <button className="modal-close" onClick={() => setReceivingOrder(null)}>×</button>
                        </div>
                        <div style={{ marginBottom: '24px' }}>
                            <p style={{ margin: 0, fontSize: '13px' }}><strong>Vendor:</strong> {receivingOrder.vendors?.vendor_name}</p>
                            <p style={{ margin: '4px 0 0 0', fontSize: '13px' }}><strong>Date:</strong> {formatDate(new Date())}</p>
                        </div>

                        <div className="line-items-header" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1.5fr', gap: '12px', padding: '10px', background: 'var(--bg-element)', borderRadius: '6px', fontWeight: 700, fontSize: '11px', marginBottom: '8px' }}>
                            <span>ITEM / SKU</span>
                            <span>ORDERED</span>
                            <span>RECEIVING NOW</span>
                        </div>

                        <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                            {receiptData.map((line, idx) => (
                                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1.5fr', gap: '12px', padding: '12px 10px', borderBottom: '1px solid var(--border-light)', alignItems: 'center' }}>
                                    <div>
                                        <div style={{ fontWeight: 600 }}>{line.item_name}</div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{line.sku_code}</div>
                                    </div>
                                    <div style={{ fontWeight: 700 }}>{line.quantity_ordered}</div>
                                    <input 
                                        type="number" 
                                        max={line.quantity_ordered}
                                        value={line.quantity_received}
                                        onChange={(e) => {
                                            const newData = [...receiptData];
                                            newData[idx].quantity_received = e.target.value;
                                            setReceiptData(newData);
                                        }}
                                        style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border-light)' }} 
                                    />
                                </div>
                            ))}
                        </div>

                        {/* Document Attachment Section */}
                        <div style={{ marginTop: '24px', background: 'var(--bg-element)', padding: '16px', borderRadius: '12px', border: '1px dashed var(--border-light)' }}>
                            <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '8px', color: 'var(--primary)' }}>Physical Document Attachment (Invoice/Receipt)</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                <label className="file-upload-btn" style={{ 
                                    padding: '8px 16px', 
                                    background: 'var(--bg-surface)', 
                                    border: '1px solid var(--border-light)', 
                                    borderRadius: '8px', 
                                    cursor: 'pointer',
                                    fontSize: '12px',
                                    fontWeight: 600
                                }}>
                                    {uploading ? 'Processing...' : 'Choose File...'}
                                    <input type="file" hidden onChange={handleFileUpload} />
                                </label>
                                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                                    {fileUrl ? `✓ Document attached: ${fileUrl.split('/').pop()}` : 'No file selected (Image or PDF)'}
                                </span>
                            </div>
                        </div>

                        <div className="modal-footer" style={{ marginTop: '24px' }}>
                            <button className="btn-secondary" onClick={() => setReceivingOrder(null)}>Cancel</button>
                            <button className="btn-primary" onClick={postReceipt}>Post to Inventory</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
