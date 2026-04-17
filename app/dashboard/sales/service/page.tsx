'use client';

import React, { useState, useEffect, useRef } from 'react';
import { formatDate } from '@/app/lib/settings';
import TicketDetailModal, { Ticket } from './TicketDetailModal';

const PRIORITY_CONFIG: Record<string, { color: string; label: string }> = {
    low: { color: '#10b981', label: 'Low' },
    medium: { color: '#f59e0b', label: 'Medium' },
    high: { color: '#ef4444', label: 'High' },
    urgent: { color: '#dc2626', label: 'Urgent' },
};

const STATUS_CONFIG: Record<string, { bg: string; color: string; label: string }> = {
    new: { bg: 'rgba(59, 130, 246, 0.12)', color: '#3b82f6', label: 'New' },
    open: { bg: 'rgba(245, 158, 11, 0.12)', color: '#f59e0b', label: 'Open' },
    in_progress: { bg: 'rgba(139, 92, 246, 0.12)', color: '#8b5cf6', label: 'In Porgress' },
    resolved: { bg: 'rgba(16, 185, 129, 0.12)', color: '#10b981', label: 'Resolved ✓' },
    closed: { bg: 'rgba(107, 114, 128, 0.12)', color: '#6b7280', label: 'Closed' },
};

const CSV_HEADERS = ['subject', 'customer_name', 'customer_contact', 'category', 'priority', 'notes'];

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

export default function CustomerServicePage() {
    const [tickets, setTickets] = useState<Ticket[]>([]);
    const [loading, setLoading] = useState(true);
    const [showNewModal, setShowNewModal] = useState(false);
    const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
    const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [newTicket, setNewTicket] = useState({
        subject: '',
        customer_name: '',
        customer_contact: '',
        category: 'General',
        priority: 'medium',
        notes: '',
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/sales/service/tickets');
            const data = await res.json();
            if (res.ok && Array.isArray(data)) {
                setTickets(data);
            } else {
                console.error('Tickets fetch error:', data);
            }
        } catch (error) {
            console.error('Failed to fetch tickets:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // ── Create single ticket ──
    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);
        setIsSubmitting(true);
        try {
            const res = await fetch('/api/sales/service/tickets', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newTicket),
            });
            const data = await res.json();
            if (!res.ok) {
                setFormError(data.error || 'Failed to create ticket. Please try again.');
                return;
            }
            setShowNewModal(false);
            setNewTicket({ subject: '', customer_name: '', customer_contact: '', category: 'General', priority: 'medium', notes: '' });
            fetchData();
        } catch (error: any) {
            setFormError(error.message || 'An unexpected error occurred.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // ── Update ticket status or priority ──
    const handleUpdateStatusOrPriority = async (id: string, updates: Partial<Ticket>) => {
        // Optimistic update locally
        setTickets(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
        if (selectedTicket && selectedTicket.id === id) {
            setSelectedTicket({ ...selectedTicket, ...updates });
        }
        
        try {
            const res = await fetch('/api/sales/service/tickets', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, ...updates }),
            });
            if (!res.ok) {
                // If failed, revert data by refetching
                fetchData();
            }
        } catch (error) {
            console.error('Update exception:', error);
            fetchData();
        }
    };

    // ── Download CSV template ──
    const handleDownloadTemplate = () => {
        const exampleRow = ['Cannot access billing portal', 'Jane Doe', 'jane@example.com', 'Technical', 'high', 'Customer claims password resets are failing.'];
        const csvContent = [CSV_HEADERS.join(','), exampleRow.join(',')].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'tickets_import_template.csv';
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
            const res = await fetch('/api/sales/service/tickets', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ items }),
            });
            const data = await res.json();
            if (!res.ok) {
                setImportStatus({ type: 'error', msg: data.error || 'Import failed.' });
                return;
            }
            setImportStatus({ type: 'success', msg: `✅ Successfully imported ${data.imported} ticket${data.imported !== 1 ? 's' : ''}.` });
            fetchData();
        } catch (err: any) {
            setImportStatus({ type: 'error', msg: err.message || 'Failed to read file.' });
        } finally {
            setIsImporting(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    // Derived Metrics
    const unresolvedTickets = tickets.filter(t => t.status !== 'resolved' && t.status !== 'closed');
    const urgentTickets = unresolvedTickets.filter(t => t.priority === 'urgent');
    const closedTicketsCount = tickets.filter(t => t.status === 'closed' || t.status === 'resolved').length;
    const technicalTicketsCount = unresolvedTickets.filter(t => t.category === 'Technical').length;

    return (
        <div className="admin-page">
            <header className="dashboard__header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                        <h1>Customer Service & Support</h1>
                        <p className="text-secondary">Manage support tickets, track SLA priorities, and resolve customer issues.</p>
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
                            + Create Ticket
                        </button>
                    </div>
                </div>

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
                    { label: 'Unresolved Tickets', value: unresolvedTickets.length, color: '#3b82f6' },
                    { label: 'Urgent Issues', value: urgentTickets.length, color: '#ef4444' },
                    { label: 'Technical Queries', value: technicalTicketsCount, color: '#8b5cf6' },
                    { label: 'Resolved / Closed', value: closedTicketsCount, color: '#10b981' },
                ].map(kpi => (
                    <div key={kpi.label} className="panel" style={{ padding: '16px 20px', textAlign: 'center' }}>
                        <div style={{ fontSize: '24px', fontWeight: 800, color: kpi.color }}>{kpi.value}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{kpi.label}</div>
                    </div>
                ))}
            </div>

            <div className="dashboard__content">
                <div className="panel">
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Subject / Details</th>
                                    <th>Customer Info</th>
                                    <th>Category</th>
                                    <th>Priority</th>
                                    <th>Status</th>
                                    <th>Last Updated</th>
                                    <th className="text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={7} className="text-center py-8 text-secondary">Loading support tickets...</td></tr>
                                ) : tickets.length > 0 ? (
                                    tickets.map((t) => {
                                        const statusStyle = STATUS_CONFIG[t.status] || { bg: '#f3f4f6', color: '#374151', label: t.status };
                                        const priorityColor = PRIORITY_CONFIG[t.priority]?.color || 'var(--text-primary)';
                                        return (
                                            <tr key={t.id}>
                                                <td>
                                                    <div
                                                        style={{ fontWeight: 600, color: 'var(--primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
                                                        onClick={() => setSelectedTicket(t)}
                                                        title="Click to view full ticket details"
                                                    >
                                                        {t.subject}
                                                    </div>
                                                </td>
                                                <td>
                                                    <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>{t.customer_name || '—'}</div>
                                                    {t.customer_contact && <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{t.customer_contact}</div>}
                                                </td>
                                                <td>
                                                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)', background: 'var(--bg-surface)', padding: '3px 8px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                                                        {t.category}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span style={{ fontWeight: 700, fontSize: '12px', color: priorityColor, textTransform: 'uppercase' }}>
                                                        {t.priority}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span style={{ backgroundColor: statusStyle.bg, color: statusStyle.color, padding: '5px 11px', borderRadius: '20px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                                                        {statusStyle.label}
                                                    </span>
                                                </td>
                                                <td style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{formatDate(t.updated_at)}</td>
                                                <td className="text-right">
                                                    <select
                                                        value={t.status}
                                                        onChange={(e) => handleUpdateStatusOrPriority(t.id, { status: e.target.value })}
                                                        style={{ padding: '6px 8px', fontSize: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-surface)', color: 'var(--text-primary)', cursor: 'pointer' }}
                                                    >
                                                        <option value="new">New</option>
                                                        <option value="open">Open</option>
                                                        <option value="in_progress">In Progress</option>
                                                        <option value="resolved">Resolved</option>
                                                        <option value="closed">Closed</option>
                                                    </select>
                                                </td>
                                            </tr>
                                        )
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={7} className="text-center py-12 text-secondary">
                                            <div style={{ padding: '40px 0' }}>
                                                <div style={{ fontSize: '40px', marginBottom: '12px' }}>🎧</div>
                                                <div style={{ fontWeight: 600, marginBottom: '6px' }}>No Support Tickets Found</div>
                                                <div style={{ fontSize: '13px' }}>Your customer service pipeline is clear.</div>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* ── Add New Ticket Modal ── */}
            {showNewModal && (
                <div className="modal-overlay" onClick={() => setShowNewModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ width: '520px', maxWidth: '95vw' }}>
                        <div className="modal-header">
                            <h2>Submit Support Ticket</h2>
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
                                    <label>Brief Subject *</label>
                                    <input
                                        type="text"
                                        value={newTicket.subject}
                                        onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })}
                                        required
                                        placeholder="E.g. Issue logging into portal..."
                                    />
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                    <div className="form-group">
                                        <label>Customer Name</label>
                                        <input
                                            type="text"
                                            value={newTicket.customer_name}
                                            onChange={(e) => setNewTicket({ ...newTicket, customer_name: e.target.value })}
                                            placeholder="Jane Doe"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Contact Email/Phone</label>
                                        <input
                                            type="text"
                                            value={newTicket.customer_contact}
                                            onChange={(e) => setNewTicket({ ...newTicket, customer_contact: e.target.value })}
                                            placeholder="jane@example.com"
                                        />
                                    </div>
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                    <div className="form-group">
                                        <label>Category</label>
                                        <select value={newTicket.category} onChange={(e) => setNewTicket({ ...newTicket, category: e.target.value })}>
                                            <option value="General">General Questions</option>
                                            <option value="Technical">Technical Support</option>
                                            <option value="Billing">Billing & Payments</option>
                                            <option value="Sales">Sales Inquiry</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label>Priority</label>
                                        <select value={newTicket.priority} onChange={(e) => setNewTicket({ ...newTicket, priority: e.target.value })}>
                                            <option value="low">Low</option>
                                            <option value="medium">Medium</option>
                                            <option value="high">High</option>
                                            <option value="urgent">Urgent</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>Initial Details & Notes</label>
                                    <textarea
                                        value={newTicket.notes}
                                        onChange={(e) => setNewTicket({ ...newTicket, notes: e.target.value })}
                                        placeholder="Describe the issue or request in detail..."
                                        style={{ width: '100%', minHeight: '80px', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '14px', resize: 'vertical', fontFamily: 'inherit' }}
                                    />
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowNewModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                                    {isSubmitting ? 'Creating...' : 'Create Ticket'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ── Sidebar Ticket Details ── */}
            {selectedTicket && (
                <TicketDetailModal
                    ticket={selectedTicket}
                    onClose={() => setSelectedTicket(null)}
                    onStatusOrPriorityChange={handleUpdateStatusOrPriority}
                    onTicketUpdated={fetchData}
                />
            )}
        </div>
    );
}
