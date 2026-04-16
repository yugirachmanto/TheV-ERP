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

        // 1. Fetch all GL accounts for the organization
        const { data: accounts, error: accountsError } = await supabaseAdmin
            .from('gl_accounts')
            .select('*')
            .eq('organization_id', profile.organization_id)
            .eq('is_active', true);

        if (accountsError) throw accountsError;

        // 2. Fetch all journal line sums grouped by account_id
        // In a real-world scenario with millions of lines, you'd use a database view or materialized view.
        // For now, we perform the aggregation.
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

        // 4. Combine into final summary
        const summary = accounts.map((acc: any) => {
            const totals = balanceMap[acc.id] || { debit_total: 0, credit_total: 0 };
            
            // Calculate actual balance based on account type
            // Normal Debit (Assets, Expenses): Balance = Debit - Credit
            // Normal Credit (Liabilities, Equity, Revenue): Balance = Credit - Debit
            let balance = 0;
            if (acc.normal_balance === 'debit') {
                balance = totals.debit_total - totals.credit_total;
            } else {
                balance = totals.credit_total - totals.debit_total;
            }

            return {
                ...acc,
                ...totals,
                current_balance: balance
            };
        });

        // Calculate top-level totals
        const totalAssets = summary.filter(a => a.account_type === 'Asset').reduce((sum, a) => sum + a.current_balance, 0);
        const totalLiabilities = summary.filter(a => a.account_type === 'Liability').reduce((sum, a) => sum + a.current_balance, 0);
        const totalEquity = summary.filter(a => a.account_type === 'Equity').reduce((sum, a) => sum + a.current_balance, 0);

        return NextResponse.json({
            accounts: summary,
            totals: {
                assets: totalAssets,
                liabilities: totalLiabilities,
                equity: totalEquity,
                is_balanced: (summary.reduce((s, a) => s + a.debit_total, 0).toFixed(2) === summary.reduce((s, a) => s + a.credit_total, 0).toFixed(2))
            }
        }, { status: 200 });
        
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
