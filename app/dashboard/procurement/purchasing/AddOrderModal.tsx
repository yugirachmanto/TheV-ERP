import { useState, useMemo, useEffect, useRef } from 'react';
import AddVendorModal from './AddVendorModal';
import AddItemModal from '../inventory/AddItemModal';
import Portal from '@/components/Portal';

interface AddOrderModalProps {
    vendors: any[];
    items: any[];
    currency: { currency_symbol: string; currency_code: string };
    onRefresh?: () => void;
    initialOrder?: any; // New prop for editing
    trigger?: React.ReactNode; // Optional custom trigger
}

export default function AddOrderModal({ vendors, items, currency, onRefresh, initialOrder, trigger }: AddOrderModalProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    const [poNumber, setPoNumber] = useState(initialOrder?.po_number || `PO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
    const [vendorId, setVendorId] = useState(initialOrder?.vendor_id || '');
    const [orderLines, setOrderLines] = useState<any[]>([]);
    
    // Invoice Upload State
    const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
    const [invoiceUrl, setInvoiceUrl] = useState<string>(initialOrder?.invoice_url || '');
    const [uploadingInvoice, setUploadingInvoice] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Fetch lines if editing
    useEffect(() => {
        if (initialOrder?.id && isOpen) {
            const fetchLines = async () => {
                try {
                    const res = await fetch(`/api/procurement/orders/${initialOrder.id}/lines`);
                    if (!res.ok) throw new Error('Failed to fetch lines');
                    const data = await res.json();
                    setOrderLines(data.map((l: any) => ({
                        item_id: l.item_id,
                        quantity: l.quantity,
                        unit_price: l.unit_price
                    })));
                } catch (err) {
                    console.error(err);
                }
            };
            fetchLines();
        } else if (!initialOrder && isOpen && orderLines.length === 0) {
            setOrderLines([{ item_id: '', quantity: 1, unit_price: 0 }]);
        }
    }, [initialOrder, isOpen]);

    const totalAmount = useMemo(() => {
        return orderLines.reduce((sum, line) => sum + (Number(line.quantity) * Number(line.unit_price)), 0);
    }, [orderLines]);

    const addLine = () => {
        setOrderLines([...orderLines, { item_id: '', quantity: 1, unit_price: 0 }]);
    };

    const removeLine = (index: number) => {
        if (orderLines.length === 1) return;
        const newLines = [...orderLines];
        newLines.splice(index, 1);
        setOrderLines(newLines);
    };

    const updateLine = (index: number, field: string, value: any) => {
        const newLines = [...orderLines];
        newLines[index][field] = value;
        
        // Auto-fill price if item is selected
        if (field === 'item_id') {
            const selectedItem = items.find(i => i.id === value);
            if (selectedItem) {
                newLines[index].unit_price = selectedItem.unit_cost;
            }
        }
        
        setOrderLines(newLines);
    };

    const resetForm = () => {
        if (initialOrder) return;
        setPoNumber(`PO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
        setVendorId('');
        setOrderLines([{ item_id: '', quantity: 1, unit_price: 0 }]);
        setInvoiceFile(null);
        setInvoiceUrl('');
        setError(null);
    };

    const handleInvoiceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingInvoice(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch('/api/procurement/upload', {
                method: 'POST',
                body: formData,
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            setInvoiceUrl(data.url);
            setInvoiceFile(file);
        } catch (err: any) {
            setError(`Upload failed: ${err.message}`);
        } finally {
            setUploadingInvoice(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!vendorId) {
            setError('Please select a vendor');
            return;
        }
        if (orderLines.some(l => !l.item_id || l.quantity <= 0)) {
            setError('Please ensure all lines have an item and valid quantity');
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const url = '/api/procurement/orders';
            const method = initialOrder ? 'PATCH' : 'POST';
            
            const body: any = {
                vendor_id: vendorId,
                po_number: poNumber,
                total_amount: totalAmount,
                lines: orderLines,
                invoice_url: invoiceUrl
            };

            if (initialOrder) {
                body.id = initialOrder.id;
            }

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });

            const data = await res.json();

            if (!res.ok) throw new Error(data.error || `Failed to ${initialOrder ? 'update' : 'create'} PO`);

            setSuccess(true);
            if (onRefresh) onRefresh();
            
            setTimeout(() => {
                setIsOpen(false);
                setSuccess(false);
                resetForm();
            }, 1500);

        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            {trigger ? (
                <div onClick={() => setIsOpen(true)}>{trigger}</div>
            ) : (
                <button className="btn-primary" onClick={() => setIsOpen(true)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '8px' }}>
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="12" y1="18" x2="12" y2="12" />
                        <line x1="9" y1="15" x2="15" y2="15" />
                    </svg>
                    Create Purchase Order
                </button>
            )}

            {isOpen && (
                <Portal>
                    <div className="modal-overlay">
                        <div className="modal-content" style={{ maxWidth: '850px', width: '90%' }}>
                            <div className="modal-header">
                                <div>
                                    <h2 style={{ margin: 0 }}>{initialOrder ? 'Edit' : 'Create'} Purchase Order</h2>
                                    <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: 'var(--text-secondary)' }}>{initialOrder ? 'Updating' : 'System generated'} {poNumber}</p>
                                </div>
                                <button className="modal-close" onClick={() => { setIsOpen(false); resetForm(); }}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                                </button>
                            </div>

                            <form onSubmit={handleSubmit}>
                                {error && <div className="alert alert-danger">{error}</div>}
                                {success && <div className="alert alert-success">Purchase Order created successfully!</div>}

                                {/* Header Section */}
                                <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '24px', marginBottom: '32px', background: 'var(--bg-card)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border-light)' }}>
                                    <div className="form-group">
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                            <label style={{ fontWeight: 600, fontSize: '12px', textTransform: 'uppercase', color: 'var(--primary)', margin: 0 }}>Select Vendor</label>
                                            <AddVendorModal 
                                                onRefresh={onRefresh}
                                                onSuccess={(v) => setVendorId(v.id)}
                                                trigger={<span style={{ fontSize: '11px', color: 'var(--primary)', fontWeight: 700, cursor: 'pointer' }}>+ New Vendor</span>}
                                            />
                                        </div>
                                        <select 
                                            required 
                                            value={vendorId} 
                                            onChange={(e) => setVendorId(e.target.value)}
                                            style={{ height: '44px', fontSize: '15px' }}
                                        >
                                            <option value="">-- Choose a Supplier --</option>
                                            {vendors.map(v => (
                                                <option key={v.id} value={v.id}>{v.vendor_name} ({v.vendor_code})</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label style={{ fontWeight: 600, fontSize: '12px', textTransform: 'uppercase', color: 'var(--primary)' }}>PO Reference</label>
                                        <input 
                                            type="text" 
                                            value={poNumber} 
                                            readOnly 
                                            style={{ background: 'var(--bg-element)', cursor: 'not-allowed', height: '44px' }}
                                        />
                                    </div>
                                </div>

                                {/* Line Items Section */}
                                <div className="line-items">
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                        <h3 style={{ margin: 0, fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Order Lines</h3>
                                        <button type="button" className="btn-add-line" onClick={addLine}>+ Add Line Item</button>
                                    </div>

                                    <div className="line-items-header" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 40px', gap: '12px', padding: '8px 12px', background: 'var(--bg-element)', borderRadius: '6px', marginBottom: '8px' }}>
                                        <span style={{ fontSize: '11px', fontWeight: 700 }}>ITEM / SKU</span>
                                        <span style={{ fontSize: '11px', fontWeight: 700 }}>QTY</span>
                                        <span style={{ fontSize: '11px', fontWeight: 700 }}>UNIT PRICE</span>
                                        <span style={{ fontSize: '11px', fontWeight: 700 }}>SUBTOTAL</span>
                                        <span></span>
                                    </div>

                                    <div className="line-items-body" style={{ maxHeight: '250px', overflowY: 'auto' }}>
                                        {orderLines.map((line, idx) => (
                                            <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 40px', gap: '12px', marginBottom: '8px', alignItems: 'center' }}>
                                                <div style={{ position: 'relative' }}>
                                                    <select 
                                                        required 
                                                        value={line.item_id} 
                                                        onChange={(e) => updateLine(idx, 'item_id', e.target.value)}
                                                        style={{ paddingRight: '40px' }}
                                                    >
                                                        <option value="">Select Item...</option>
                                                        {items.map(item => (
                                                            <option key={item.id} value={item.id}>{item.sku_code} - {item.item_name}</option>
                                                        ))}
                                                    </select>
                                                    <div style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)' }}>
                                                        <AddItemModal 
                                                            onRefresh={onRefresh}
                                                            onSuccess={(item) => updateLine(idx, 'item_id', item.id)}
                                                            trigger={
                                                                <div title="Add New Item" style={{ background: 'var(--primary-light)', color: 'var(--primary)', width: '24px', height: '24px', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.2s' }}>
                                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                                                                </div>
                                                            }
                                                        />
                                                    </div>
                                                </div>
                                                <input 
                                                    type="number" 
                                                    min="1" 
                                                    required 
                                                    value={line.quantity} 
                                                    onChange={(e) => updateLine(idx, 'quantity', e.target.value)}
                                                />
                                                <input 
                                                    type="number" 
                                                    step="0.01" 
                                                    required 
                                                    value={line.unit_price} 
                                                    onChange={(e) => updateLine(idx, 'unit_price', e.target.value)}
                                                />
                                                <div style={{ padding: '8px 12px', background: 'var(--bg-element)', borderRadius: '8px', fontSize: '14px', fontWeight: 600 }}>
                                                    {currency.currency_symbol}{(Number(line.quantity) * Number(line.unit_price)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                </div>
                                                <button type="button" className="btn-remove" onClick={() => removeLine(idx)} disabled={orderLines.length === 1}>×</button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                {/* Invoice Attachment */}
                                <div style={{ marginTop: '24px', padding: '16px', background: 'var(--bg-element)', borderRadius: '12px', border: '1px dashed var(--border-light)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>
                                            <h4 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>Invoice Attachment</h4>
                                            <p style={{ margin: '4px 0 0 0', fontSize: '11px', color: 'var(--text-secondary)' }}>Optional: Upload digital copy of the quotation or invoice (PDF/Image)</p>
                                        </div>
                                        <div>
                                            <input 
                                                type="file" 
                                                ref={fileInputRef} 
                                                onChange={handleInvoiceUpload} 
                                                style={{ display: 'none' }} 
                                                accept="application/pdf,image/*" 
                                            />
                                            <button 
                                                type="button" 
                                                className="btn-secondary" 
                                                onClick={() => fileInputRef.current?.click()}
                                                disabled={uploadingInvoice}
                                                style={{ padding: '8px 16px', fontSize: '12px' }}
                                            >
                                                {uploadingInvoice ? 'Uploading...' : invoiceUrl ? 'Change File' : 'Upload Invoice'}
                                            </button>
                                        </div>
                                    </div>
                                    {invoiceUrl && (
                                        <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px', background: 'var(--bg-card)', borderRadius: '6px', border: '1px solid var(--success-light)' }}>
                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                                            <span style={{ fontSize: '12px', color: 'var(--text-primary)', fontWeight: 600 }}>{invoiceFile?.name || 'Invoice attached'}</span>
                                            <button type="button" onClick={() => {setInvoiceUrl(''); setInvoiceFile(null);}} style={{ background: 'none', border: 'none', color: 'var(--danger)', fontSize: '11px', cursor: 'pointer', marginLeft: 'auto' }}>Remove</button>
                                        </div>
                                    )}
                                </div>

                                {/* Summary Footer */}
                                <div className="modal-footer-custom" style={{ marginTop: '32px', paddingTop: '24px', borderTop: '2px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div className="total-box">
                                        <span style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'block' }}>Grand Total</span>
                                        <span style={{ fontSize: '28px', fontWeight: 800, color: 'var(--primary)' }}>
                                            {currency.currency_symbol}{totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', gap: '12px' }}>
                                        <button type="button" className="btn-secondary" onClick={() => setIsOpen(false)}>Discard</button>
                                        <button type="submit" className="btn-primary" style={{ padding: '12px 32px' }} disabled={loading}>
                                            {loading ? 'Processing...' : 'Confirm & Generate PO'}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                </Portal>
            )}

            <style jsx>{`
                .btn-add-line {
                    background: var(--primary-light);
                    color: var(--primary);
                    border: none;
                    padding: 6px 12px;
                    border-radius: 6px;
                    font-size: 12px;
                    font-weight: 700;
                    cursor: pointer;
                    transition: all 0.2s;
                }
                .btn-add-line:hover {
                    background: var(--primary);
                    color: white;
                }
                .btn-remove {
                    background: rgba(239, 68, 68, 0.1);
                    color: var(--danger);
                    border: none;
                    width: 32px;
                    height: 32px;
                    border-radius: 6px;
                    font-size: 20px;
                    cursor: pointer;
                }
                .btn-remove:hover:not(:disabled) {
                    background: var(--danger);
                    color: white;
                }
                .btn-remove:disabled {
                    opacity: 0.3;
                    cursor: not-allowed;
                }
                select, input {
                    width: 100%;
                    padding: 10px 12px;
                    border-radius: 8px;
                    border: 1px solid var(--border-light);
                    background: var(--bg-surface);
                    color: var(--text-primary);
                    outline: none;
                }
            `}</style>
        </>
    );
}
