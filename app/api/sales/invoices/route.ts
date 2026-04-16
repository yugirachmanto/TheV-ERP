import { NextResponse } from 'next/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { getCurrentUser } from '@/app/lib/auth-utils';
import { recordAuditLog } from '@/lib/audit';

const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { so_id } = await request.json();
        if (!so_id) return NextResponse.json({ error: 'Sales Order ID required' }, { status: 400 });

        // 1. Fetch Sales Order with details
        const { data: so, error: soError } = await supabaseAdmin
            .from('sales_orders')
            .select('*')
            .eq('id', so_id)
            .eq('organization_id', profile.organization_id)
            .single();

        if (soError || !so) throw new Error('Sales Order not found');
        if (so.status === 'invoiced') throw new Error('Order already invoiced');

        // 2. Map Financial Accounts
        const { data: coa } = await supabaseAdmin
            .from('gl_accounts')
            .select('id, account_code, account_name')
            .eq('organization_id', profile.organization_id)
            .eq('is_active', true);

        const arAccount = coa?.find(a => a.account_code === '1200' || a.account_name.toLowerCase().includes('receivable'));
        const salesAccount = coa?.find(a => a.account_code === '4000' || a.account_name.toLowerCase().includes('sales') || a.account_name.toLowerCase().includes('revenue'));

        if (!arAccount || !salesAccount) {
            throw new Error('Required GL accounts (AR or Sales Revenue) not found in Chart of Accounts.');
        }

        // 3. Create Automated Journal Entry
        const refNumber = `INV-${Date.now().toString().slice(-6)}`;
        
        // Header
        const { data: journalEntry, error: jeError } = await supabaseAdmin
            .from('journal_entries')
            .insert([{
                organization_id: profile.organization_id,
                reference_number: refNumber,
                description: `Auto-generated from Sales Order ${so.so_number}`,
                status: 'posted'
            }])
            .select()
            .single();

        if (jeError) throw jeError;

        // Lines (Debit AR, Credit Sales)
        const journalLines = [
            {
                entry_id: journalEntry.id,
                account_id: arAccount.id,
                description: `Accounts Receivable - ${so.so_number}`,
                debit: so.total_amount,
                credit: 0
            },
            {
                entry_id: journalEntry.id,
                account_id: salesAccount.id,
                description: `Sales Revenue - ${so.so_number}`,
                debit: 0,
                credit: so.total_amount
            }
        ];

        const { error: linesError } = await supabaseAdmin.from('journal_lines').insert(journalLines);
        if (linesError) throw linesError;

        // 4. Create Sales Invoice Record
        const { data: invoice, error: invError } = await supabaseAdmin
            .from('sales_invoices')
            .insert([{
                organization_id: profile.organization_id,
                so_id: so.id,
                customer_id: so.customer_id,
                invoice_number: refNumber,
                total_amount: so.total_amount,
                status: 'unpaid',
                journal_entry_id: journalEntry.id
            }])
            .select()
            .single();

        if (invError) throw invError;

        // 5. Update SO status
        await supabaseAdmin
            .from('sales_orders')
            .update({ status: 'invoiced' })
            .eq('id', so.id);

        // Audit Log
        await recordAuditLog(
            profile.id,
            'INVOICE_CREATED',
            'sales_invoices',
            invoice.id,
            null,
            { so_number: so.so_number, total_amount: so.total_amount, journal_ref: refNumber }
        );

        return NextResponse.json({ 
            message: 'Invoice generated and posted to ledger', 
            invoice_id: invoice.id,
            journal_ref: refNumber
        }, { status: 201 });

    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
