'use client';

import { useState, useEffect } from 'react';
import { formatDate, formatCurrency } from '@/app/lib/settings';

export default function AssetsPage() {
    const [assets, setAssets] = useState<any[]>([]);
    const [accounts, setAccounts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showNewModal, setShowNewModal] = useState(false);
    const [showDepreciateModal, setShowDepreciateModal] = useState(false);
    const [selectedAsset, setSelectedAsset] = useState<any>(null);

    // New Asset State
    const [newAsset, setNewAsset] = useState({
        asset_name: '',
        asset_code: `FA-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        category: 'Machinery & Equipment',
        purchase_date: new Date().toISOString().split('T')[0],
        purchase_cost: '',
        salvage_value: '0',
        useful_life_years: '5',
        depreciation_method: 'straight_line'
    });

    // Depreciation State
    const [deprState, setDeprState] = useState({
        expense_account_id: '',
        accumulated_account_id: '',
        period_date: new Date().toISOString().split('T')[0]
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const [assetRes, accRes] = await Promise.all([
                fetch('/api/finance/assets'),
                fetch('/api/finance/gl/coa')
            ]);
            if (assetRes.ok) setAssets(await assetRes.json());
            if (accRes.ok) {
                const accData = await accRes.json();
                setAccounts(accData);
                
                // Auto-detect accounts
                const expense = accData.find((a: any) => a.account_name.toLowerCase().includes('depreciation expense'));
                const accum = accData.find((a: any) => a.account_name.toLowerCase().includes('accumulated depreciation'));
                if (expense) setDeprState(prev => ({ ...prev, expense_account_id: expense.id }));
                if (accum) setDeprState(prev => ({ ...prev, accumulated_account_id: accum.id }));
            }
        } catch (error) {
            console.error('Failed to fetch asset data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/finance/assets', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newAsset),
            });
            if (res.ok) {
                setShowNewModal(false);
                fetchData();
            }
        } catch (error) {
            console.error('Asset creation error:', error);
        }
    };

    const handleRunDepreciation = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await fetch('/api/finance/assets/depreciate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    asset_id: selectedAsset.id,
                    ...deprState
                }),
            });
            if (res.ok) {
                const result = await res.json();
                alert(`Depreciation processed! Amount: ${formatCurrency(result.amount)}`);
                setShowDepreciateModal(false);
                fetchData();
            } else {
                const err = await res.json();
                alert(err.error || 'Depreciation run failed.');
            }
        } catch (error) {
            console.error('Depreciation error:', error);
        } finally {
            setLoading(false);
        }
    };

    const getStatusBadge = (status: string) => {
        const colors: any = {
            active: { bg: '#dcfce7', color: '#15803d' },
            fully_depreciated: { bg: '#fef9c3', color: '#854d0e' },
            disposed: { bg: '#fee2e2', color: '#b91c1c' },
        };
        const style = colors[status] || { bg: '#f3f4f6', color: '#374151' };
        return (
            <span style={{ 
                backgroundColor: style.bg, padding: '4px 8px', borderRadius: '4px', 
                color: style.color, fontSize: '11px', fontWeight: 700, textTransform: 'uppercase'
            }}>
                {status.replace('_', ' ')}
            </span>
        );
    };

    return (
        <div className="admin-page">
            <header className="dashboard__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1>Fixed Assets</h1>
                    <p className="text-secondary">Track company valuation through capital asset registration and depreciation cycles.</p>
                </div>
                <button 
                    onClick={() => setShowNewModal(true)}
                    className="btn btn-primary"
                    style={{ padding: '10px 20px', borderRadius: '12px', fontWeight: 600 }}
                >
                    + Register New Asset
                </button>
            </header>

            <div className="dashboard__content">
                <div className="panel">
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Asset Details</th>
                                    <th>Category</th>
                                    <th>Purchase Value</th>
                                    <th>Accum. Depr.</th>
                                    <th>Book Value</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading && assets.length === 0 ? (
                                    <tr><td colSpan={7} className="text-center py-8 text-secondary">Scanning registry...</td></tr>
                                ) : assets.length > 0 ? (
                                    assets.map((a) => {
                                        const bookValue = a.purchase_cost - a.accumulated_depreciation;
                                        return (
                                            <tr key={a.id}>
                                                <td>
                                                    <div style={{ fontWeight: 600 }}>{a.asset_name}</div>
                                                    <div style={{ fontSize: '12px', color: 'var(--primary)' }}>{a.asset_code}</div>
                                                </td>
                                                <td><span className="badge badge-outline">{a.category}</span></td>
                                                <td style={{ fontWeight: 600 }}>{formatCurrency(a.purchase_cost)}</td>
                                                <td style={{ color: '#ef4444' }}>({formatCurrency(a.accumulated_depreciation)})</td>
                                                <td style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{formatCurrency(bookValue)}</td>
                                                <td>{getStatusBadge(a.status)}</td>
                                                <td>
                                                    {a.status === 'active' && (
                                                        <button 
                                                            className="btn btn-primary"
                                                            style={{ fontSize: '11px', padding: '6px 10px' }}
                                                            onClick={() => { setSelectedAsset(a); setShowDepreciateModal(true); }}
                                                        >
                                                            Run Depr.
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr><td colSpan={7} className="text-center py-8 text-secondary">No assets registered.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* New Asset Modal */}
            {showNewModal && (
                <div className="modal-overlay" onClick={() => setShowNewModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ width: '600px' }}>
                        <div className="modal-header">
                            <h2>Register Fixed Asset</h2>
                            <button className="close-btn" onClick={() => setShowNewModal(false)}>&times;</button>
                        </div>
                        <form onSubmit={handleCreate} style={{ padding: '24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            <div className="form-group" style={{ gridColumn: 'span 2' }}>
                                <label>Asset Name *</label>
                                <input type="text" value={newAsset.asset_name} onChange={(e) => setNewAsset({ ...newAsset, asset_name: e.target.value })} required />
                            </div>
                            <div className="form-group">
                                <label>Asset Code</label>
                                <input type="text" value={newAsset.asset_code} readOnly style={{ background: 'var(--bg-element)' }} />
                            </div>
                            <div className="form-group">
                                <label>Category</label>
                                <select value={newAsset.category} onChange={(e) => setNewAsset({ ...newAsset, category: e.target.value })}>
                                    <option>Machinery & Equipment</option>
                                    <option>Vehicles</option>
                                    <option>Information Technology</option>
                                    <option>Buildings</option>
                                    <option>Furniture & Fixtures</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Purchase Cost *</label>
                                <input type="number" step="0.01" value={newAsset.purchase_cost} onChange={(e) => setNewAsset({ ...newAsset, purchase_cost: e.target.value })} required />
                            </div>
                            <div className="form-group">
                                <label>Useful Life (Years) *</label>
                                <input type="number" value={newAsset.useful_life_years} onChange={(e) => setNewAsset({ ...newAsset, useful_life_years: e.target.value })} required />
                            </div>
                            <div style={{ gridColumn: 'span 2', display: 'flex', gap: '12px', marginTop: '12px' }}>
                                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Save Asset</button>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowNewModal(false)} style={{ flex: 1 }}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Run Depreciation Modal */}
            {showDepreciateModal && selectedAsset && (
                <div className="modal-overlay" onClick={() => setShowDepreciateModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ width: '500px' }}>
                        <div className="modal-header">
                            <h2>Post Monthly Depreciation</h2>
                            <button className="close-btn" onClick={() => setShowDepreciateModal(false)}>&times;</button>
                        </div>
                        <form onSubmit={handleRunDepreciation} style={{ padding: '24px' }}>
                            <div style={{ background: 'var(--bg-element)', padding: '16px', borderRadius: '12px', marginBottom: '24px' }}>
                                <p style={{ fontSize: '12px', opacity: 0.7 }}>Asset: <strong>{selectedAsset.asset_name}</strong></p>
                                <p style={{ fontSize: '12px', opacity: 0.7 }}>Method: <strong>Straight Line</strong></p>
                                <p style={{ fontSize: '13px', marginTop: '8px' }}>Estimated Monthly Expense:</p>
                                <div style={{ fontSize: '20px', fontWeight: 800 }}>
                                    {formatCurrency((selectedAsset.purchase_cost - selectedAsset.salvage_value) / (selectedAsset.useful_life_years * 12))}
                                </div>
                            </div>
                            
                            <div className="form-group">
                                <label>Depreciation Expense Account</label>
                                <select value={deprState.expense_account_id} onChange={(e) => setDeprState({ ...deprState, expense_account_id: e.target.value })} required>
                                    <option value="">Select Account...</option>
                                    {accounts.map(a => <option key={a.id} value={a.id}>{a.account_code} - {a.account_name}</option>)}
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Accumulated Depr. Account (Asset Credit)</label>
                                <select value={deprState.accumulated_account_id} onChange={(e) => setDeprState({ ...deprState, accumulated_account_id: e.target.value })} required>
                                    <option value="">Select Account...</option>
                                    {accounts.map(a => <option key={a.id} value={a.id}>{a.account_code} - {a.account_name}</option>)}
                                </select>
                            </div>

                            <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Confirm & Post to Ledger</button>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowDepreciateModal(false)} style={{ flex: 1 }}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
