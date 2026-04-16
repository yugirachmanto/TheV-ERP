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

        const body = await request.json();
        const { invoice_id, payment_account_id, ap_account_id } = body;

        if (!invoice_id || !payment_account_id || !ap_account_id) {
            return NextResponse.json(
                { error: 'Missing required parameters. Need invoice ID and both GL accounts (Cash/Bank and AP).' },
                { status: 400 }
            );
        }

        // 1. Fetch the Invoice to verify ownership and get the amount
        const { data: invoice, error: invError } = await supabaseAdmin
            .from('vendor_invoices')
            .select('*')
            .eq('id', invoice_id)
            .eq('organization_id', profile.organization_id)
            .single();

        if (invError || !invoice) {
            return NextResponse.json({ error: 'Invoice not found or out of scope' }, { status: 404 });
        }

        if (invoice.status === 'paid') {
            return NextResponse.json({ error: 'Invoice is already paid' }, { status: 400 });
        }

        // 2. Generate Automated Journal Entry
        // AP Payment: Debit Accounts Payable (reducing liability), Credit Cash/Bank (reducing asset)
        const refNumber = `APPAY-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        
        const { data: entry, error: entryError } = await supabaseAdmin
            .from('journal_entries')
            .insert([{
                organization_id: profile.organization_id,
                reference_number: refNumber,
                date: new Date().toISOString().split('T')[0],
                description: `Automated payment for Invoice ${invoice.invoice_number}`,
                created_by: profile.id,
                status: 'posted'
            }])
            .select()
            .single();

        if (entryError) throw entryError;

        const linesToInsert = [
            {
                entry_id: entry.id,
                account_id: ap_account_id, // AP Account
                description: `Settle Invoice ${invoice.invoice_number}`,
                debit: invoice.total_amount,
                credit: 0
            },
            {
                entry_id: entry.id,
                account_id: payment_account_id, // Cash or Bank Account
                description: `Payment for Invoice ${invoice.invoice_number}`,
                debit: 0,
                credit: invoice.total_amount
            }
        ];

        const { error: linesError } = await supabaseAdmin
            .from('journal_lines')
            .insert(linesToInsert);

        if (linesError) {
            await supabaseAdmin.from('journal_entries').delete().eq('id', entry.id);
            throw linesError;
        }

        // 3. Mark the Invoice as Paid
        const { error: updateError } = await supabaseAdmin
            .from('vendor_invoices')
            .update({ status: 'paid', updated_at: new Date().toISOString() })
            .eq('id', invoice_id);

        if (updateError) throw updateError;

        // 4. Audit Log
        await recordAuditLog(
            profile.id,
            'INVOICE_PAID',
            'vendor_invoices',
            invoice_id,
            { status: 'unpaid' },
            { status: 'paid', journal_reference: refNumber }
        );

        return NextResponse.json({ message: 'Payment processed and journal entry generated.', journal_ref: refNumber }, { status: 200 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
