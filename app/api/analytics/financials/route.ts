import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getCurrentUser } from '@/app/lib/auth-utils';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        // 1. Fetch all GL accounts
        const { data: accounts, error: accountsError } = await supabaseAdmin
            .from('gl_accounts')
            .select('*')
            .eq('organization_id', profile.organization_id)
            .eq('is_active', true);

        if (accountsError) throw accountsError;

        // 2. Fetch all journal line sums grouped by account_id
        const { data: sums, error: sumsError } = await supabaseAdmin
            .from('journal_lines')
            .select('account_id, debit, credit')
            .in('account_id', accounts.map(a => a.id));

        if (sumsError) throw sumsError;

        // 3. Aggregate balances in memory
        const balanceMap: Record<string, { debit_total: number; credit_total: number }> = {};
        sums.forEach((line: any) => {
            if (!balanceMap[line.account_id]) {
                balanceMap[line.account_id] = { debit_total: 0, credit_total: 0 };
            }
            balanceMap[line.account_id].debit_total += Number(line.debit || 0);
            balanceMap[line.account_id].credit_total += Number(line.credit || 0);
        });

        // 4. Calculate balances and group by type
        const report = {
            assets: [] as any[],
            liabilities: [] as any[],
            equity: [] as any[],
            revenue: [] as any[],
            expense: [] as any[],
            net_income: 0,
            totals: {
                assets: 0,
                liabilities: 0,
                equity: 0,
                revenue: 0,
                expense: 0
            }
        };

        accounts.forEach((acc: any) => {
            const totals = balanceMap[acc.id] || { debit_total: 0, credit_total: 0 };
            
            let balance = 0;
            if (acc.normal_balance === 'Debit') {
                balance = totals.debit_total - totals.credit_total;
            } else {
                balance = totals.credit_total - totals.debit_total;
            }

            const item = { ...acc, current_balance: balance };

            switch (acc.account_type) {
                case 'Asset': 
                    report.assets.push(item);
                    report.totals.assets += balance;
                    break;
                case 'Liability': 
                    report.liabilities.push(item);
                    report.totals.liabilities += balance;
                    break;
                case 'Equity': 
                    report.equity.push(item);
                    report.totals.equity += balance;
                    break;
                case 'Revenue': 
                    report.revenue.push(item);
                    report.totals.revenue += balance;
                    break;
                case 'Expense': 
                    report.expense.push(item);
                    report.totals.expense += balance;
                    break;
            }
        });

        // Calculate Net Income for P&L
        report.net_income = report.totals.revenue - report.totals.expense;
        
        // Add Net Income to Equity for Balance Sheet purposes
        report.totals.equity += report.net_income;

        return NextResponse.json(report, { status: 200 });
        
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
