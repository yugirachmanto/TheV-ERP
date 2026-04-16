import React from 'react';
import { createClient } from '@/lib/supabase/server';

export default async function SalesReport({ searchParams }: { searchParams: { start_date?: string, end_date?: string } }) {
    const startDate = searchParams?.start_date || 'N/A';
    const endDate = searchParams?.end_date || 'N/A';

    const supabase = await createClient();
    
    let sq = supabase.from('sales_orders').select('*');
    if (startDate !== 'N/A' && endDate !== 'N/A') {
        const dEnd = new Date(endDate);
        dEnd.setHours(23, 59, 59, 999);
        sq = sq.gte('order_date', new Date(startDate).toISOString())
               .lte('order_date', dEnd.toISOString());
    }
    const { data: sales } = await sq;
    const safeSales = sales || [];

    let totalRev = 0;
    let won = 0;
    const stagesMap = new Map<string, { count: number, value: number }>();

    safeSales.forEach(s => {
        const amt = Number(s.total_amount || 0);
        const status = s.status || 'Lead';
        
        if (status.toLowerCase().includes('won') || status.toLowerCase().includes('completed') || status.toLowerCase().includes('approved')) {
            won++;
            totalRev += amt;
        }

        const current = stagesMap.get(status) || { count: 0, value: 0 };
        stagesMap.set(status, { count: current.count + 1, value: current.value + amt });
    });

    const winRate = safeSales.length > 0 ? ((won / safeSales.length) * 100).toFixed(1) : '0';
    const avgDeal = won > 0 ? (totalRev / won).toFixed(0) : '0';
    
    const kpis = [
        { label: 'Total Realized Revenue', value: `$${totalRev.toLocaleString()}`, trend: '+0%' },
        { label: 'New Deals Won', value: `${won}`, trend: '0' },
        { label: 'Win Rate', value: `${winRate}%`, trend: '+0%' },
        { label: 'Avg Deal Size', value: `$${Number(avgDeal).toLocaleString()}`, trend: '+0%' },
    ];

    const pipelineStages = Array.from(stagesMap.entries()).map(([k,v]) => ({ stage: k, count: v.count, value: v.value }));
    // Provide a fallback if empty
    if (pipelineStages.length === 0) {
        pipelineStages.push({ stage: 'No Data', count: 0, value: 0 });
    }
    const maxPipeVal = Math.max(...pipelineStages.map(s => s.value), 1);

    return (
        <div style={{ padding: '24px 32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <div>
                    <h2>Revenue Pipeline Summary</h2>
                    <p className="text-secondary">Sales performance for period: <strong>{startDate}</strong> to <strong>{endDate}</strong></p>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '32px' }}>
                {kpis.map((kpi, i) => (
                    <div key={i} className="panel" style={{ padding: '20px' }}>
                        <h3 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>{kpi.label}</h3>
                        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '24px', fontWeight: 600 }}>{kpi.value}</span>
                            <span style={{ 
                                fontSize: '12px', 
                                color: 'var(--text-muted)',
                                background: 'transparent',
                                padding: '4px 8px', borderRadius: '4px', fontWeight: 600
                            }}>
                                {kpi.trend}
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            <div className="panel" style={{ padding: '24px' }}>
                <h3 style={{ marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>Pipeline Analysis</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {pipelineStages.map((stage, i) => {
                        const width = Math.max(15, (stage.value / maxPipeVal) * 100);
                        return (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
                                <div style={{ width: '150px', textAlign: 'right', fontWeight: 500, fontSize: '14px', textTransform: 'capitalize' }}>{stage.stage}</div>
                                <div style={{ flex: 1, height: '32px', background: 'var(--bg-raised)', display: 'flex', alignItems: 'center' }}>
                                    <div style={{ 
                                        height: '100%', 
                                        width: `${width}%`, 
                                        background: i === pipelineStages.length - 1 ? 'var(--accent-green)' : 'var(--primary)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: '12px',
                                        color: '#fff', fontSize: '12px', fontWeight: 600
                                    }}>
                                        ${(stage.value / 1000).toFixed(0)}k
                                    </div>
                                </div>
                                <div style={{ width: '50px', fontSize: '14px', color: 'var(--text-secondary)' }}>{stage.count} {stage.count === 1 ? 'deal' : 'deals'}</div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
