'use client';

import React, { useState, useEffect, useRef } from 'react';
import { formatDate, formatCurrency } from '@/app/lib/settings';
import LeadDetailModal from './LeadDetailModal';

interface Lead {
    id: string;
    lead_name: string;
    company_name: string | null;
    email: string | null;
    phone: string | null;
    expected_value: number;
    source: string;
    status: string;
    notes: string | null;
    linked_project_id: string | null;
    created_at: string;
    updated_at: string;
}

const STATUS_CONFIG: Record<string, { bg: string; color: string; label: string }> = {
    new:          { bg: 'rgba(59, 130, 246, 0.12)',  color: '#3b82f6', label: 'New Lead' },
    contacted:    { bg: 'rgba(139, 92, 246, 0.12)',  color: '#8b5cf6', label: 'Contacted' },
    proposal:     { bg: 'rgba(245, 158, 11, 0.12)',  color: '#f59e0b', label: 'Proposal Sent' },
    negotiation:  { bg: 'rgba(236, 72, 153, 0.12)', color: '#ec4899', label: 'Negotiation' },
    closed_won:   { bg: 'rgba(16, 185, 129, 0.12)', color: '#10b981', label: 'Closed Won ✓' },
    closed_lost:  { bg: 'rgba(239, 68, 68, 0.12)',  color: '#ef4444', label: 'Closed Lost' },
};

const CSV_HEADERS = ['lead_name', 'company_name', 'email', 'phone', 'expected_value', 'source', 'notes'];

function parseCSV(text: string): Record<string, string>[] {
    const lines = text.trim().split('\n').filter(l => l.trim());
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/"/g, ''));
    return lines.slice(1).map(line => {
        const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
        const row: Record<string, string> = {};
        headers.forEach((h, i) => { row[h] = values[i] || ''; });
        return row;
    });
}

export default function CRMPage() {
    const [leads, setLeads] = useState<Lead[]>([]);
    const [loading, setLoading] = useState(true);
    const [showNewModal, setShowNewModal] = useState(false);
    const [showConvertModal, setShowConvertModal] = useState(false);
    const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
    const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [isImporting, setIsImporting] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isConverting, setIsConverting] = useState(false);
    const [selectedDetailLead, setSelectedDetailLead] = useState<Lead | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // ── Filter & Sort State ──
    const [searchQuery, setSearchQuery] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [filterSource, setFilterSource] = useState('all');
    const [sortField, setSortField] = useState<'lead_name' | 'expected_value' | 'updated_at' | 'created_at'>('updated_at');
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

    const [newLead, setNewLead] = useState({
        lead_name: '',
        company_name: '',
        email: '',
        phone: '',
        expected_value: '',
        status: 'new',
        source: 'Web',
        notes: '',
    });

    const [convertForm, setConvertForm] = useState({
        project_name: '',
        client_name: '',
        budget: '',
        description: '',
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/sales/crm/leads');
            const data = await res.json();
            if (res.ok && Array.isArray(data)) {
                setLeads(data);
            } else {
                console.error('CRM fetch error:', data);
            }
        } catch (error) {
            console.error('Failed to fetch CRM data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // ── Create single lead ──
    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);
        setIsSubmitting(true);
        try {
            const res = await fetch('/api/sales/crm/leads', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...newLead,
                    expected_value: parseFloat(newLead.expected_value) || 0,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                setFormError(data.error || 'Failed to create lead. Please try again.');
                return;
            }
            setShowNewModal(false);
            setNewLead({ lead_name: '', company_name: '', email: '', phone: '', expected_value: '', status: 'new', source: 'Web', notes: '' });
            fetchData();
        } catch (error: any) {
            setFormError(error.message || 'An unexpected error occurred.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // ── Update lead status ──
    const handleUpdateStatus = async (id: string, currentLead: Lead, newStatus: string) => {
        // Optimistic update
        setLeads(prev => prev.map(l => l.id === id ? { ...l, status: newStatus } : l));
        try {
            const res = await fetch('/api/sales/crm/leads', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id,
                    status: newStatus,
                    lead_name: currentLead.lead_name,
                    company_name: currentLead.company_name,
                    expected_value: currentLead.expected_value,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                console.error('Status update failed:', data?.error);
                // Revert to original status locally (no full fetch needed)
                setLeads(prev => prev.map(l => l.id === id ? { ...l, status: currentLead.status } : l));
            }
        } catch (error) {
            console.error('Status update exception:', error);
            setLeads(prev => prev.map(l => l.id === id ? { ...l, status: currentLead.status } : l));
        }
    };

    // ── Download CSV template ──
    const handleDownloadTemplate = () => {
        const exampleRow = ['John Smith', 'Acme Corp', 'john@acme.com', '+1-555-0100', '15000', 'Referral', 'Met at trade show'];
        const csvContent = [CSV_HEADERS.join(','), exampleRow.join(',')].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'leads_import_template.csv';
        link.click();
        URL.revokeObjectURL(url);
    };

    // ── Import CSV ──
    const handleImportCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsImporting(true);
        setImportStatus(null);
        try {
            const text = await file.text();
            const items = parseCSV(text);
            if (items.length === 0) {
                setImportStatus({ type: 'error', msg: 'No valid rows detected. Ensure your CSV matches the template headers.' });
                return;
            }
            const res = await fetch('/api/sales/crm/leads', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ items }),
            });
            const data = await res.json();
            if (!res.ok) {
                setImportStatus({ type: 'error', msg: data.error || 'Import failed.' });
                return;
            }
            setImportStatus({ type: 'success', msg: `✅ Successfully imported ${data.imported} lead${data.imported !== 1 ? 's' : ''}.` });
            fetchData();
        } catch (err: any) {
            setImportStatus({ type: 'error', msg: err.message || 'Failed to read file.' });
        } finally {
            setIsImporting(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    // ── Convert lead to project ──
    const openConvertModal = (lead: Lead) => {
        setSelectedLead(lead);
        setConvertForm({
            project_name: lead.company_name ? `${lead.company_name} — ${lead.lead_name}` : lead.lead_name,
            client_name: lead.company_name || '',
            budget: String(lead.expected_value || ''),
            description: lead.notes || `Client project originated from CRM lead: ${lead.lead_name}`,
        });
        setShowConvertModal(true);
    };

    const handleConvertToProject = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedLead) return;
        setIsConverting(true);
        try {
            // 1. Create the project
            const projRes = await fetch('/api/projects', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: convertForm.project_name,
                    description: convertForm.description,
                    type: 'client',
                    client_name: convertForm.client_name,
                    budget: parseFloat(convertForm.budget) || 0,
                    start_date: new Date().toISOString().split('T')[0],
                    end_date: '',
                    status: 'Planning',
                }),
            });
            const projData = await projRes.json();
            if (!projRes.ok) throw new Error(projData.error || 'Failed to create project');

            // 2. Link project back to lead
            await fetch('/api/sales/crm/leads', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: selectedLead.id,
                    status: 'closed_won',
                    linked_project_id: projData.data?.id,
                }),
            });

            setShowConvertModal(false);
            setSelectedLead(null);
            fetchData();
            setImportStatus({ type: 'success', msg: `🚀 Lead converted! Project "${convertForm.project_name}" is now live in Project Management.` });
        } catch (err: any) {
            setImportStatus({ type: 'error', msg: err.message || 'Conversion failed.' });
        } finally {
            setIsConverting(false);
        }
    };

    const totalValue = leads.reduce((sum, l) => sum + (l.expected_value || 0), 0);
    const wonLeads = leads.filter(l => l.status === 'closed_won');
    const openLeads = leads.filter(l => !['closed_won', 'closed_lost'].includes(l.status));

    // ── Apply Filters & Sorting ──
    const filteredLeads = leads.filter(l => {
        if (filterStatus !== 'all' && l.status !== filterStatus) return false;
        if (filterSource !== 'all' && l.source !== filterSource) return false;
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            const matchesName = l.lead_name?.toLowerCase().includes(q);
            const matchesCompany = l.company_name?.toLowerCase().includes(q);
            const matchesEmail = l.email?.toLowerCase().includes(q);
            if (!matchesName && !matchesCompany && !matchesEmail) return false;
        }
        return true;
    }).sort((a, b) => {
        let va: any, vb: any;
        if (sortField === 'lead_name') { va = a.lead_name.toLowerCase(); vb = b.lead_name.toLowerCase(); }
        else if (sortField === 'expected_value') { va = a.expected_value || 0; vb = b.expected_value || 0; }
        else if (sortField === 'updated_at') { va = new Date(a.updated_at).getTime(); vb = new Date(b.updated_at).getTime(); }
        else { va = new Date(a.created_at).getTime(); vb = new Date(b.created_at).getTime(); }
        if (va < vb) return sortDir === 'asc' ? -1 : 1;
        if (va > vb) return sortDir === 'asc' ? 1 : -1;
        return 0;
    });

    const uniqueSources = Array.from(new Set(leads.map(l => l.source).filter(Boolean)));

    const toggleSort = (field: typeof sortField) => {
        if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        else { setSortField(field); setSortDir('asc'); }
    };
    const sortIcon = (field: typeof sortField) => sortField === field ? (sortDir === 'asc' ? ' ↑' : ' ↓') : '';

    return (
        <div className="admin-page">
            <header className="dashboard__header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                        <h1>Sales CRM &amp; Pipeline</h1>
                        <p className="text-secondary">Capture leads, track conversion, and launch client projects.</p>
                    </div>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <button
                            onClick={handleDownloadTemplate}
                            className="btn btn-secondary"
                            style={{ padding: '9px 16px', borderRadius: '10px', fontWeight: 600, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                            Template
                        </button>

                        <label
                            style={{
                                padding: '9px 16px', borderRadius: '10px', fontWeight: 600, fontSize: '13px',
                                display: 'flex', alignItems: 'center', gap: '6px', cursor: isImporting ? 'wait' : 'pointer',
                                background: 'rgba(99,102,241,0.1)', color: 'var(--primary)',
                                border: '1px solid rgba(99,102,241,0.3)', transition: 'all 0.2s'
                            }}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/><polyline points="17,8 12,3 7,8" transform="rotate(180 12 9)"/></svg>
                            {isImporting ? 'Importing...' : 'Import CSV'}
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".csv,text/csv"
                                style={{ display: 'none' }}
                                onChange={handleImportCSV}
                                disabled={isImporting}
                            />
                        </label>

                        <button
                            onClick={() => { setFormError(null); setShowNewModal(true); }}
                            className="btn btn-primary"
                            style={{ padding: '10px 20px', borderRadius: '10px', fontWeight: 600, fontSize: '13px' }}
                        >
                            + Add New Lead
                        </button>
                    </div>
                </div>

                {/* Import/Action feedback banner */}
                {importStatus && (
                    <div style={{
                        marginTop: '16px',
                        padding: '12px 16px',
                        borderRadius: '10px',
                        background: importStatus.type === 'success' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                        color: importStatus.type === 'success' ? '#10b981' : '#ef4444',
                        border: `1px solid ${importStatus.type === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
                        fontSize: '14px', fontWeight: 600,
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                    }}>
                        <span>{importStatus.msg}</span>
                        <button onClick={() => setImportStatus(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: '18px', lineHeight: 1 }}>×</button>
                    </div>
                )}
            </header>

            {/* KPI Strip */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '16px', marginBottom: '24px', padding: '0 24px' }}>
                {[
                    { label: 'Total Leads', value: leads.length, color: '#6366f1' },
                    { label: 'Open Pipeline', value: openLeads.length, color: '#f59e0b' },
                    { label: 'Closed Won', value: wonLeads.length, color: '#10b981' },
                    { label: 'Pipeline Value', value: formatCurrency(totalValue), color: '#8b5cf6' },
                ].map(kpi => (
                    <div key={kpi.label} className="panel" style={{ padding: '16px 20px', textAlign: 'center' }}>
                        <div style={{ fontSize: '22px', fontWeight: 800, color: kpi.color }}>{kpi.value}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{kpi.label}</div>
                    </div>
                ))}
            </div>

            {/* Filter Bar */}
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '18px', padding: '0 24px' }}>
                <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: '320px' }}>
                    <input
                        type="text"
                        placeholder="Search leads, companies, emails…"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ width: '100%', padding: '9px 14px 9px 36px', borderRadius: '10px', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontFamily: 'inherit', outline: 'none' }}
                    />
                    <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '14px', pointerEvents: 'none' }}>🔍</span>
                </div>
                <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
                    style={{ padding: '9px 12px', borderRadius: '10px', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontFamily: 'inherit', cursor: 'pointer' }}>
                    <option value="all">All Statuses</option>
                    {Object.entries(STATUS_CONFIG).map(([key, cfg]) => <option key={key} value={key}>{cfg.label}</option>)}
                </select>
                <select value={filterSource} onChange={(e) => setFilterSource(e.target.value)}
                    style={{ padding: '9px 12px', borderRadius: '10px', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontFamily: 'inherit', cursor: 'pointer' }}>
                    <option value="all">All Sources</option>
                    {uniqueSources.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                {(searchQuery || filterStatus !== 'all' || filterSource !== 'all') && (
                    <button onClick={() => { setSearchQuery(''); setFilterStatus('all'); setFilterSource('all'); }}
                        style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'rgba(239,68,68,0.08)', color: '#ef4444', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>
                        ✕ Clear
                    </button>
                )}
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, marginLeft: 'auto' }}>
                    {filteredLeads.length} of {leads.length} leads
                </span>
            </div>

            <div className="dashboard__content">
                <div className="panel">
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => toggleSort('lead_name')}>Lead / Contact{sortIcon('lead_name')}</th>
                                    <th>Email</th>
                                    <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => toggleSort('expected_value')}>Est. Value{sortIcon('expected_value')}</th>
                                    <th>Source</th>
                                    <th>Status</th>
                                    <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => toggleSort('updated_at')}>Last Updated{sortIcon('updated_at')}</th>
                                    <th className="text-right" colSpan={2}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={8} className="text-center py-8 text-secondary">Loading CRM leads...</td></tr>
                                ) : filteredLeads.length > 0 ? (() => {
                                    // Group leads by company_name, preserving sort order
                                    const groups: { company: string; items: typeof filteredLeads }[] = [];
                                    const seen = new Map<string, number>();
                                    const sorted = filteredLeads;
                                    sorted.forEach(l => {
                                        const key = l.company_name || '— No Company —';
                                        if (!seen.has(key)) {
                                            seen.set(key, groups.length);
                                            groups.push({ company: key, items: [] });
                                        }
                                        groups[seen.get(key)!].items.push(l);
                                    });

                                    return groups.map(group => (
                                        <React.Fragment key={`group-${group.company}`}>
                                            {/* Company group header */}
                                            <tr key={`group-${group.company}`}>
                                                <td colSpan={8} style={{ padding: '10px 16px 6px', backgroundColor: 'var(--bg-main)', borderBottom: '1px solid var(--border-light)' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                        <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                                            🏢 {group.company}
                                                        </span>
                                                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'var(--bg-surface)', padding: '1px 7px', borderRadius: '10px', border: '1px solid var(--border-light)', fontWeight: 600 }}>
                                                            {group.items.length} lead{group.items.length !== 1 ? 's' : ''}
                                                        </span>
                                                    </div>
                                                </td>
                                            </tr>
                                            {group.items.map((l) => {
                                                const style = STATUS_CONFIG[l.status] || { bg: '#f3f4f6', color: '#374151', label: l.status };
                                                return (
                                                    <tr key={l.id}>
                                                        <td>
                                                            <div
                                                                style={{ fontWeight: 600, color: 'var(--primary)', cursor: 'pointer', textDecoration: 'underline', textDecorationColor: 'transparent', transition: 'text-decoration-color 0.2s' }}
                                                                onClick={() => setSelectedDetailLead(l)}
                                                                onMouseEnter={e => (e.currentTarget.style.textDecorationColor = 'var(--primary)')}
                                                                onMouseLeave={e => (e.currentTarget.style.textDecorationColor = 'transparent')}
                                                                title="Click to view details & add notes"
                                                            >
                                                                {l.lead_name}
                                                            </div>
                                                            {l.phone && <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{l.phone}</div>}
                                                        </td>
                                                        <td style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>{l.email || '—'}</td>
                                                        <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{formatCurrency(l.expected_value)}</td>
                                                        <td>
                                                            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', background: 'var(--bg-surface)', padding: '3px 8px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                                                                {l.source || 'Web'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span style={{ backgroundColor: style.bg, color: style.color, padding: '5px 11px', borderRadius: '20px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                                                                {style.label}
                                                            </span>
                                                        </td>
                                                        <td style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{formatDate(l.updated_at)}</td>
                                                        <td className="text-right" colSpan={2}>
                                                            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center' }}>
                                                                <select
                                                                    value={l.status}
                                                                    onChange={(e) => handleUpdateStatus(l.id, l, e.target.value)}
                                                                    style={{ padding: '6px 8px', fontSize: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-surface)', color: 'var(--text-primary)', cursor: 'pointer' }}
                                                                >
                                                                    <option value="new">New Lead</option>
                                                                    <option value="contacted">Contacted</option>
                                                                    <option value="proposal">Proposal Sent</option>
                                                                    <option value="negotiation">Negotiation</option>
                                                                    <option value="closed_won">Closed Won</option>
                                                                    <option value="closed_lost">Closed Lost</option>
                                                                </select>

                                                                {(l.status === 'closed_won' || l.status === 'negotiation') && !l.linked_project_id && (
                                                                    <button
                                                                        onClick={() => openConvertModal(l)}
                                                                        title="Convert to Client Project"
                                                                        style={{ padding: '6px 10px', fontSize: '11px', fontWeight: 700, borderRadius: '8px', border: '1px solid rgba(16,185,129,0.4)', background: 'rgba(16,185,129,0.1)', color: '#10b981', cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.2s' }}
                                                                    >
                                                                        🚀 To Project
                                                                    </button>
                                                                )}

                                                                {l.linked_project_id && (
                                                                    <span title="Linked to a project" style={{ fontSize: '11px', color: '#10b981', fontWeight: 700 }}>
                                                                        ✓ In Projects
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </React.Fragment>
                                    ));
                                })() : (
                                    <tr>
                                        <td colSpan={8} className="text-center py-12 text-secondary">
                                            <div style={{ padding: '40px 0' }}>
                                                <div style={{ fontSize: '40px', marginBottom: '12px' }}>{leads.length > 0 ? '🔍' : '📋'}</div>
                                                <div style={{ fontWeight: 600, marginBottom: '6px' }}>{leads.length > 0 ? 'No leads match your filters' : 'Pipeline is empty'}</div>
                                                <div style={{ fontSize: '13px' }}>{leads.length > 0 ? 'Try adjusting your search or filters.' : 'Add a lead manually or import a CSV to get started.'}</div>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* ── Add New Lead Modal ── */}
            {showNewModal && (
                <div className="modal-overlay" onClick={() => setShowNewModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ width: '520px', maxWidth: '95vw' }}>
                        <div className="modal-header">
                            <h2>Capture New Lead</h2>
                            <button className="close-btn" onClick={() => setShowNewModal(false)}>×</button>
                        </div>
                        <form onSubmit={handleCreate}>
                            <div className="modal-body" style={{ display: 'grid', gap: '16px' }}>
                                {formError && (
                                    <div style={{ padding: '12px 16px', borderRadius: '8px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)', fontSize: '14px' }}>
                                        ⚠️ {formError}
                                    </div>
                                )}
                                <div className="form-group">
                                    <label>Lead Name *</label>
                                    <input
                                        type="text"
                                        value={newLead.lead_name}
                                        onChange={(e) => setNewLead({ ...newLead, lead_name: e.target.value })}
                                        required
                                        placeholder="e.g. John Doe / Decision Maker"
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Company Name</label>
                                    <input
                                        type="text"
                                        value={newLead.company_name}
                                        onChange={(e) => setNewLead({ ...newLead, company_name: e.target.value })}
                                        placeholder="e.g. Acme Corp"
                                    />
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                    <div className="form-group">
                                        <label>Email Address</label>
                                        <input
                                            type="email"
                                            value={newLead.email}
                                            onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                                            placeholder="john@example.com"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Phone</label>
                                        <input
                                            type="text"
                                            value={newLead.phone}
                                            onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                                            placeholder="+1-555-0100"
                                        />
                                    </div>
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                    <div className="form-group">
                                        <label>Estimated Deal Value</label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={newLead.expected_value}
                                            onChange={(e) => setNewLead({ ...newLead, expected_value: e.target.value })}
                                            placeholder="0.00"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Acquisition Source</label>
                                        <select value={newLead.source} onChange={(e) => setNewLead({ ...newLead, source: e.target.value })}>
                                            <option value="Web">Website / Organic</option>
                                            <option value="Referral">Referral</option>
                                            <option value="Social">Social Media</option>
                                            <option value="Cold Call">Outreach / Cold Call</option>
                                            <option value="Event">Trade Show / Event</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>Notes</label>
                                    <textarea
                                        value={newLead.notes}
                                        onChange={(e) => setNewLead({ ...newLead, notes: e.target.value })}
                                        placeholder="Key details about this lead..."
                                        style={{ width: '100%', minHeight: '72px', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '14px', resize: 'vertical', fontFamily: 'inherit' }}
                                    />
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowNewModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                                    {isSubmitting ? 'Saving...' : 'Log Lead Entry'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ── Convert to Project Modal ── */}
            {showConvertModal && selectedLead && (
                <div className="modal-overlay" onClick={() => setShowConvertModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ width: '500px', maxWidth: '95vw' }}>
                        <div className="modal-header">
                            <h2>🚀 Convert Lead to Project</h2>
                            <button className="close-btn" onClick={() => setShowConvertModal(false)}>×</button>
                        </div>
                        <form onSubmit={handleConvertToProject}>
                            <div className="modal-body" style={{ display: 'grid', gap: '16px' }}>
                                <div style={{ padding: '12px 16px', borderRadius: '8px', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', fontSize: '13px', color: 'var(--text-secondary)' }}>
                                    Converting lead <strong style={{ color: 'var(--text-primary)' }}>{selectedLead.lead_name}</strong> into a trackable client project in Project Management.
                                </div>
                                <div className="form-group">
                                    <label>Project Name *</label>
                                    <input
                                        type="text"
                                        value={convertForm.project_name}
                                        onChange={(e) => setConvertForm({ ...convertForm, project_name: e.target.value })}
                                        required
                                        placeholder="Enter project name"
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Client Name</label>
                                    <input
                                        type="text"
                                        value={convertForm.client_name}
                                        onChange={(e) => setConvertForm({ ...convertForm, client_name: e.target.value })}
                                        placeholder="Client or company"
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Project Budget</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={convertForm.budget}
                                        onChange={(e) => setConvertForm({ ...convertForm, budget: e.target.value })}
                                        placeholder="0.00"
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Project Description</label>
                                    <textarea
                                        value={convertForm.description}
                                        onChange={(e) => setConvertForm({ ...convertForm, description: e.target.value })}
                                        placeholder="Scope and goals..."
                                        style={{ width: '100%', minHeight: '72px', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '14px', resize: 'vertical', fontFamily: 'inherit' }}
                                    />
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowConvertModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={isConverting}>
                                    {isConverting ? 'Launching...' : '🚀 Launch Project'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ── Lead Detail Side Panel ── */}
            {selectedDetailLead && (
                <LeadDetailModal
                    lead={selectedDetailLead}
                    onClose={() => setSelectedDetailLead(null)}
                    onStatusChange={(id, newStatus) => {
                        setLeads(prev => prev.map(l => l.id === id ? { ...l, status: newStatus } : l));
                        setSelectedDetailLead(prev => prev && prev.id === id ? { ...prev, status: newStatus } : prev);
                    }}
                    onLeadUpdated={fetchData}
                />
            )}
        </div>
    );
}
