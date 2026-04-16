'use client';

import { useState, useEffect } from 'react';
import { formatCurrency, formatDate } from '@/app/lib/settings';

interface ViewOrderModalProps {
    order: any;
    currency: { currency_symbol: string; currency_code: string };
    onClose: () => void;
}

export default function ViewOrderModal({ order, currency, onClose }: ViewOrderModalProps) {
    const [lines, setLines] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLines = async () => {
            try {
                const res = await fetch(`/api/procurement/orders/${order.id}/lines`);
                const data = await res.json();
                setLines(data);
            } catch (error) {
                console.error('Failed to fetch PO lines:', error);
            } finally {
                setLoading(false);
            }
        };
        if (order?.id) fetchLines();
    }, [order?.id]);

    if (!order) return null;

    return (
        <div className="modal-overlay">
            <div className="modal-content" style={{ maxWidth: '850px' }}>
                <div className="modal-header">
                    <div>
                        <h2>Purchase Order Details</h2>
                        <span className="badge badge-outline" style={{ marginTop: '4px' }}>{order.po_number}</span>
                    </div>
                    <button className="modal-close" onClick={onClose}>×</button>
                </div>

                <div className="order-summary" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px', marginBottom: '32px', background: 'var(--bg-element)', padding: '20px', borderRadius: '12px' }}>
                    <div>
                        <span style={{ fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Vendor</span>
                        <div style={{ fontWeight: 700, fontSize: '15px' }}>{order.vendors?.vendor_name}</div>
                        <div style={{ fontSize: '12px' }}>{order.vendors?.vendor_code}</div>
                    </div>
                    <div>
                        <span style={{ fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Order Date</span>
                        <div style={{ fontWeight: 700, fontSize: '15px' }}>{formatDate(order.order_date)}</div>
                        <div style={{ fontSize: '12px' }}>{new Date(order.order_date).toLocaleTimeString()}</div>
                    </div>
                    <div>
                        <span style={{ fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Status</span>
                        <div>
                            <span className={`status-pill ${order.status === 'pending' ? 'status-pending' : order.status === 'approved' ? 'status-active' : 'status-inactive'}`}>
                                <span className="status-dot"></span>
                                {order.status.toUpperCase()}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="line-items">
                    <h3 style={{ fontSize: '14px', marginBottom: '16px', letterSpacing: '0.05em' }}>ORDERED ITEMS</h3>
                    <div className="line-items-header" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: '12px', padding: '10px', background: 'var(--bg-card)', borderBottom: '2px solid var(--border-light)', fontWeight: 700, fontSize: '11px' }}>
                        <span>ITEM / SKU</span>
                        <span>QUANTITY</span>
                        <span>UNIT PRICE</span>
                        <span className="text-right">SUBTOTAL</span>
                    </div>

                    <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                        {loading ? (
                            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading order items...</div>
                        ) : lines.length > 0 ? (
                            lines.map((line, idx) => (
                                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: '12px', padding: '16px 10px', borderBottom: '1px solid var(--border-light)', fontSize: '14px' }}>
                                    <div>
                                        <div style={{ fontWeight: 600 }}>{line.inventory_items?.item_name || 'Item'}</div>
                                        <div style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>{line.inventory_items?.sku_code}</div>
                                    </div>
                                    <div>{line.quantity}</div>
                                    <div>{currency.currency_symbol}{Number(line.unit_price).toLocaleString()}</div>
                                    <div className="text-right" style={{ fontWeight: 700 }}>
                                        {formatCurrency(line.quantity * line.unit_price, currency.currency_symbol, currency.currency_code)}
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>No items found for this PO.</div>
                        )}
                    </div>
                </div>

                <div className="modal-footer-custom" style={{ marginTop: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '2px solid var(--border-light)', paddingTop: '24px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {order.status === 'approved' && (
                            <div style={{ padding: '12px 16px', background: 'var(--success-light)', color: 'var(--success)', borderRadius: '8px', fontSize: '12px', fontWeight: 600 }}>
                                This order has been officially approved for receipt.
                            </div>
                        )}
                        {order.invoice_url && (
                             <a 
                                href={order.invoice_url} 
                                target="_blank" 
                                rel="noreferrer"
                                style={{ 
                                    display: 'flex', 
                                    alignItems: 'center', 
                                    gap: '10px', 
                                    padding: '12px 16px', 
                                    background: 'var(--bg-card)', 
                                    borderRadius: '8px', 
                                    border: '1px solid var(--border-light)',
                                    textDecoration: 'none',
                                    color: 'var(--primary)',
                                    fontSize: '13px',
                                    fontWeight: 600,
                                    transition: 'all 0.2s'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--primary)'}
                                onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-light)'}
                             >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                                View Attached Invoice
                             </a>
                        )}
                    </div>
                    <div className="text-right">
                        <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Grand Total</span>
                        <div style={{ fontSize: '32px', fontWeight: 800, color: 'var(--primary)', lineHeight: 1 }}>
                            {formatCurrency(order.total_amount, currency.currency_symbol, currency.currency_code)}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
