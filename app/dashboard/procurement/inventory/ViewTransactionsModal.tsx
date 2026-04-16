'use client';

import { useState, useEffect } from 'react';

interface ViewTransactionsModalProps {
    item: any;
    onClose: () => void;
}

export default function ViewTransactionsModal({ item, onClose }: ViewTransactionsModalProps) {
    const [transactions, setTransactions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchTransactions = async () => {
            try {
                const res = await fetch(`/api/procurement/inventory/transactions?item_id=${item.id}`);
                const data = await res.json();
                if (res.ok) {
                    setTransactions(data);
                }
            } catch (error) {
                console.error('Failed to fetch transactions:', error);
            } finally {
                setLoading(false);
            }
        };

        if (item) {
            fetchTransactions();
        }
    }, [item]);

    if (!item) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" style={{ maxWidth: '800px' }} onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Stock Ledger - {item.sku_code}</h2>
                    <button className="modal-close" onClick={onClose}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                    </button>
                </div>

                <div style={{ marginBottom: '24px', display: 'flex', gap: '32px' }}>
                    <div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Item Name</div>
                        <div style={{ fontWeight: '600' }}>{item.item_name}</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Category</div>
                        <div>{item.item_category}</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Current Stock</div>
                        <div style={{ fontWeight: '700', color: 'var(--primary)' }}>{item.stock_on_hand} {item.uom}</div>
                    </div>
                </div>

                <div className="table-responsive" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Date & Time</th>
                                <th>Transaction Type</th>
                                <th>Quantity Change</th>
                                <th>Reason / Notes</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={4} className="text-center py-8">Loading history...</td>
                                </tr>
                            ) : transactions.length > 0 ? (
                                transactions.map((t, idx) => {
                                    const isPositive = Number(t.quantity_change) > 0;
                                    return (
                                        <tr key={idx}>
                                            <td>{new Date(t.created_at).toLocaleString()}</td>
                                            <td>
                                                <span className="badge badge-outline" style={{ 
                                                    textTransform: 'capitalize',
                                                    background: isPositive ? 'rgba(16, 185, 129, 0.05)' : 'rgba(239, 68, 68, 0.05)'
                                                }}>
                                                    {t.transaction_type}
                                                </span>
                                            </td>
                                            <td style={{ fontWeight: '700', color: isPositive ? 'var(--success)' : 'var(--danger)' }}>
                                                {isPositive ? '+' : ''}{t.quantity_change}
                                            </td>
                                            <td>{t.reference_note || '-'}</td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan={4} className="text-center py-8 text-secondary">
                                        No transactions recorded for this item yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="modal-footer">
                    <button type="button" className="btn-secondary" onClick={onClose}>Close Ledger</button>
                </div>
            </div>
        </div>
    );
}
