'use client';

import { useState, useEffect } from 'react';
import { formatDate } from '@/app/lib/settings';

export default function AuditLogsPage() {
    const [logs, setLogs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/audit-logs');
            if (res.ok) {
                const data = await res.json();
                setLogs(data);
            }
        } catch (error) {
            console.error('Failed to fetch audit logs:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, []);

    const getActionColor = (action: string) => {
        if (action.includes('CREATED')) return '#10b981'; // Green
        if (action.includes('EDITED') || action.includes('UPDATED')) return '#3b82f6'; // Blue
        if (action.includes('CANCELLED') || action.includes('DELETED')) return '#ef4444'; // Red
        return '#6b7280'; // Gray
    };

    return (
        <div className="admin-page">
            <header className="dashboard__header">
                <h1>System Audit Logs</h1>
                <p className="text-secondary">Historical record of all critical transactions and configuration changes.</p>
            </header>

            <div className="dashboard__content">
                <div className="panel">
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Timestamp</th>
                                    <th>User</th>
                                    <th>Action</th>
                                    <th>Module</th>
                                    <th>Record ID</th>
                                    <th>Details</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={6} className="text-center py-8 text-secondary">Loading audit trail...</td></tr>
                                ) : logs.length > 0 ? (
                                    logs.map((log) => (
                                        <tr key={log.id}>
                                            <td style={{ whiteSpace: 'nowrap', fontSize: '13px' }}>{formatDate(log.created_at)}</td>
                                            <td style={{ fontWeight: 600 }}>
                                                {log.profiles ? `${log.profiles.first_name || ''} ${log.profiles.last_name || ''}` : 'System'}
                                            </td>
                                            <td>
                                                <span 
                                                    className="badge" 
                                                    style={{ 
                                                        backgroundColor: `${getActionColor(log.action)}20`, 
                                                        color: getActionColor(log.action),
                                                        border: `1px solid ${getActionColor(log.action)}30`,
                                                        fontSize: '11px',
                                                        fontWeight: 700
                                                    }}
                                                >
                                                    {log.action}
                                                </span>
                                            </td>
                                            <td style={{ fontSize: '12px', fontWeight: 500 }}>{log.table_name.toUpperCase()}</td>
                                            <td style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                                                {log.record_id ? log.record_id.substring(0, 8) + '...' : '—'}
                                            </td>
                                            <td>
                                                <div style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '12px' }}>
                                                    {JSON.stringify(log.new_data || log.old_data || {})}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan={6} className="text-center py-8 text-secondary">No audit logs found. Perform actions to generate a trail.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}
