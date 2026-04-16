import React from 'react';
import { createClient } from '@/lib/supabase/server';

export default async function PurchaseOrdersReport({ searchParams }: { searchParams: { start_date?: string, end_date?: string } }) {
    const startDate = searchParams?.start_date || 'N/A';
    const endDate = searchParams?.end_date || 'N/A';

    const supabase = await createClient();
    
    let poQuery = supabase.from('purchase_orders').select('*, vendors(name)');
    if (startDate !== 'N/A' && endDate !== 'N/A') {
        const dEnd = new Date(endDate);
        dEnd.setHours(23, 59, 59, 999);
        poQuery = poQuery.gte('order_date', new Date(startDate).toISOString())
                         .lte('order_date', dEnd.toISOString());
    }
    const { data: pos } = await poQuery;
    const safePos = pos || [];

    return (
        <div style={{ padding: '24px 32px' }}>
            <h2>Purchase Order Trends</h2>
            <p className="text-secondary" style={{ marginBottom: '32px' }}>Procurement analysis: <strong>{startDate}</strong> to <strong>{endDate}</strong></p>

            <div className="panel" style={{ padding: '24px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                    <thead>
                        <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                            <th style={{ paddingBottom: '12px' }}>PO Number</th>
                            <th style={{ paddingBottom: '12px' }}>Date</th>
                            <th style={{ paddingBottom: '12px' }}>Vendor</th>
                            <th style={{ paddingBottom: '12px' }}>Status</th>
                            <th style={{ paddingBottom: '12px', textAlign: 'right' }}>Total Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {safePos.length > 0 ? safePos.map((po, i) => {
                            const vendorData = po.vendors as any;
                            return (
                                <tr key={po.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                                    <td style={{ padding: '16px 0', fontWeight: 500 }}>{po.po_number || po.id.slice(0, 8)}</td>
                                    <td style={{ padding: '16px 0' }}>{new Date(po.order_date).toLocaleDateString()}</td>
                                    <td style={{ padding: '16px 0' }}>{vendorData?.name || po.vendor_id}</td>
                                    <td style={{ padding: '16px 0' }}>
                                    <span className="badge" style={{ 
                                        background: po.status === 'approved' ? 'rgba(78, 203, 154, 0.1)' : 'var(--bg-raised)', 
                                        color: po.status === 'approved' ? 'var(--accent-green)' : 'currentColor' 
                                    }}>
                                        {po.status || 'draft'}
                                    </span>
                                </td>
                                <td style={{ padding: '16px 0', textAlign: 'right', fontWeight: 600 }}>${Number(po.total_amount || 0).toLocaleString()}</td>
                            </tr>
                        );
                        }) : (
                            <tr><td colSpan={5} style={{ padding: '16px 0', textAlign: 'center', color: 'var(--text-muted)' }}>No records found.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
