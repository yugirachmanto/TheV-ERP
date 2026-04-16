import React from 'react';
import { createClient } from '@/lib/supabase/server';

export default async function SystemAuditReport({ searchParams }: { searchParams: { start_date?: string, end_date?: string } }) {
    const startDate = searchParams?.start_date || 'N/A';
    const endDate = searchParams?.end_date || 'N/A';

    const supabase = await createClient();
    
    let pf = supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(25);
    if (startDate !== 'N/A' && endDate !== 'N/A') {
        const dEnd = new Date(endDate);
        dEnd.setHours(23, 59, 59, 999);
        pf = pf.gte('created_at', new Date(startDate).toISOString())
               .lte('created_at', dEnd.toISOString());
    }
    const { data: logs } = await pf;
    const safeLogs = logs || [];

    return (
        <div style={{ padding: '24px 32px' }}>
            <h2>System Activity Log</h2>
            <p className="text-secondary" style={{ marginBottom: '32px' }}>Security & Audit trail for period: <strong>{startDate}</strong> to <strong>{endDate}</strong></p>

            <div className="panel" style={{ padding: '24px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                    <thead>
                        <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                            <th style={{ paddingBottom: '12px' }}>Timestamp</th>
                            <th style={{ paddingBottom: '12px' }}>User</th>
                            <th style={{ paddingBottom: '12px' }}>Action</th>
                            <th style={{ paddingBottom: '12px' }}>Resource</th>
                            <th style={{ paddingBottom: '12px' }}>Event Source</th>
                        </tr>
                    </thead>
                    <tbody>
                        {safeLogs.length > 0 ? safeLogs.map((log) => (
                            <tr key={log.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                                <td style={{ padding: '16px 0', color: 'var(--text-secondary)' }}>
                                    {new Date(log.created_at).toLocaleString()}
                                </td>
                                <td style={{ padding: '16px 0', fontWeight: 500 }}>
                                    {log.first_name || 'System User'} {log.last_name || ''} ({log.role || 'user'})
                                </td>
                                <td style={{ padding: '16px 0', color: 'var(--accent-green)' }}>PROFILE_CREATION</td>
                                <td style={{ padding: '16px 0' }}>profiles/{log.id.slice(0, 8)}</td>
                                <td style={{ padding: '16px 0', color: 'var(--text-muted)', fontFamily: 'monospace' }}>auth.registration</td>
                            </tr>
                        )) : (
                            <tr><td colSpan={5} style={{ padding: '16px 0', textAlign: 'center', color: 'var(--text-muted)' }}>No audit trails recorded in this period.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
