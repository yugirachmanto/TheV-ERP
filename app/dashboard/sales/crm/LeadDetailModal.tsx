'use client';

import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { formatDate, formatCurrency } from '@/app/lib/settings';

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

interface Activity {
    id: string;
    lead_id: string;
    note: string;
    author_name: string | null;
    created_at: string;
}

interface LeadDetailModalProps {
    lead: Lead;
    onClose: () => void;
    onStatusChange: (id: string, newStatus: string) => void;
    onLeadUpdated: () => void;
}

const STATUS_CONFIG: Record<string, { color: string; label: string; bg: string }> = {
    new:         { color: '#3b82f6', bg: 'rgba(59,130,246,0.12)',  label: 'New Lead' },
    contacted:   { color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)', label: 'Contacted' },
    proposal:    { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', label: 'Proposal Sent' },
    negotiation: { color: '#ec4899', bg: 'rgba(236,72,153,0.12)', label: 'Negotiation' },
    closed_won:  { color: '#10b981', bg: 'rgba(16,185,129,0.12)', label: 'Closed Won ✓' },
    closed_lost: { color: '#ef4444', bg: 'rgba(239,68,68,0.12)',  label: 'Closed Lost' },
};

const PIPELINE_STEPS = ['new', 'contacted', 'proposal', 'negotiation', 'closed_won'];
const SOURCE_OPTIONS = ['Web', 'Referral', 'Cold Call', 'Email Campaign', 'Social Media', 'Event', 'Partner', 'Other'];

function timeAgo(dateStr: string) {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
}

export default function LeadDetailModal({ lead, onClose, onStatusChange, onLeadUpdated }: LeadDetailModalProps) {
    const [activities, setActivities] = useState<Activity[]>([]);
    const [loadingActivities, setLoadingActivities] = useState(true);
    const [noteText, setNoteText] = useState('');
    const [submittingNote, setSubmittingNote] = useState(false);
    const [currentStatus, setCurrentStatus] = useState(lead.status);
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [activeTab, setActiveTab] = useState<'details' | 'edit'>('details');
    const [savingEdit, setSavingEdit] = useState(false);
    const [editError, setEditError] = useState<string | null>(null);
    const [editSuccess, setEditSuccess] = useState(false);

    // Edit form state
    const [editForm, setEditForm] = useState({
        lead_name: lead.lead_name,
        company_name: lead.company_name || '',
        email: lead.email || '',
        phone: lead.phone || '',
        expected_value: String(lead.expected_value || 0),
        source: lead.source || 'Web',
        notes: lead.notes || '',
    });

    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const fetchActivities = async () => {
        try {
            const res = await fetch(`/api/sales/crm/activities?lead_id=${lead.id}`);
            if (res.ok) {
                const data = await res.json();
                setActivities(Array.isArray(data) ? data : []);
            }
        } catch (e) {
            console.error('Failed to fetch activities', e);
        } finally {
            setLoadingActivities(false);
        }
    };

    useEffect(() => { fetchActivities(); }, [lead.id]);

    const handleAddNote = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!noteText.trim() || submittingNote) return;
        setSubmittingNote(true);
        try {
            const res = await fetch('/api/sales/crm/activities', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ lead_id: lead.id, note: noteText.trim() }),
            });
            if (res.ok) { setNoteText(''); fetchActivities(); }
        } catch (e) { console.error('Failed to add note', e); }
        finally { setSubmittingNote(false); }
    };

    const handleStatusChange = async (newStatus: string) => {
        if (newStatus === currentStatus || updatingStatus) return;
        setUpdatingStatus(true);
        const prev = currentStatus;
        setCurrentStatus(newStatus);
        try {
            const res = await fetch('/api/sales/crm/leads', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: lead.id, status: newStatus, lead_name: lead.lead_name, company_name: lead.company_name, expected_value: lead.expected_value }),
            });
            if (res.ok) {
                onStatusChange(lead.id, newStatus);
                await fetch('/api/sales/crm/activities', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ lead_id: lead.id, note: `Status changed: ${STATUS_CONFIG[prev]?.label ?? prev} → ${STATUS_CONFIG[newStatus]?.label ?? newStatus}` }),
                });
                fetchActivities();
            } else { setCurrentStatus(prev); }
        } catch { setCurrentStatus(prev); }
        finally { setUpdatingStatus(false); }
    };

    const handleSaveEdit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (savingEdit) return;
        setSavingEdit(true);
        setEditError(null);
        try {
            const res = await fetch('/api/sales/crm/leads', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: lead.id,
                    lead_name: editForm.lead_name.trim(),
                    company_name: editForm.company_name.trim() || null,
                    email: editForm.email.trim() || null,
                    phone: editForm.phone.trim() || null,
                    expected_value: parseFloat(editForm.expected_value) || 0,
                    source: editForm.source,
                    notes: editForm.notes.trim() || null,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to save');
            setEditSuccess(true);
            // Log the edit activity
            await fetch('/api/sales/crm/activities', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ lead_id: lead.id, note: 'Lead information updated' }),
            });
            fetchActivities();
            onLeadUpdated(); // refresh parent table
            setTimeout(() => { setEditSuccess(false); setActiveTab('details'); }, 1200);
        } catch (err: any) {
            setEditError(err.message);
        } finally {
            setSavingEdit(false);
        }
    };

    const statusCfg = STATUS_CONFIG[currentStatus] || { color: '#6b7280', bg: 'rgba(107,114,128,0.12)', label: currentStatus };
    const stepIndex = PIPELINE_STEPS.indexOf(currentStatus);

    return createPortal(
        <div
            style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'stretch', justifyContent: 'flex-end' }}
            onClick={onClose}
        >
            {/* Backdrop */}
            <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }} />

            {/* Side panel */}
            <div
                style={{
                    position: 'relative', zIndex: 1, width: '680px', maxWidth: '95vw',
                    background: 'var(--bg-surface)', borderLeft: '1px solid var(--border-light)',
                    display: 'flex', flexDirection: 'column', height: '100%',
                    animation: 'slideInRight 0.25s ease-out',
                }}
                onClick={e => e.stopPropagation()}
            >
                {/* ── Header ── */}
                <div style={{ padding: '24px 24px 16px', borderBottom: '1px solid var(--border-light)', flexShrink: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                        <div style={{ flex: 1, marginRight: '16px' }}>
                            <h2 style={{ fontSize: '19px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '3px' }}>
                                {editForm.lead_name || lead.lead_name}
                            </h2>
                            {(editForm.company_name || lead.company_name) && (
                                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>
                                    🏢 {editForm.company_name || lead.company_name}
                                </div>
                            )}
                        </div>
                        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '22px', lineHeight: 1, padding: '4px', flexShrink: 0 }}>×</button>
                    </div>

                    {/* Status badge */}
                    <span style={{ display: 'inline-flex', alignItems: 'center', padding: '5px 12px', borderRadius: '20px', background: statusCfg.bg, color: statusCfg.color, fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        {statusCfg.label}
                    </span>
                </div>

                {/* ── Pipeline Bar ── */}
                <div style={{ padding: '14px 24px', borderBottom: '1px solid var(--border-light)', flexShrink: 0 }}>
                    <div style={{ display: 'flex', gap: '4px' }}>
                        {PIPELINE_STEPS.map((step, idx) => {
                            const cfg = STATUS_CONFIG[step];
                            const isPast = idx <= stepIndex && stepIndex !== -1 && currentStatus !== 'closed_lost';
                            return (
                                <button key={step} onClick={() => handleStatusChange(step)} disabled={updatingStatus} title={cfg.label}
                                    style={{ flex: 1, height: '6px', borderRadius: '3px', border: 'none', cursor: 'pointer', background: isPast ? cfg.color : 'var(--border-light)', opacity: step === currentStatus ? 1 : isPast ? 0.55 : 0.25, transition: 'all 0.2s' }}
                                />
                            );
                        })}
                    </div>
                    <div style={{ display: 'flex', gap: '6px', marginTop: '10px', flexWrap: 'wrap' }}>
                        {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                            <button key={key} onClick={() => handleStatusChange(key)} disabled={updatingStatus || key === currentStatus}
                                style={{ padding: '3px 9px', borderRadius: '6px', fontSize: '10px', fontWeight: 600, border: `1px solid ${key === currentStatus ? cfg.color : 'var(--border-light)'}`, background: key === currentStatus ? cfg.bg : 'transparent', color: key === currentStatus ? cfg.color : 'var(--text-muted)', cursor: key === currentStatus ? 'default' : 'pointer', transition: 'all 0.15s' }}>
                                {cfg.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* ── Tab Bar ── */}
                <div style={{ display: 'flex', borderBottom: '1px solid var(--border-light)', flexShrink: 0 }}>
                    {(['details', 'edit'] as const).map(tab => (
                        <button key={tab} onClick={() => setActiveTab(tab)}
                            style={{ flex: 1, padding: '12px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', border: 'none', background: 'none', cursor: 'pointer', color: activeTab === tab ? 'var(--primary)' : 'var(--text-muted)', borderBottom: activeTab === tab ? '2px solid var(--primary)' : '2px solid transparent', transition: 'all 0.15s' }}>
                            {tab === 'details' ? '📋 Details & Notes' : '✏️ Edit Lead'}
                        </button>
                    ))}
                </div>

                {/* ── Scrollable Content ── */}
                <div style={{ flex: 1, overflowY: 'auto' }}>

                    {/* ===== DETAILS TAB ===== */}
                    {activeTab === 'details' && (
                        <>
                            {/* Lead info grid */}
                            <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--border-light)' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                    {[
                                        { icon: '💰', label: 'Est. Value', value: formatCurrency(lead.expected_value) },
                                        { icon: '📡', label: 'Source', value: lead.source || 'Web' },
                                        { icon: '📧', label: 'Email', value: lead.email || '—' },
                                        { icon: '📞', label: 'Phone', value: lead.phone || '—' },
                                        { icon: '📅', label: 'Created', value: formatDate(lead.created_at) },
                                        { icon: '🔄', label: 'Updated', value: formatDate(lead.updated_at) },
                                    ].map(item => (
                                        <div key={item.label}>
                                            <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 700, marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{item.icon} {item.label}</div>
                                            <div style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: 500, wordBreak: 'break-all' }}>{item.value}</div>
                                        </div>
                                    ))}
                                </div>
                                {lead.notes && (
                                    <div style={{ marginTop: '14px' }}>
                                        <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 700, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>📌 Notes</div>
                                        <div style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.6, padding: '10px 12px', background: 'var(--bg-main)', borderRadius: '8px', border: '1px solid var(--border-light)' }}>{lead.notes}</div>
                                    </div>
                                )}
                                {lead.linked_project_id && (
                                    <div style={{ marginTop: '12px', padding: '10px 14px', borderRadius: '8px', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', fontSize: '13px', color: '#10b981', fontWeight: 600 }}>
                                        ✦ Linked to a project in Project Management
                                    </div>
                                )}
                            </div>

                            {/* Add note */}
                            <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--border-light)' }}>
                                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>Add Update / Note</div>
                                <form onSubmit={handleAddNote} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    <textarea
                                        ref={textareaRef}
                                        value={noteText}
                                        onChange={e => setNoteText(e.target.value)}
                                        placeholder="Log a call, meeting, follow-up, or any update..."
                                        onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleAddNote(e as any); }}
                                        style={{ width: '100%', minHeight: '72px', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '13px', resize: 'vertical', fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }}
                                    />
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Ctrl+Enter to submit</span>
                                        <button type="submit" disabled={!noteText.trim() || submittingNote} className="btn btn-primary" style={{ padding: '7px 16px', fontSize: '12px', borderRadius: '8px' }}>
                                            {submittingNote ? 'Saving...' : '+ Log Note'}
                                        </button>
                                    </div>
                                </form>
                            </div>

                            {/* Activity timeline */}
                            <div style={{ padding: '18px 24px' }}>
                                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '14px' }}>
                                    Activity History {activities.length > 0 && <span style={{ marginLeft: '6px', background: 'var(--primary)', color: 'white', borderRadius: '10px', padding: '1px 7px', fontSize: '10px' }}>{activities.length}</span>}
                                </div>
                                {loadingActivities ? (
                                    <div style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center', padding: '20px' }}>Loading history...</div>
                                ) : activities.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '24px 0' }}>
                                        <div style={{ fontSize: '28px', marginBottom: '8px' }}>📝</div>
                                        <div style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>No activity yet</div>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>Log the first note above</div>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                        {activities.map((activity, idx) => {
                                            const isStatusChange = activity.note.startsWith('Status changed:');
                                            const isEdit = activity.note === 'Lead information updated';
                                            const icon = isStatusChange ? '🔄' : isEdit ? '✏️' : '📝';
                                            const iconBg = isStatusChange ? 'rgba(99,102,241,0.1)' : isEdit ? 'rgba(245,158,11,0.1)' : 'rgba(16,185,129,0.1)';
                                            const iconBorder = isStatusChange ? 'rgba(99,102,241,0.3)' : isEdit ? 'rgba(245,158,11,0.3)' : 'rgba(16,185,129,0.3)';
                                            const authorDisplay = activity.author_name && activity.author_name.trim() ? activity.author_name : 'System';
                                            return (
                                                <div key={activity.id} style={{ display: 'flex', gap: '12px' }}>
                                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '28px', flexShrink: 0 }}>
                                                        <div style={{ width: '26px', height: '26px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', flexShrink: 0, background: iconBg, border: `2px solid ${iconBorder}` }}>
                                                            {icon}
                                                        </div>
                                                        {idx < activities.length - 1 && <div style={{ width: '2px', flex: 1, background: 'var(--border-light)', minHeight: '14px', marginTop: '4px' }} />}
                                                    </div>
                                                    <div style={{ flex: 1, paddingBottom: idx < activities.length - 1 ? '14px' : '0', paddingTop: '3px' }}>
                                                        <div style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: '1.5', marginBottom: '3px' }}>{activity.note}</div>
                                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', gap: '6px', alignItems: 'center' }}>
                                                            <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{authorDisplay}</span>
                                                            <span>·</span>
                                                            <span title={new Date(activity.created_at).toLocaleString()}>{timeAgo(activity.created_at)}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </>
                    )}

                    {/* ===== EDIT TAB ===== */}
                    {activeTab === 'edit' && (
                        <form onSubmit={handleSaveEdit} style={{ padding: '18px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {editError && <div style={{ padding: '10px 14px', borderRadius: '8px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: '#ef4444', fontSize: '13px' }}>{editError}</div>}
                            {editSuccess && <div style={{ padding: '10px 14px', borderRadius: '8px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', color: '#10b981', fontSize: '13px', fontWeight: 600 }}>✓ Saved successfully!</div>}

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                <div style={{ gridColumn: '1 / -1' }}>
                                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>Lead Name *</label>
                                    <input required value={editForm.lead_name} onChange={e => setEditForm({ ...editForm, lead_name: e.target.value })}
                                        style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '14px', fontFamily: 'inherit', boxSizing: 'border-box' }} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>Company</label>
                                    <input value={editForm.company_name} onChange={e => setEditForm({ ...editForm, company_name: e.target.value })}
                                        style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '14px', fontFamily: 'inherit', boxSizing: 'border-box' }} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>Expected Value</label>
                                    <input type="number" min="0" step="0.01" value={editForm.expected_value} onChange={e => setEditForm({ ...editForm, expected_value: e.target.value })}
                                        style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '14px', fontFamily: 'inherit', boxSizing: 'border-box' }} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>Email</label>
                                    <input type="email" value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })}
                                        style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '14px', fontFamily: 'inherit', boxSizing: 'border-box' }} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>Phone</label>
                                    <input value={editForm.phone} onChange={e => setEditForm({ ...editForm, phone: e.target.value })}
                                        style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '14px', fontFamily: 'inherit', boxSizing: 'border-box' }} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>Source</label>
                                    <select value={editForm.source} onChange={e => setEditForm({ ...editForm, source: e.target.value })}
                                        style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '14px', fontFamily: 'inherit', boxSizing: 'border-box' }}>
                                        {SOURCE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </div>
                                <div style={{ gridColumn: '1 / -1' }}>
                                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>Notes</label>
                                    <textarea value={editForm.notes} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} rows={4}
                                        style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '14px', fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box' }} />
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '4px' }}>
                                <button type="button" onClick={() => setActiveTab('details')}
                                    style={{ padding: '9px 18px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'transparent', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                                    Cancel
                                </button>
                                <button type="submit" disabled={savingEdit}
                                    style={{ padding: '9px 20px', borderRadius: '8px', border: 'none', background: 'var(--primary)', color: 'white', fontSize: '13px', fontWeight: 700, cursor: savingEdit ? 'not-allowed' : 'pointer', opacity: savingEdit ? 0.7 : 1 }}>
                                    {savingEdit ? 'Saving...' : '💾 Save Changes'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>

            <style>{`
                @keyframes slideInRight {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `}</style>
        </div>,
        document.body
    );
}
