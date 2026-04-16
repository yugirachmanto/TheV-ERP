import { NextResponse } from 'next/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { getCurrentUser } from '@/app/lib/auth-utils';

const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const formData = await request.formData();
        const file = formData.get('file') as File | null;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        const text = await file.text();
        const rows = text.split('\n').filter(row => row.trim() !== '');
        
        if (rows.length < 2) {
            return NextResponse.json({ error: 'CSV file is empty or missing data rows' }, { status: 400 });
        }

        // Simple CSV parser (assuming standard CSV from template)
        const accountsToInsert = [];
        const validTypes = ['Asset', 'Liability', 'Equity', 'Revenue', 'Expense'];
        const validBalances = ['Debit', 'Credit'];

        // Skip header row
        for (let i = 1; i < rows.length; i++) {
            const cols = rows[i].split(',').map(s => s.trim());
            
            // Expected format: Code, Name, Type, Balance, Description
            if (cols.length < 4) continue;

            const [code, name, type, balance, description] = cols;

            // Validation
            if (!code || !name) continue;
            if (!validTypes.includes(type)) continue;
            if (!validBalances.includes(balance)) continue;

            accountsToInsert.push({
                organization_id: profile.organization_id,
                account_code: code,
                account_name: name,
                account_type: type,
                normal_balance: balance,
                description: description || '',
                is_active: true
            });
        }

        if (accountsToInsert.length === 0) {
            return NextResponse.json({ error: 'No valid account data found in CSV' }, { status: 400 });
        }

        // Bulk insert (upsert on account_code + organization_id if unique constraint exists, else just insert)
        // Note: Assuming account_code + organization_id is the unique identifier for COA
        const { data, error } = await supabaseAdmin
            .from('gl_accounts')
            .upsert(accountsToInsert, { 
                onConflict: 'organization_id,account_code' 
            });

        if (error) throw error;

        return NextResponse.json({ 
            message: 'Import successful', 
            count: accountsToInsert.length 
        }, { status: 201 });

    } catch (error: any) {
        console.error('COA Import Error:', error);
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
