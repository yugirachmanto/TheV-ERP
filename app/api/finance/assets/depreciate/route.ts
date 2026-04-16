import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getCurrentUser } from '@/app/lib/auth-utils';
import { recordAuditLog } from '@/lib/audit';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { asset_id, expense_account_id, accumulated_account_id, period_date } = await request.json();

        if (!asset_id || !expense_account_id || !accumulated_account_id) {
            return NextResponse.json({ error: 'Missing calculation parameters' }, { status: 400 });
        }

        // 1. Fetch Asset
        const { data: asset, error: assetError } = await supabaseAdmin
            .from('fixed_assets')
            .select('*')
            .eq('id', asset_id)
            .single();

        if (assetError) throw assetError;

        // 2. Calculate Depreciation (Straight Line only for now)
        const totalDepreciable = asset.purchase_cost - asset.salvage_value;
        const monthlyExpense = totalDepreciable / (asset.useful_life_years * 12);
        
        const roundedExpense = Math.round(monthlyExpense * 100) / 100;

        // 3. Post to General Ledger (Journal Entry)
        const refNumber = `DEP-${asset.asset_code}-${new Date().toISOString().slice(0, 7)}`;
        
        const { data: entry, error: entryError } = await supabaseAdmin
            .from('journal_entries')
            .insert([{
                organization_id: profile.organization_id,
                reference_number: refNumber,
                date: period_date || new Date().toISOString().split('T')[0],
                description: `Monthly Depreciation: ${asset.asset_name}`,
                status: 'posted',
                created_by: profile.id
            }])
            .select()
            .single();

        if (entryError) throw entryError;

        const lines = [
            {
                entry_id: entry.id,
                account_id: expense_account_id, // e.g. Depreciation Expense
                debit: roundedExpense,
                credit: 0,
                description: `Depreciation for ${asset.asset_name}`
            },
            {
                entry_id: entry.id,
                account_id: accumulated_account_id, // e.g. Accumulated Depreciation
                debit: 0,
                credit: roundedExpense,
                description: `Accumulated Depr. for ${asset.asset_name}`
            }
        ];

        const { error: linesError } = await supabaseAdmin
            .from('journal_lines')
            .insert(lines);

        if (linesError) throw linesError;

        // 4. Update Asset State
        const newAccumulated = (parseFloat(asset.accumulated_depreciation) || 0) + roundedExpense;
        const isFullyDepreciated = newAccumulated >= totalDepreciable;

        const { error: updateError } = await supabaseAdmin
            .from('fixed_assets')
            .update({ 
                accumulated_depreciation: newAccumulated,
                status: isFullyDepreciated ? 'fully_depreciated' : 'active',
                updated_at: new Date().toISOString()
            })
            .eq('id', asset.id);

        if (updateError) throw updateError;

        // 5. Log History
        await supabaseAdmin.from('asset_depreciation_logs').insert([{
            asset_id: asset.id,
            period_date: period_date || new Date().toISOString().split('T')[0],
            amount: roundedExpense,
            journal_entry_id: entry.id
        }]);

        await recordAuditLog(
            profile.id,
            'ASSET_DEPRECIATED',
            'fixed_assets',
            asset.id,
            null,
            { amount: roundedExpense, entry_id: entry.id }
        );

        return NextResponse.json({ 
            message: 'Depreciation applied.', 
            amount: roundedExpense,
            journal_ref: refNumber
        });

    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
