'use client';

import { useState } from 'react';

interface AdjustStockModalProps {
    item: any;
    onRefresh: () => void;
    onClose: () => void;
}

export default function AdjustStockModal({ item, onRefresh, onClose }: AdjustStockModalProps) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    const [adjustmentType, setAdjustmentType] = useState('add');
    const [quantity, setQuantity] = useState('0');
    const [reason, setReason] = useState('');

    const handleOnSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const qtyDiff = adjustmentType === 'add' ? Number(quantity) : -Number(quantity);

        if (Number(quantity) <= 0) {
            setError('Quantity must be greater than 0.');
            setLoading(false);
            return;
        }

        try {
            const res = await fetch('/api/procurement/inventory/adjust', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    item_id: item.id,
                    qty_diff: qtyDiff,
                    reason: reason || 'Manual Adjustment'
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to adjust stock');
            }

            setSuccess(true);
            onRefresh();
            
            setTimeout(() => {
                onClose();
            }, 1000);

        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    if (!item) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Adjust Stock</h2>
                    <button className="modal-close" onClick={onClose}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                    </button>
                </div>

                <div style={{ marginBottom: '24px', padding: '16px', background: 'var(--bg-root)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>{item.sku_code}</div>
                            <div style={{ fontWeight: '600' }}>{item.item_name}</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Current Stock</div>
                            <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--primary)' }}>{item.stock_on_hand} {item.uom}</div>
                        </div>
                    </div>
                </div>

                <form onSubmit={handleOnSubmit}>
                    {error && <div className="alert-error">{error}</div>}
                    {success && <div className="alert-success">Stock adjusted successfully!</div>}

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                        <div className="form-group">
                            <label>Adjustment Type</label>
                            <select 
                                value={adjustmentType} 
                                onChange={(e) => setAdjustmentType(e.target.value)}
                            >
                                <option value="add">Add Stock (+)</option>
                                <option value="subtract">Subtract Stock (-)</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Quantity</label>
                            <input
                                type="number"
                                min="1"
                                placeholder="0"
                                required
                                value={quantity}
                                onChange={(e) => setQuantity(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: '24px' }}>
                        <label>Reason / Notes</label>
                        <input
                            type="text"
                            placeholder="e.g., Inventory Shrinkage, Initial Stock count"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                        />
                    </div>

                    <div className="modal-footer">
                        <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
                        <button type="submit" className="btn-primary" disabled={loading}>
                            {loading ? 'Adjusting...' : 'Confirm Adjustment'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
