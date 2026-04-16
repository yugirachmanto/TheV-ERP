'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Portal from '@/components/Portal';

interface AddItemModalProps {
    onRefresh?: () => void;
    onSuccess?: (item: any) => void;
    trigger?: React.ReactNode;
}

export default function AddItemModal({ onRefresh, onSuccess, trigger }: AddItemModalProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const router = useRouter();

    const [formData, setFormData] = useState({
        sku_code: '',
        item_name: '',
        item_category: 'Raw Material',
        uom: 'ea',
        unit_cost: '0.00',
        reorder_point: '10'
    });

    const resetForm = () => {
        setFormData({
            sku_code: '',
            item_name: '',
            item_category: 'Raw Material',
            uom: 'ea',
            unit_cost: '0.00',
            reorder_point: '10'
        });
        setError(null);
    };

    const handleOnSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const res = await fetch('/api/procurement/inventory', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to register item');
            }

            setSuccess(true);
            if (onSuccess) onSuccess(data.item);
            if (onRefresh) onRefresh();
            
            setTimeout(() => {
                setIsOpen(false);
                setSuccess(false);
                resetForm();
            }, 1000);

        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            {trigger ? (
                <div onClick={() => setIsOpen(true)} style={{ cursor: 'pointer' }}>{trigger}</div>
            ) : (
                <button className="btn-primary" onClick={() => setIsOpen(true)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '8px' }}>
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    Register New SKU
                </button>
            )}

            {isOpen && (
                <Portal>
                    <div className="modal-overlay">
                        <div className="modal-content" style={{ maxWidth: '600px' }}>
                            <div className="modal-header">
                                <h2>Register New SKU</h2>
                                <button className="modal-close" onClick={() => { setIsOpen(false); resetForm(); }}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                                </button>
                            </div>

                            <form onSubmit={handleOnSubmit}>
                                {error && <div className="alert alert-danger">{error}</div>}
                                {success && <div className="alert alert-success">Item registered correctly!</div>}

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                                    <div className="form-group">
                                        <label>SKU Code</label>
                                        <input
                                            type="text"
                                            placeholder="RM-IRON-001"
                                            required
                                            value={formData.sku_code}
                                            onChange={(e) => setFormData({ ...formData, sku_code: e.target.value })}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Item Name</label>
                                        <input
                                            type="text"
                                            placeholder="Iron Bar 12mm"
                                            required
                                            value={formData.item_name}
                                            onChange={(e) => setFormData({ ...formData, item_name: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                                    <div className="form-group">
                                        <label>Category</label>
                                        <select
                                            value={formData.item_category}
                                            onChange={(e) => setFormData({ ...formData, item_category: e.target.value })}
                                        >
                                            <option value="Raw Material">Raw Material</option>
                                            <option value="Finished Good">Finished Good</option>
                                            <option value="Consumable">Consumable</option>
                                            <option value="Packaging">Packaging</option>
                                            <option value="Service">Service</option>
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label>Unit of Measure (UOM)</label>
                                        <select
                                            value={formData.uom}
                                            onChange={(e) => setFormData({ ...formData, uom: e.target.value })}
                                        >
                                            <option value="ea">Each (ea)</option>
                                            <option value="kg">Kilogram (kg)</option>
                                            <option value="m">Meter (m)</option>
                                            <option value="box">Box (box)</option>
                                            <option value="set">Set (set)</option>
                                            <option value="hr">Hour (hr)</option>
                                        </select>
                                    </div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
                                    <div className="form-group">
                                        <label>Unit Cost ($)</label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            placeholder="0.00"
                                            min="0"
                                            value={formData.unit_cost}
                                            onChange={(e) => setFormData({ ...formData, unit_cost: e.target.value })}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Reorder Point (Qty)</label>
                                        <input
                                            type="number"
                                            placeholder="10"
                                            min="0"
                                            value={formData.reorder_point}
                                            onChange={(e) => setFormData({ ...formData, reorder_point: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="modal-footer">
                                    <button type="button" className="btn-secondary" onClick={() => setIsOpen(false)}>Cancel</button>
                                    <button type="submit" className="btn-primary" disabled={loading}>
                                        {loading ? 'Registering...' : 'Register SKU'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </Portal>
            )}
        </>
    );
}
