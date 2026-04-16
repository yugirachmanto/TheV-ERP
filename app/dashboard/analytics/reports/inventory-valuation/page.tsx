import React from 'react';
import { createClient } from '@/lib/supabase/server';

export default async function InventoryValuationReport({ searchParams }: { searchParams: { start_date?: string, end_date?: string } }) {
    const startDate = searchParams?.start_date || 'N/A';
    const endDate = searchParams?.end_date || 'N/A';
    
    const supabase = await createClient();

    // 1. Fetch Inventory Items
    let itemsQuery = supabase.from('inventory_items').select('*');
    // If date filters exist, apply them to created_at/updated_at to see changes in period.
    if (startDate !== 'N/A' && endDate !== 'N/A') {
        const dEnd = new Date(endDate);
        dEnd.setHours(23, 59, 59, 999);
        itemsQuery = itemsQuery.gte('created_at', new Date(startDate).toISOString())
                               .lte('created_at', dEnd.toISOString());
    }
    const { data: items } = await itemsQuery;
    const safeItems = items || [];

    let totalValuation = 0;
    const catMap = new Map<string, number>();

    safeItems.forEach(i => {
        const val = Number(i.unit_cost || 0) * Number(i.stock_on_hand || 0);
        totalValuation += val;
        
        const cat = i.item_category || 'Uncategorized';
        catMap.set(cat, (catMap.get(cat) || 0) + val);
    });

    const categoryData = Array.from(catMap.entries()).map(([k, v], i) => ({
        category: k,
        value: v,
        color: i % 3 === 0 ? 'var(--accent-blue)' : i % 3 === 1 ? 'var(--accent-gold)' : 'var(--accent-green)'
    }));

    // 2. Fetch Purchase Orders for spend & vendor logic
    let poQuery = supabase.from('purchase_orders').select('vendor_id, total_amount, vendors(name)');
    if (startDate !== 'N/A' && endDate !== 'N/A') {
        const dEnd = new Date(endDate);
        dEnd.setHours(23, 59, 59, 999);
        poQuery = poQuery.gte('order_date', new Date(startDate).toISOString())
                         .lte('order_date', dEnd.toISOString());
    }
    const { data: pos } = await poQuery;
    const safePos = pos || [];

    let totalSpend = 0;
    const vendorMap = new Map<string, { name: string, count: number, spend: number }>();
    
    safePos.forEach(p => {
        const amt = Number(p.total_amount || 0);
        totalSpend += amt;
        const vendorData = p.vendors as any;
        const vName = vendorData?.name || p.vendor_id || 'Unknown Vendor';
        const vData = vendorMap.get(vName) || { name: vName, count: 0, spend: 0 };
        vData.count += 1;
        vData.spend += amt;
        vendorMap.set(vName, vData);
    });

    const topVendors = Array.from(vendorMap.values()).sort((a,b) => b.spend - a.spend).slice(0, 5);

    const kpis = [
        { label: 'Total Inventory Value', value: `$${totalValuation.toLocaleString()}`, trend: '+0.0%' },
        { label: 'Stock Turnover Ratio', value: safeItems.length > 0 ? (totalSpend > 0 ? (totalSpend / totalValuation).toFixed(1) : '0.0') : '0', trend: '0' },
        { label: 'Purchasing Spend', value: `$${totalSpend.toLocaleString()}`, trend: '0' },
        { label: 'Total POs', value: safePos.length.toString(), trend: '0' },
    ];

    const maxVal = Math.max(...categoryData.map(d => d.value), 1);

    return (
        <div style={{ padding: '24px 32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <div>
                    <h2>Inventory Valuation & Spend</h2>
                    <p className="text-secondary">Comprehensive stock analysis for period: <strong>{startDate}</strong> to <strong>{endDate}</strong></p>
                </div>
                <div>
                    <button className="btn btn-primary" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                        Export Report
                    </button>
                </div>
            </div>

            {/* KPIs */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '32px' }}>
                {kpis.map((kpi, i) => (
                    <div key={i} className="panel" style={{ padding: '20px' }}>
                        <h3 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>{kpi.label}</h3>
                        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '24px', fontWeight: 600 }}>{kpi.value}</span>
                            <span style={{ 
                                fontSize: '12px', 
                                color: kpi.trend.startsWith('+') ? 'var(--accent-green)' : 'var(--danger)',
                                background: kpi.trend.startsWith('+') ? 'rgba(78, 203, 154, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                                padding: '4px 8px',
                                borderRadius: '4px',
                                fontWeight: 600
                            }}>
                                {kpi.trend}
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                {/* CSS Bar Chart */}
                <div className="panel" style={{ padding: '24px' }}>
                    <h3 style={{ marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>Valuation by Asset Class</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        {categoryData.map((d, i) => {
                            const pct = (d.value / maxVal) * 100;
                            return (
                                <div key={i}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '13px' }}>
                                        <span style={{ fontWeight: 500 }}>{d.category}</span>
                                        <span style={{ color: 'var(--text-secondary)' }}>${(d.value / 1000).toFixed(0)}k</span>
                                    </div>
                                    <div style={{ height: '10px', background: 'var(--bg-raised)', borderRadius: '5px', overflow: 'hidden' }}>
                                        <div style={{ 
                                            height: '100%', 
                                            width: `${pct}%`, 
                                            background: d.color,
                                            borderRadius: '5px',
                                            transition: 'width 1s ease-out' 
                                        }}></div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Top Spend Vendors List */}
                <div className="panel" style={{ padding: '24px' }}>
                    <h3 style={{ marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>Top Supplier Spend</h3>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                        <thead>
                            <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)' }}>
                                <th style={{ textAlign: 'left', paddingBottom: '12px' }}>Supplier</th>
                                <th style={{ textAlign: 'right', paddingBottom: '12px' }}>PO Count</th>
                                <th style={{ textAlign: 'right', paddingBottom: '12px' }}>Total Spend</th>
                            </tr>
                        </thead>
                        <tbody>
                            {topVendors.length > 0 ? topVendors.map((v, i) => (
                                <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                    <td style={{ padding: '16px 0', fontWeight: 500 }}>{v.name}</td>
                                    <td style={{ padding: '16px 0', textAlign: 'right', color: 'var(--text-secondary)' }}>{v.count}</td>
                                    <td style={{ padding: '16px 0', textAlign: 'right' }}>${v.spend.toLocaleString()}</td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={3} style={{ padding: '16px 0', textAlign: 'center', color: 'var(--text-muted)' }}>No procurements in this period</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
