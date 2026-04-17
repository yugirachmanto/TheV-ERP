'use client';

import React, { useState, useEffect } from 'react';
import { formatDate } from '@/app/lib/settings';

export interface Ticket {
    id: string;
    subject: string;
    customer_name: string | null;
    customer_contact: string | null;
    category: string;
    priority: string;
    status: string;
    notes: string | null;
    created_at: string;
    updated_at: string;
}

interface TicketDetailModalProps {
    ticket: Ticket;
    onClose: () => void;
    onStatusOrPriorityChange: (id: string, updates: Partial<Ticket>) => void;
    onTicketUpdated: () => void;
}

const PRIORITY_CONFIG: Record<string, { color: string; label: string }> = {
    low: { color: '#10b981', label: 'Low' },
    medium: { color: '#f59e0b', label: 'Medium' },
    high: { color: '#ef4444', label: 'High' },
    urgent: { color: '#dc2626', label: 'Urgent' },
};

const STATUS_CONFIG: Record<string, { bg: string; color: string; label: string }> = {
    new: { bg: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', label: 'New' },
    open: { bg: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', label: 'Open' },
    in_progress: { bg: 'rgba(139, 92, 246, 0.15)', color: '#8b5cf6', label: 'In Progress' },
    resolved: { bg: 'rgba(16, 185, 129, 0.15)', color: '#10b981', label: 'Resolved' },
    closed: { bg: 'rgba(107, 114, 128, 0.15)', color: '#6b7280', label: 'Closed' },
};

export default function TicketDetailModal({ ticket, onClose, onStatusOrPriorityChange, onTicketUpdated }: TicketDetailModalProps) {
    const [notes, setNotes] = useState(ticket.notes || '');
    const [isSaving, setIsSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');

    // Reset notes when ticket changes
    useEffect(() => {
        setNotes(ticket.notes || '');
        setSaveStatus('idle');
    }, [ticket]);

    const handleSaveDetails = async () => {
        setIsSaving(true);
        setSaveStatus('saving');
        try {
            const res = await fetch('/api/sales/service/tickets', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: ticket.id,
                    notes,
                }),
            });
            if (!res.ok) throw new Error('Failed to update ticket');
            
            setSaveStatus('success');
            onTicketUpdated();
            
            setTimeout(() => setSaveStatus('idle'), 2000);
        } catch (error) {
            console.error(error);
            setSaveStatus('error');
        } finally {
            setIsSaving(false);
        }
    };

    const handleInlineChange = (field: 'status' | 'priority', value: string) => {
        onStatusOrPriorityChange(ticket.id, { [field]: value });
    };

    const st = STATUS_CONFIG[ticket.status] || { bg: '#f3f4f6', color: '#374151', label: ticket.status };

    return (
        <div style={{
            position: 'fixed', top: 0, right: 0, bottom: 0, width: '450px',
            background: 'var(--bg-main)', borderLeft: '1px solid var(--border-color)',
            boxShadow: '-10px 0 30px rgba(0,0,0,0.2)', zIndex: 1000,
            display: 'flex', flexDirection: 'column',
            animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
        }}>
            {/* Header */}
            <div style={{ padding: '24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                        Ticket Details
                    </div>
                    <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                        {ticket.subject}
                    </h2>
                </div>
                <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '24px', padding: '0 4px', lineHeight: 1 }}>
                    &times;
                </button>
            </div>

            {/* Content */}
            <div style={{ padding: '24px', flex: 1, overflowY: 'auto' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
                    <div style={{ flex: '1 1 45%' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 600, textTransform: 'uppercase' }}>Customer / Company</div>
                        <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>{ticket.customer_name || '—'}</div>
                    </div>
                    <div style={{ flex: '1 1 45%' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 600, textTransform: 'uppercase' }}>Contact Info</div>
                        <div style={{ fontWeight: 500, fontSize: '14px', color: 'var(--text-primary)' }}>{ticket.customer_contact || '—'}</div>
                    </div>
                    <div style={{ flex: '1 1 45%' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 600, textTransform: 'uppercase' }}>Category</div>
                        <div style={{ fontWeight: 500, fontSize: '14px', color: 'var(--text-primary)' }}>{ticket.category}</div>
                    </div>
                    <div style={{ flex: '1 1 45%' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 600, textTransform: 'uppercase' }}>Last Updated</div>
                        <div style={{ fontWeight: 500, fontSize: '13px', color: 'var(--text-secondary)' }}>{formatDate(ticket.updated_at)}</div>
                    </div>
                </div>

                <div style={{ padding: '16px', borderRadius: '12px', background: 'var(--bg-surface)', border: '1px solid var(--border-light)', marginBottom: '24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                     <div>
                         <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase' }}>Status</label>
                         <select
                             value={ticket.status}
                             onChange={(e) => handleInlineChange('status', e.target.value)}
                             style={{
                                 width: '100%', padding: '8px 12px', borderRadius: '8px',
                                 border: '1px solid var(--border-color)', background: 'var(--bg-main)',
                                 color: 'var(--text-primary)', fontSize: '13px', fontWeight: 600,
                                 cursor: 'pointer'
                             }}
                         >
                             <option value="new">New</option>
                             <option value="open">Open</option>
                             <option value="in_progress">In Progress</option>
                             <option value="resolved">Resolved</option>
                             <option value="closed">Closed</option>
                         </select>
                     </div>
                     <div>
                         <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase' }}>Priority</label>
                         <select
                             value={ticket.priority}
                             onChange={(e) => handleInlineChange('priority', e.target.value)}
                             style={{
                                 width: '100%', padding: '8px 12px', borderRadius: '8px',
                                 border: '1px solid var(--border-color)', background: 'var(--bg-main)',
                                 color: PRIORITY_CONFIG[ticket.priority]?.color || 'var(--text-primary)', fontSize: '13px', fontWeight: 700,
                                 cursor: 'pointer'
                             }}
                         >
                             <option value="low">Low</option>
                             <option value="medium">Medium</option>
                             <option value="high">High</option>
                             <option value="urgent">Urgent</option>
                         </select>
                     </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                    <label style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Internal Case Notes</label>
                    <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Log investigation details, resolutions, or internal comments here..."
                        style={{
                            width: '100%', minHeight: '200px', flex: 1,
                            padding: '12px', borderRadius: '10px',
                            border: '1px solid var(--border-color)',
                            background: 'var(--bg-surface)',
                            color: 'var(--text-primary)',
                            fontSize: '14px', lineHeight: 1.5,
                            resize: 'none', fontFamily: 'inherit'
                        }}
                    />
                </div>
            </div>

            {/* Footer */}
            <div style={{ padding: '20px 24px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '16px', background: 'var(--bg-surface)' }}>
                {saveStatus === 'success' && <span style={{ fontSize: '13px', color: '#10b981', fontWeight: 600 }}>✓ Notes saved</span>}
                {saveStatus === 'error' && <span style={{ fontSize: '13px', color: '#ef4444', fontWeight: 600 }}>Failed to save</span>}
                
                <button 
                    onClick={handleSaveDetails}
                    disabled={isSaving || notes === (ticket.notes || '')}
                    className="btn btn-primary"
                    style={{ padding: '8px 24px', borderRadius: '8px', fontWeight: 600 }}
                >
                    {isSaving ? 'Saving...' : 'Save Notes'}
                </button>
            </div>
            <style dangerouslySetInnerHTML={{__html: `
                @keyframes slideInRight {
                    from { transform: translateX(100%); }
                    to { transform: translateX(0); }
                }
            `}} />
        </div>
    );
}
