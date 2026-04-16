import React from 'react';
import { createClient } from '@/lib/supabase/server';

export default async function AssetsReport({ searchParams }: { searchParams: { start_date?: string, end_date?: string } }) {
    const startDate = searchParams?.start_date || 'N/A';
    const endDate = searchParams?.end_date || 'N/A';

    const supabase = await createClient();
    
    let aq = supabase.from('fixed_assets').select('*');
    if (startDate !== 'N/A' && endDate !== 'N/A') {
        const dEnd = new Date(endDate);
        dEnd.setHours(23, 59, 59, 999);
        aq = aq.gte('acquisition_date', new Date(startDate).toISOString())
               .lte('acquisition_date', dEnd.toISOString());
    }
    const { data: assets } = await aq;
    const safeAssets = assets || [];

    return (
        <div style={{ padding: '24px 32px' }}>
            <h2>Asset Depreciation Schedule</h2>
            <p className="text-secondary" style={{ marginBottom: '32px' }}>Fixed assets analysis: <strong>{startDate}</strong> to <strong>{endDate}</strong></p>

            <div className="panel" style={{ padding: '24px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                    <thead>
                        <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                            <th style={{ paddingBottom: '12px' }}>Asset Name</th>
                            <th style={{ paddingBottom: '12px' }}>Acquisition Date</th>
                            <th style={{ paddingBottom: '12px' }}>Acquisition Cost</th>
                            <th style={{ paddingBottom: '12px' }}>Net Book Value (Est)</th>
                            <th style={{ paddingBottom: '12px' }}>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {safeAssets.length > 0 ? safeAssets.map((asset) => {
                            const cost = Number(asset.acquisition_cost || 0);
                            // Simple visual mock for NBV based on live cost data
                            const nbv = asset.status === 'Disposed' ? 0 : cost * 0.85; 
                            
                            return (
                                <tr key={asset.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                                    <td style={{ padding: '16px 0', fontWeight: 500 }}>{asset.asset_name}</td>
                                    <td style={{ padding: '16px 0' }}>{new Date(asset.acquisition_date).toLocaleDateString()}</td>
                                    <td style={{ padding: '16px 0' }}>${cost.toLocaleString()}</td>
                                    <td style={{ padding: '16px 0' }}>${nbv.toLocaleString()}</td>
                                    <td style={{ padding: '16px 0' }}>
                                        <span className="badge" style={{ 
                                            background: asset.status === 'Active' ? 'rgba(78, 203, 154, 0.1)' : 'var(--bg-raised)', 
                                            color: asset.status === 'Active' ? 'var(--accent-green)' : 'currentColor' 
                                        }}>
                                            {asset.status || 'Active'}
                                        </span>
                                    </td>
                                </tr>
                            )
                        }) : (
                            <tr><td colSpan={5} style={{ padding: '16px 0', textAlign: 'center', color: 'var(--text-muted)' }}>No fixed assets recorded in this period.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
