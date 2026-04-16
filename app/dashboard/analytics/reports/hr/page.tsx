import React from 'react';
import { createClient } from '@/lib/supabase/server';

export default async function HRReport({ searchParams }: { searchParams: { start_date?: string, end_date?: string } }) {
    const startDate = searchParams?.start_date || 'N/A';
    const endDate = searchParams?.end_date || 'N/A';

    const supabase = await createClient();
    
    // Fetch all employees or filtered
    let hrQuery = supabase.from('hr_employees').select('*');
    /* Note: For HR Headcount, we often want the current snapshot, 
       but if we are filtering, we might look at hire_date / termination_date. 
       Let's use created_at for "New Hires" calculation and all data for total headcount */
    const { data: employees } = await hrQuery;
    const safeEmployees = employees || [];

    let totalHeadcount = 0;
    let newHires = 0;
    let totalPayroll = 0;
    const deptMap = new Map<string, number>();

    const start = startDate !== 'N/A' ? new Date(startDate).getTime() : 0;
    const end = endDate !== 'N/A' ? new Date(endDate).getTime() : Infinity;

    safeEmployees.forEach((e) => {
        // active employee check
        if (e.status === 'Active' || !e.status) {
            totalHeadcount++;
            totalPayroll += Number(e.salary || 0);
            
            const dept = e.department || 'Unassigned';
            deptMap.set(dept, (deptMap.get(dept) || 0) + 1);
        }

        const hireDate = new Date(e.created_at).getTime();
        if (hireDate >= start && hireDate <= end) {
            newHires++;
        }
    });

    const depts = Array.from(deptMap.entries())
        .sort((a,b) => b[1] - a[1])
        .map(([dept, count]) => ({
            dept,
            count,
            pct: totalHeadcount > 0 ? ((count / totalHeadcount) * 100).toFixed(1) + '%' : '0%'
        }));

    return (
        <div style={{ padding: '24px 32px' }}>
            <h2>Headcount & Payroll</h2>
            <p className="text-secondary" style={{ marginBottom: '32px' }}>HR Metrics for period: <strong>{startDate}</strong> to <strong>{endDate}</strong></p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '32px' }}>
                <div className="panel" style={{ padding: '20px' }}>
                    <h3 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Total Headcount</h3>
                    <div style={{ fontSize: '24px', fontWeight: 600 }}>{totalHeadcount}</div>
                </div>
                <div className="panel" style={{ padding: '20px' }}>
                    <h3 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>New Hires (in period)</h3>
                    <div style={{ fontSize: '24px', fontWeight: 600, color: 'var(--accent-green)' }}>+{newHires}</div>
                </div>
                <div className="panel" style={{ padding: '20px' }}>
                    <h3 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Attrition Rate</h3>
                    <div style={{ fontSize: '24px', fontWeight: 600, color: 'var(--danger)' }}>0.0%</div>
                </div>
                <div className="panel" style={{ padding: '20px' }}>
                    <h3 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Annual Payroll Run Rate</h3>
                    <div style={{ fontSize: '24px', fontWeight: 600 }}>${totalPayroll.toLocaleString()}</div>
                </div>
            </div>
            
            <div className="panel" style={{ padding: '24px' }}>
                <h3 style={{ marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>Department Allocation</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {depts.length > 0 ? depts.map((row, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border-light)', paddingBottom: '8px' }}>
                            <span style={{ textTransform: 'capitalize' }}>{row.dept}</span>
                            <span style={{ fontWeight: 600 }}>{row.count} employees ({row.pct})</span>
                        </div>
                    )) : (
                        <div style={{ color: 'var(--text-muted)' }}>No departments defined.</div>
                    )}
                </div>
            </div>
        </div>
    );
}
