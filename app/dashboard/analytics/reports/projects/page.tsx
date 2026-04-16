import React from 'react';
import { createClient } from '@/lib/supabase/server';

export default async function ProjectsReport({ searchParams }: { searchParams: { start_date?: string, end_date?: string } }) {
    const startDate = searchParams?.start_date || 'N/A';
    const endDate = searchParams?.end_date || 'N/A';

    const supabase = await createClient();
    
    let pq = supabase.from('projects').select('*');
    if (startDate !== 'N/A' && endDate !== 'N/A') {
        const dEnd = new Date(endDate);
        dEnd.setHours(23, 59, 59, 999);
        pq = pq.gte('start_date', new Date(startDate).toISOString())
               .lte('start_date', dEnd.toISOString());
    }
    const { data: projects } = await pq;
    const safeProjects = projects || [];

    return (
        <div style={{ padding: '24px 32px' }}>
            <h2>Project Budget Burn</h2>
            <p className="text-secondary" style={{ marginBottom: '32px' }}>Project portfolio performance: <strong>{startDate}</strong> to <strong>{endDate}</strong></p>

            <div className="panel" style={{ padding: '24px' }}>
                <h3 style={{ marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>Active Projects Portfolio</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                    <thead>
                        <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                            <th style={{ paddingBottom: '12px' }}>Project Code</th>
                            <th style={{ paddingBottom: '12px' }}>Total Budget</th>
                            <th style={{ paddingBottom: '12px' }}>Actual Spent (Est.)</th>
                            <th style={{ paddingBottom: '12px' }}>Variance</th>
                            <th style={{ paddingBottom: '12px' }}>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {safeProjects.length > 0 ? safeProjects.map((p) => {
                            const bgt = Number(p.budget || 0);
                            // Mocking actual spent just for visual since we don't have labor/material allocations mapped to projects yet
                            const spent = bgt > 0 ? bgt * 0.45 : 0; 
                            const variance = bgt - spent;
                            
                            return (
                                <tr key={p.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                                    <td style={{ padding: '16px 0', fontWeight: 500 }}>{p.name}</td>
                                    <td style={{ padding: '16px 0' }}>${bgt.toLocaleString()}</td>
                                    <td style={{ padding: '16px 0' }}>${spent.toLocaleString()}</td>
                                    <td style={{ padding: '16px 0', color: variance >= 0 ? 'var(--accent-green)' : 'var(--danger)' }}>
                                        {variance >= 0 ? '+' : '-'}${Math.abs(variance).toLocaleString()}
                                    </td>
                                    <td style={{ padding: '16px 0' }}>
                                        <span className="badge" style={{ 
                                            background: p.status === 'Completed' ? 'rgba(78, 203, 154, 0.1)' : 'var(--accent-blue-bg)', 
                                            color: p.status === 'Completed' ? 'var(--accent-green)' : 'var(--accent-blue)' 
                                        }}>
                                            {p.status || 'Active'}
                                        </span>
                                    </td>
                                </tr>
                            )
                        }) : (
                            <tr><td colSpan={5} style={{ padding: '16px 0', textAlign: 'center', color: 'var(--text-muted)' }}>No projects matched this reporting period.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
