'use client';

import { useState, useEffect, useRef } from 'react';
import { formatCurrency } from '@/app/lib/settings';

interface HRDocument {
    id: string;
    category: string;
    file_name: string;
    url: string;
    file_type: string;
    uploaded_by: string;
    created_at: string;
}

interface Paycheck {
    id: string;
    period: string;
    gross_pay: number;
    net_pay: number;
    status: string;
    created_at: string;
}

interface Employee {
    id: string;
    employee_number: string;
    first_name: string;
    last_name: string;
    email: string;
    department: string;
    job_title: string;
    employment_type: string;
    hire_date: string;
    base_salary: number;
    status: string;
}

interface EmployeeProfileModalProps {
    employee: Employee;
    systemSettings: any;
    onClose: () => void;
}

export default function EmployeeProfileModal({ employee, systemSettings, onClose }: EmployeeProfileModalProps) {
    const [documents, setDocuments] = useState<HRDocument[]>([]);
    const [paychecks, setPaychecks] = useState<Paycheck[]>([]);
    const [loadingDocs, setLoadingDocs] = useState(true);
    const [loadingPaychecks, setLoadingPaychecks] = useState(true);

    const [uploading, setUploading] = useState(false);
    const [uploadCategory, setUploadCategory] = useState('Resume');

    const fileInputRef = useRef<HTMLInputElement>(null);

    const fetchDocuments = async () => {
        try {
            const res = await fetch(`/api/hr/documents?employee_id=${employee.id}`);
            const data = await res.json();
            if (res.ok) setDocuments(data);
        } catch (error) {
            console.error('Failed to fetch documents:', error);
        } finally {
            setLoadingDocs(false);
        }
    };

    const fetchPaychecks = async () => {
        try {
            const res = await fetch(`/api/hr/paychecks?employee_id=${employee.id}`);
            const data = await res.json();
            if (res.ok) setPaychecks(data);
        } catch (error) {
            console.error('Failed to fetch paychecks:', error);
        } finally {
            setLoadingPaychecks(false);
        }
    };

    useEffect(() => {
        fetchDocuments();
        fetchPaychecks();
    }, [employee.id]);

    const getAcceptedFileTypes = (category: string) => {
        switch (category) {
            case 'Resume':
            case 'Offer Letter':
                return 'application/pdf';
            case 'National ID':
            case 'Tax Card':
                return 'image/*';
            default:
                return '*/*';
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Basic client-side validation
        const acceptedTypes = getAcceptedFileTypes(uploadCategory);
        if (acceptedTypes === 'application/pdf' && file.type !== 'application/pdf') {
            alert('This category requires a PDF document.');
            if (fileInputRef.current) fileInputRef.current.value = '';
            return;
        }
        if (acceptedTypes === 'image/*' && !file.type.startsWith('image/')) {
            alert('This category requires an Image file.');
            if (fileInputRef.current) fileInputRef.current.value = '';
            return;
        }

        setUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            // First, upload the actual file bytes to the local file system
            const uploadRes = await fetch('/api/hr/upload', {
                method: 'POST',
                body: formData,
            });
            const uploadData = await uploadRes.json();

            if (!uploadRes.ok) throw new Error(uploadData.error);

            // Second, register the document reference in the Employee's DB profile
            const docRes = await fetch('/api/hr/documents', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    employee_id: employee.id,
                    category: uploadCategory,
                    file_name: uploadData.file_name,
                    url: uploadData.url,
                    file_type: uploadData.type,
                    uploaded_by: 'Admin'
                })
            });

            if (docRes.ok) {
                fetchDocuments();
            } else {
                const docError = await docRes.json();
                throw new Error(docError.error);
            }
        } catch (error: any) {
            console.error('Upload error:', error);
            alert(`Failed to upload: ${error.message}`);
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose} style={{ zIndex: 10000 }}>
            <div 
                className="modal-content" 
                style={{ 
                    width: '900px', 
                    height: '85vh', 
                    display: 'flex', 
                    flexDirection: 'column', 
                    padding: 0,
                    maxWidth: '95vw'
                }} 
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header Profile Section */}
                <div style={{ padding: '24px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', background: 'var(--bg-surface)', borderRadius: '20px 20px 0 0' }}>
                    <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                        <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), #a78bfa)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', fontWeight: 700, color: '#fff' }}>
                            {employee.first_name[0]}{employee.last_name[0]}
                        </div>
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
                                <h2 style={{ fontSize: '22px', fontWeight: 700, margin: 0 }}>{employee.first_name} {employee.last_name}</h2>
                                <span className="status-badge active" style={{ fontSize: '11px' }}>{employee.status}</span>
                            </div>
                            <div style={{ fontSize: '14px', color: 'var(--text-secondary)', display: 'flex', gap: '16px', alignItems: 'center' }}>
                                <span>{employee.employee_number}</span>
                                <span>•</span>
                                <span>{employee.job_title} ({employee.department})</span>
                                <span>•</span>
                                <span>{employee.email}</span>
                            </div>
                        </div>
                    </div>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                </div>

                {/* Main Content Body */}
                <div style={{ display: 'grid', gridTemplateColumns: '60% 40%', flex: 1, overflow: 'hidden' }}>
                    
                    {/* LEFT COLUMN: Payroll & Details */}
                    <div style={{ padding: '24px', overflowY: 'auto', borderRight: '1px solid var(--border-light)' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)' }}>Employment Overview</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '32px' }}>
                            <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-light)' }}>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Base Salary</div>
                                <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)' }}>
                                    {formatCurrency(employee.base_salary, systemSettings.currency_symbol, systemSettings.currency_code)}
                                </div>
                            </div>
                            <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-light)' }}>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Hire Date</div>
                                <div style={{ fontSize: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>
                                    {employee.hire_date}
                                </div>
                            </div>
                        </div>

                        <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)', display: 'flex', justifyContent: 'space-between' }}>
                            Payroll History
                            <span style={{ fontSize: '12px', fontWeight: 400, color: 'var(--text-muted)', background: 'var(--bg-root)', padding: '4px 8px', borderRadius: '4px' }}>Awaiting Processor</span>
                        </h3>
                        
                        <div style={{ border: '1px solid var(--border-light)', borderRadius: '12px', overflow: 'hidden' }}>
                            <table className="data-table" style={{ width: '100%', fontSize: '13px' }}>
                                <thead style={{ background: 'var(--bg-surface)' }}>
                                    <tr>
                                        <th>Period</th>
                                        <th>Gross Pay</th>
                                        <th>Net Pay</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loadingPaychecks ? (
                                        <tr><td colSpan={4} style={{ textAlign: 'center', padding: '24px' }}>Loading...</td></tr>
                                    ) : paychecks.length === 0 ? (
                                        <tr><td colSpan={4} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>No historical payroll data available for this employee. Table is reserved for future processor synchronization.</td></tr>
                                    ) : (
                                        paychecks.map((pay) => (
                                            <tr key={pay.id}>
                                                <td>{pay.period}</td>
                                                <td>{formatCurrency(pay.gross_pay, systemSettings.currency_symbol, systemSettings.currency_code)}</td>
                                                <td style={{ fontWeight: 600 }}>{formatCurrency(pay.net_pay, systemSettings.currency_symbol, systemSettings.currency_code)}</td>
                                                <td><span className={`status-badge ${pay.status.toLowerCase()}`}>{pay.status}</span></td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Document Vault */}
                    <div style={{ padding: '24px', overflowY: 'auto', background: 'var(--bg-surface)', borderRadius: '0 0 20px 0' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '20px', color: 'var(--text-primary)' }}>Document Vault</h3>
                        
                        {/* Upload Interface */}
                        <div style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-light)', padding: '16px', borderRadius: '12px', marginBottom: '24px' }}>
                            <div style={{ marginBottom: '12px' }}>
                                <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Security Category</label>
                                <select 
                                    value={uploadCategory}
                                    onChange={(e) => setUploadCategory(e.target.value)}
                                    style={{ width: '100%', padding: '8px 12px', background: 'var(--bg-root)', border: '1px solid var(--border-light)', borderRadius: '6px', color: 'var(--text-primary)', fontSize: '13px', outline: 'none' }}
                                >
                                    <option value="Resume">Resume (PDF)</option>
                                    <option value="National ID">National ID (Image)</option>
                                    <option value="Tax Card">Tax Card (Image)</option>
                                    <option value="Offer Letter">Offer Letter (PDF)</option>
                                    <option value="Misc">Miscellaneous</option>
                                </select>
                            </div>
                            
                            <input 
                                type="file" 
                                ref={fileInputRef} 
                                style={{ display: 'none' }} 
                                accept={getAcceptedFileTypes(uploadCategory)}
                                onChange={handleFileUpload}
                            />
                            
                            <button 
                                onClick={() => fileInputRef.current?.click()}
                                disabled={uploading}
                                className="btn-primary"
                                style={{ width: '100%', padding: '10px', display: 'flex', justifyContent: 'center', gap: '8px' }}
                            >
                                {uploading ? 'Processing Vault Upload...' : (
                                    <>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                                        Upload to Vault
                                    </>
                                )}
                            </button>
                        </div>

                        {/* List Documents */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {loadingDocs ? (
                                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>Loading records...</div>
                            ) : documents.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '40px 20px', border: '1px dashed var(--border-light)', borderRadius: '8px', color: 'var(--text-muted)' }}>
                                    Vault is empty.
                                </div>
                            ) : (
                                documents.map(doc => (
                                    <a 
                                        key={doc.id} 
                                        href={doc.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        style={{ 
                                            display: 'flex', 
                                            alignItems: 'center', 
                                            gap: '12px', 
                                            padding: '12px', 
                                            background: 'var(--bg-root)', 
                                            border: '1px solid var(--border-light)', 
                                            borderRadius: '8px',
                                            textDecoration: 'none',
                                            transition: 'border-color 0.2s'
                                        }}
                                        onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--primary)'}
                                        onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-light)'}
                                    >
                                        <div style={{ width: '36px', height: '36px', borderRadius: '6px', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            {doc.file_type.startsWith('image/') ? (
                                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                                            ) : doc.file_type === 'application/pdf' ? (
                                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                                            ) : (
                                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>
                                            )}
                                        </div>
                                        <div style={{ flex: 1, overflow: 'hidden' }}>
                                            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{doc.file_name}</div>
                                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>{doc.category} • Uploaded by {doc.uploaded_by}</div>
                                        </div>
                                    </a>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
