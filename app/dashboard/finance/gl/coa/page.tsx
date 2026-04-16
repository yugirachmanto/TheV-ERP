'use client';

import { useState, useEffect } from 'react';
import { formatDate } from '@/app/lib/settings';

export default function COAPage() {
    const [accounts, setAccounts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showNewModal, setShowNewModal] = useState(false);
    const [showImportModal, setShowImportModal] = useState(false);
    const [importFile, setImportFile] = useState<File | null>(null);
    const [importLoading, setImportLoading] = useState(false);
    
    const [newAccount, setNewAccount] = useState({ 
        account_code: '', 
        account_name: '', 
        account_type: 'Asset',
        normal_balance: 'Debit',
        description: ''
    });

    const fetchAccounts = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/finance/gl/coa');
            if (res.ok) {
                const data = await res.json();
                setAccounts(data);
            }
        } catch (error) {
            console.error('Failed to fetch COA:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAccounts();
    }, []);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/finance/gl/coa', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newAccount),
            });
            if (res.ok) {
                setShowNewModal(false);
                setNewAccount({ 
                    account_code: '', 
                    account_name: '', 
                    account_type: 'Asset',
                    normal_balance: 'Debit',
                    description: ''
                });
                fetchAccounts();
            }
        } catch (error) {
            console.error('Failed to create account:', error);
        }
    };

    const handleImport = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!importFile) return;

        setImportLoading(true);
        try {
            const formData = new FormData();
            formData.append('file', importFile);

            const res = await fetch('/api/finance/gl/coa/import', {
                method: 'POST',
                body: formData,
            });

            if (res.ok) {
                const result = await res.json();
                alert(`Successfully imported ${result.count} accounts.`);
                setShowImportModal(false);
                setImportFile(null);
                fetchAccounts();
            } else {
                const error = await res.json();
                alert(`Import failed: ${error.error}`);
            }
        } catch (error) {
            console.error('Import Error:', error);
            alert('An unexpected error occurred during import.');
        } finally {
            setImportLoading(false);
        }
    };

    const downloadTemplate = () => {
        const headers = 'Account Code,Account Name,Account Type,Normal Balance,Description\n';
        const sampleRows = [
            '1101,Cash at Hand,Asset,Debit,Main operational cash',
            '1201,Accounts Receivable,Asset,Debit,Client owes',
            '2101,Accounts Payable,Liability,Credit,Owed to vendors',
            '4101,Sales Revenue,Revenue,Credit,Standard product sales',
            '5101,Salary Expense,Expense,Debit,Monthly payroll'
        ].join('\n');
        
        const blob = new Blob([headers + sampleRows], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.setAttribute('hidden', '');
        a.setAttribute('href', url);
        a.setAttribute('download', 'coa_template.csv');
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    return (
        <div className="admin-page">
            <header className="dashboard__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1>Chart of Accounts (COA)</h1>
                    <p className="text-secondary">Define the financial structure and ledger accounts for your organization.</p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button 
                        onClick={downloadTemplate}
                        className="btn btn-secondary"
                        style={{ padding: '10px 16px', borderRadius: '12px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                        <span>⬇</span> Template
                    </button>
                    <button 
                        onClick={() => setShowImportModal(true)}
                        className="btn btn-secondary"
                        style={{ padding: '10px 16px', borderRadius: '12px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                        <span>📤</span> Import CSV
                    </button>
                    <button 
                        onClick={() => setShowNewModal(true)}
                        className="btn btn-primary"
                        style={{ padding: '10px 20px', borderRadius: '12px', fontWeight: 600 }}
                    >
                        + New Account
                    </button>
                </div>
            </header>

            <div className="dashboard__content">
                <div className="panel">
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Acc. Code</th>
                                    <th>Account Name</th>
                                    <th>Type</th>
                                    <th>Normal Balance</th>
                                    <th>Status</th>
                                    <th>Description</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading && accounts.length === 0 ? (
                                    <tr><td colSpan={6} className="text-center py-12 text-secondary">Loading financial structure...</td></tr>
                                ) : accounts.length > 0 ? (
                                    accounts.map((acc) => (
                                        <tr key={acc.id}>
                                            <td><span className="badge badge-outline" style={{ fontWeight: 700, letterSpacing: '0.5px' }}>{acc.account_code}</span></td>
                                            <td style={{ fontWeight: 600 }}>{acc.account_name}</td>
                                            <td>
                                                <span style={{ 
                                                    fontSize: '11px', 
                                                    fontWeight: 600,
                                                    background: 'var(--bg-element)', 
                                                    color: 'var(--primary)',
                                                    padding: '4px 10px', 
                                                    borderRadius: '20px',
                                                    textTransform: 'uppercase'
                                                }}>
                                                    {acc.account_type}
                                                </span>
                                            </td>
                                            <td>
                                                <span style={{ 
                                                    color: acc.normal_balance === 'Debit' ? '#3b82f6' : '#ec4899',
                                                    fontWeight: 600
                                                }}>
                                                    {acc.normal_balance}
                                                </span>
                                            </td>
                                            <td>
                                                <span className={`status-pill ${acc.is_active ? 'status-active' : 'status-inactive'}`}>
                                                    <span className="status-dot"></span>
                                                    {acc.is_active ? 'ACTIVE' : 'INACTIVE'}
                                                </span>
                                            </td>
                                            <td style={{ fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {acc.description || '—'}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan={6} className="text-center py-12 text-secondary">No ledger accounts defined. Set up your COA to enable financial reporting.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Modal: New Account */}
            {showNewModal && (
                <div className="modal-overlay" onClick={() => setShowNewModal(false)}>
                    <div className="modal-content glass" onClick={(e) => e.stopPropagation()} style={{ width: '580px', borderRadius: '24px', padding: '0' }}>
                        <div className="modal-header" style={{ padding: '24px', borderBottom: '1px solid var(--border-light)' }}>
                            <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Add General Ledger Account</h2>
                            <button className="close-btn" onClick={() => setShowNewModal(false)}>&times;</button>
                        </div>
                        <form onSubmit={handleCreate} style={{ padding: '32px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                            <div className="form-group">
                                <label style={{ marginBottom: '8px', display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>Account Code *</label>
                                <input 
                                    type="text" 
                                    value={newAccount.account_code} 
                                    onChange={(e) => setNewAccount({ ...newAccount, account_code: e.target.value })} 
                                    required 
                                    placeholder="e.g. 1101"
                                    className="chat-input"
                                    style={{ height: '52px', background: 'var(--bg-root)' }}
                                />
                            </div>
                            <div className="form-group">
                                <label style={{ marginBottom: '8px', display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>Account Name *</label>
                                <input 
                                    type="text" 
                                    value={newAccount.account_name} 
                                    onChange={(e) => setNewAccount({ ...newAccount, account_name: e.target.value })} 
                                    required 
                                    placeholder="Cash at Bank"
                                    className="chat-input"
                                    style={{ height: '52px', background: 'var(--bg-root)' }}
                                />
                            </div>
                            <div className="form-group">
                                <label style={{ marginBottom: '8px', display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>Account Type *</label>
                                <select 
                                    value={newAccount.account_type}
                                    onChange={(e) => setNewAccount({ ...newAccount, account_type: e.target.value })}
                                    className="chat-input"
                                    style={{ height: '52px', background: 'var(--bg-root)' }}
                                >
                                    <option value="Asset">Asset</option>
                                    <option value="Liability">Liability</option>
                                    <option value="Equity">Equity</option>
                                    <option value="Revenue">Revenue</option>
                                    <option value="Expense">Expense</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label style={{ marginBottom: '8px', display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>Normal Balance *</label>
                                <select 
                                    value={newAccount.normal_balance}
                                    onChange={(e) => setNewAccount({ ...newAccount, normal_balance: e.target.value })}
                                    className="chat-input"
                                    style={{ height: '52px', background: 'var(--bg-root)' }}
                                >
                                    <option value="Debit">Debit</option>
                                    <option value="Credit">Credit</option>
                                </select>
                            </div>
                            <div className="form-group" style={{ gridColumn: 'span 2' }}>
                                <label style={{ marginBottom: '8px', display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>Description</label>
                                <textarea 
                                    value={newAccount.description} 
                                    onChange={(e) => setNewAccount({ ...newAccount, description: e.target.value })} 
                                    placeholder="Describe the usage of this account for accounting purposes..."
                                    className="chat-input"
                                    style={{ minHeight: '100px', background: 'var(--bg-root)', padding: '16px' }}
                                />
                            </div>
                            <div style={{ marginTop: '12px', display: 'flex', gap: '16px', gridColumn: 'span 2' }}>
                                <button type="submit" className="btn btn-primary" style={{ flex: 1, height: '52px', fontSize: '15px', borderRadius: '14px' }}>Create Ledger Account</button>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowNewModal(false)} style={{ flex: 1, height: '52px', fontSize: '15px', borderRadius: '14px' }}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal: Import CSV */}
            {showImportModal && (
                <div className="modal-overlay" onClick={() => setShowImportModal(false)}>
                    <div className="modal-content glass" onClick={(e) => e.stopPropagation()} style={{ width: '450px', borderRadius: '24px', padding: '0' }}>
                        <div className="modal-header" style={{ padding: '24px', borderBottom: '1px solid var(--border-light)' }}>
                            <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Import Chart of Accounts</h2>
                            <button className="close-btn" onClick={() => setShowImportModal(false)}>&times;</button>
                        </div>
                        <form onSubmit={handleImport} style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                                Choose a CSV file following the template structure. Any existing account codes will be skipped or updated.
                            </p>
                            <div 
                                style={{ 
                                    border: '2px dashed var(--border-medium)', 
                                    borderRadius: '16px', 
                                    padding: '40px 20px', 
                                    textAlign: 'center',
                                    background: 'var(--bg-root)',
                                    cursor: 'pointer',
                                    transition: 'border-color 0.2s ease'
                                }}
                                onClick={() => document.getElementById('coa-file')?.click()}
                            >
                                <span style={{ fontSize: '32px', marginBottom: '8px', display: 'block' }}>📄</span>
                                <span style={{ fontSize: '14px', fontWeight: 600 }}>{importFile ? importFile.name : 'Click to select CSV file'}</span>
                                <input 
                                    id="coa-file"
                                    type="file" 
                                    accept=".csv"
                                    style={{ display: 'none' }}
                                    onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                                />
                            </div>
                            <div style={{ display: 'flex', gap: '16px' }}>
                                <button 
                                    type="submit" 
                                    className="btn btn-primary" 
                                    style={{ flex: 1, height: '52px', fontSize: '15px', borderRadius: '14px' }}
                                    disabled={!importFile || importLoading}
                                >
                                    {importLoading ? 'Processing...' : 'Start Import'}
                                </button>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowImportModal(false)} style={{ flex: 1, height: '52px', fontSize: '15px', borderRadius: '14px' }}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
