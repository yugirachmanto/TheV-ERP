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

        // 1. Fetch GL accounts that are part of "Cash and Bank"
        // We look for Assets that contain 'Cash', 'Bank', or 'Petty' in their name/code/description
        const { data: accounts, error: accountsError } = await supabaseAdmin
            .from('gl_accounts')
            .select('*')
            .eq('organization_id', profile.organization_id)
            .eq('account_type', 'Asset')
            .or('account_name.ilike.%cash%,account_name.ilike.%bank%,account_name.ilike.%deposito%');

        if (accountsError) throw accountsError;

        // 2. Fetch balances for these specific accounts
        const { data: sums, error: sumsError } = await supabaseAdmin
            .from('journal_lines')
            .select('account_id, debit, credit')
            .in('account_id', accounts.map(a => a.id));

        if (sumsError) throw sumsError;

        const balanceMap: Record<string, { debit: number; credit: number }> = {};
        sums.forEach((s: any) => {
            if (!balanceMap[s.account_id]) balanceMap[s.account_id] = { debit: 0, credit: 0 };
            balanceMap[s.account_id].debit += Number(s.debit || 0);
            balanceMap[s.account_id].credit += Number(s.credit || 0);
        });

        const treasuryData = accounts.map((acc: any) => {
            const totals = balanceMap[acc.id] || { debit: 0, credit: 0 };
            return {
                ...acc,
                balance: totals.debit - totals.credit,
                inflow: totals.debit,
                outflow: totals.credit
            };
        });

        // 3. Fetch recent transactions for these accounts specifically
        const { data: recent, error: recentError } = await supabaseAdmin
            .from('journal_lines')
            .select(`
                id,
                debit,
                credit,
                description,
                created_at,
                journal_entries (
                    reference_number,
                    date
                )
            `)
            .in('account_id', accounts.map(a => a.id))
            .order('created_at', { ascending: false })
            .limit(10);

        if (recentError) throw recentError;

        return NextResponse.json({
            accounts: treasuryData,
            recent_activity: recent,
            total_liquidity: treasuryData.reduce((sum, a) => sum + a.balance, 0)
        });

    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
