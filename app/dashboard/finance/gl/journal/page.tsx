'use client';

import { useState, useEffect } from 'react';
import { getSystemSettings, formatCurrency, formatDate } from '@/app/lib/settings';

export default function JournalPage() {
    const [entries, setEntries] = useState<any[]>([]);
    const [accounts, setAccounts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [systemSettings, setSystemSettings] = useState<any>({ currency_symbol: 'Rp', currency_code: 'IDR' });
    const [showModal, setShowModal] = useState(false);

    // New Journal form state
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [description, setDescription] = useState('');
    const [lines, setLines] = useState<any[]>([
        { account_id: '', description: '', debit: 0, credit: 0 },
        { account_id: '', description: '', debit: 0, credit: 0 }
    ]);
    const [errorMsg, setErrorMsg] = useState('');

    const fetchData = async () => {
        setLoading(true);
        try {
            const [jRes, cRes, sData] = await Promise.all([
                fetch('/api/finance/gl/journal'),
                fetch('/api/finance/gl/coa'),
                getSystemSettings()
            ]);
            
            if (jRes.ok) {
                setEntries(await jRes.json());
            }
            if (cRes.ok) {
                setAccounts(await cRes.json());
            }
            setSystemSettings(sData);
        } catch (error) {
            console.error('Failed to fetch Journal data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAddLine = () => {
        setLines([...lines, { account_id: '', description: '', debit: 0, credit: 0 }]);
    };

    const handleRemoveLine = (index: number) => {
        if (lines.length <= 2) return;
        const newLines = [...lines];
        newLines.splice(index, 1);
        setLines(newLines);
    };

    const handleLineChange = (index: number, field: string, value: any) => {
        const newLines = [...lines];
        newLines[index][field] = value;
        // Mutual exclusivity: if debit is set, credit should be 0 and vice versa
        if (field === 'debit' && Number(value) > 0) newLines[index]['credit'] = 0;
        if (field === 'credit' && Number(value) > 0) newLines[index]['debit'] = 0;
        setLines(newLines);
    };

    const totalDebit = lines.reduce((sum, line) => sum + Number(line.debit || 0), 0);
    const totalCredit = lines.reduce((sum, line) => sum + Number(line.credit || 0), 0);
    const isBalanced = totalDebit > 0 && Math.abs(totalDebit - totalCredit) < 0.01;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg('');

        if (lines.some(l => !l.account_id)) {
            setErrorMsg('All lines must have an account selected.');
            return;
        }

        if (!isBalanced) {
            setErrorMsg('Journal entry is unbalanced. Debits must equal Credits.');
            return;
        }

        setLoading(true);
        try {
            const res = await fetch('/api/finance/gl/journal', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    date,
                    description,
                    lines: lines.map(l => ({ ...l, debit: Number(l.debit), credit: Number(l.credit) }))
                }),
            });

            if (res.ok) {
                setShowModal(false);
                setLines([
                    { account_id: '', description: '', debit: 0, credit: 0 },
                    { account_id: '', description: '', debit: 0, credit: 0 }
                ]);
                setDescription('');
                fetchData();
            } else {
                const err = await res.json();
                setErrorMsg(err.error || 'Failed to post journal entry.');
            }
        } catch (error) {
            setErrorMsg('Submission error.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="admin-page">
            <header className="dashboard__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1>General Journal</h1>
                    <p className="text-secondary">Track all double-entry accounting transactions across the ledger.</p>
                </div>
                <button 
                    onClick={() => setShowModal(true)}
                    className="btn btn-primary"
                    style={{ padding: '10px 20px', borderRadius: '12px', fontWeight: 600 }}
                >
                    + New Journal Entry
                </button>
            </header>

            <div className="dashboard__content">
                <div className="panel">
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Reference #</th>
                                    <th>Description</th>
                                    <th className="text-right">Total Debit</th>
                                    <th className="text-right">Total Credit</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading && entries.length === 0 ? (
                                    <tr><td colSpan={6} className="text-center py-8">Loading general ledger...</td></tr>
                                ) : entries.length > 0 ? (
                                    entries.map((entry) => {
                                        const entryTotalDebit = entry.journal_lines?.reduce((sum: number, l: any) => sum + Number(l.debit), 0) || 0;
                                        const entryTotalCredit = entry.journal_lines?.reduce((sum: number, l: any) => sum + Number(l.credit), 0) || 0;
                                        return (
                                            <tr key={entry.id}>
                                                <td>{formatDate(entry.date)}</td>
                                                <td><span className="badge badge-outline">{entry.reference_number}</span></td>
                                                <td style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                    {entry.description}
                                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                                                        {entry.journal_lines?.length || 0} lines
                                                    </div>
                                                </td>
                                                <td className="text-right" style={{ fontWeight: 600, color: '#3b82f6' }}>
                                                    {formatCurrency(entryTotalDebit, systemSettings.currency_symbol, systemSettings.currency_code)}
                                                </td>
                                                <td className="text-right" style={{ fontWeight: 600, color: '#ec4899' }}>
                                                    {formatCurrency(entryTotalCredit, systemSettings.currency_symbol, systemSettings.currency_code)}
                                                </td>
                                                <td>
                                                    <span className="status-pill status-active">
                                                        <span className="status-dot"></span>
                                                        {entry.status.toUpperCase()}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr><td colSpan={6} className="text-center py-8 text-secondary">No journal entries found. Begin posting manual or automated entries.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)} style={{ alignItems: 'flex-start', paddingTop: '5vh' }}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ width: '850px', maxWidth: '95vw', maxHeight: '90vh', overflowY: 'auto' }}>
                        <div className="modal-header" style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-light)' }}>
                            <h2 style={{ fontSize: '18px', margin: 0 }}>Post Manual Journal Entry</h2>
                            <button className="close-btn" onClick={() => setShowModal(false)}>&times;</button>
                        </div>
                        <form onSubmit={handleSubmit} style={{ padding: '20px 24px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '16px', marginBottom: '20px' }}>
                                <div className="form-group">
                                    <label style={{ fontSize: '13px', marginBottom: '6px', display: 'block', color: 'var(--text-secondary)' }}>Posting Date *</label>
                                    <input 
                                        type="date" 
                                        value={date} 
                                        onChange={(e) => setDate(e.target.value)} 
                                        required 
                                        style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px' }}
                                    />
                                </div>
                                <div className="form-group">
                                    <label style={{ fontSize: '13px', marginBottom: '6px', display: 'block', color: 'var(--text-secondary)' }}>General Description</label>
                                    <input 
                                        type="text" 
                                        value={description} 
                                        onChange={(e) => setDescription(e.target.value)} 
                                        placeholder="e.g. Monthly rent accrual"
                                        style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px' }}
                                    />
                                </div>
                            </div>

                            <div style={{ background: 'var(--bg-sidebar-hover)', padding: '16px', borderRadius: '8px', marginBottom: '20px' }}>
                                <h3 style={{ fontSize: '13px', marginBottom: '12px', color: 'var(--text-secondary)', fontWeight: 600 }}>Ledger Lines</h3>
                                
                                {lines.map((line, index) => (
                                    <div key={index} style={{ display: 'grid', gridTemplateColumns: '2.5fr 2fr 1fr 1fr 30px', gap: '10px', marginBottom: '10px', alignItems: 'center' }}>
                                        <select 
                                            value={line.account_id}
                                            onChange={(e) => handleLineChange(index, 'account_id', e.target.value)}
                                            required
                                            style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px' }}
                                        >
                                            <option value="">Select Account...</option>
                                            {accounts.map(acc => (
                                                <option key={acc.id} value={acc.id}>
                                                    {acc.account_code} - {acc.account_name} ({acc.account_type})
                                                </option>
                                            ))}
                                        </select>
                                        <input 
                                            type="text" 
                                            placeholder="Line Description (Optional)" 
                                            value={line.description}
                                            onChange={(e) => handleLineChange(index, 'description', e.target.value)}
                                            style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px' }}
                                        />
                                        <input 
                                            type="number" 
                                            placeholder="Debit" 
                                            min="0"
                                            step="0.01"
                                            value={line.debit || ''}
                                            onChange={(e) => handleLineChange(index, 'debit', e.target.value)}
                                            style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px' }}
                                        />
                                        <input 
                                            type="number" 
                                            placeholder="Credit" 
                                            min="0"
                                            step="0.01"
                                            value={line.credit || ''}
                                            onChange={(e) => handleLineChange(index, 'credit', e.target.value)}
                                            style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px' }}
                                        />
                                        <button 
                                            type="button" 
                                            onClick={() => handleRemoveLine(index)}
                                            disabled={lines.length <= 2}
                                            style={{ color: 'var(--danger)', background: 'transparent', border: 'none', cursor: lines.length > 2 ? 'pointer' : 'not-allowed', opacity: lines.length > 2 ? 1 : 0.5, fontSize: '18px' }}
                                        >
                                            &times;
                                        </button>
                                    </div>
                                ))}

                                <button 
                                    type="button" 
                                    onClick={handleAddLine}
                                    style={{ color: 'var(--primary)', background: 'transparent', border: 'none', fontWeight: 600, cursor: 'pointer', marginTop: '4px', fontSize: '13px' }}
                                >
                                    + Add Another Line
                                </button>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
                                <div style={{ background: 'var(--bg-surface)', padding: '12px 16px', borderRadius: '8px', border: `1px solid ${isBalanced ? 'var(--border-light)' : '#ef4444'}`, minWidth: '280px', fontSize: '13px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                                        <span className="text-secondary">Sum of Debits:</span>
                                        <span style={{ fontWeight: 600 }}>{formatCurrency(totalDebit, systemSettings.currency_symbol, systemSettings.currency_code)}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                                        <span className="text-secondary">Sum of Credits:</span>
                                        <span style={{ fontWeight: 600 }}>{formatCurrency(totalCredit, systemSettings.currency_symbol, systemSettings.currency_code)}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-light)', paddingTop: '6px', marginTop: '6px' }}>
                                        <span className="text-secondary" style={{ fontWeight: 600 }}>Difference:</span>
                                        <span style={{ fontWeight: 700, color: isBalanced ? '#10b981' : '#ef4444' }}>
                                            {formatCurrency(Math.abs(totalDebit - totalCredit), systemSettings.currency_symbol, systemSettings.currency_code)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {errorMsg && (
                                <div style={{ background: '#ef444415', color: '#ef4444', padding: '12px', borderRadius: '6px', marginBottom: '20px', fontWeight: 500, fontSize: '13px' }}>
                                    {errorMsg}
                                </div>
                            )}

                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)} style={{ flex: 1, padding: '10px', borderRadius: '6px', fontSize: '13px' }}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary" style={{ flex: 2, padding: '10px', borderRadius: '6px', fontSize: '13px' }} disabled={loading || !isBalanced}>
                                    {loading ? 'Posting...' : 'Post General Journal'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
