import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getCurrentUser } from '@/app/lib/auth-utils';
import { recordAuditLog } from '@/lib/audit';
import { createNotification } from '@/lib/notifications';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const body = await request.json();
        const { invoice_id, receipt_account_id, ar_account_id } = body;

        if (!invoice_id || !receipt_account_id || !ar_account_id) {
            return NextResponse.json(
                { error: 'Missing required parameters. Need invoice ID and both GL accounts (Cash/Bank and AR).' },
                { status: 400 }
            );
        }

        const { data: invoice, error: invError } = await supabaseAdmin
            .from('ar_invoices')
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

        // Debit Cash/Bank (increase asset), Credit AR (decrease asset)
        const refNumber = `ARREC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        
        const { data: entry, error: entryError } = await supabaseAdmin
            .from('journal_entries')
            .insert([{
                organization_id: profile.organization_id,
                reference_number: refNumber,
                date: new Date().toISOString().split('T')[0],
                description: `Received payment for AR Invoice ${invoice.invoice_number}`,
                created_by: profile.id,
                status: 'posted'
            }])
            .select()
            .single();

        if (entryError) throw entryError;

        const linesToInsert = [
            {
                entry_id: entry.id,
                account_id: receipt_account_id, // Cash or Bank Account (Debit)
                description: `Payment Received for ${invoice.invoice_number}`,
                debit: invoice.amount,
                credit: 0
            },
            {
                entry_id: entry.id,
                account_id: ar_account_id, // AR Account (Credit)
                description: `Clear AR for ${invoice.invoice_number}`,
                debit: 0,
                credit: invoice.amount
            }
        ];

        const { error: linesError } = await supabaseAdmin
            .from('journal_lines')
            .insert(linesToInsert);

        if (linesError) {
            await supabaseAdmin.from('journal_entries').delete().eq('id', entry.id);
            throw linesError;
        }

        const { error: updateError } = await supabaseAdmin
            .from('ar_invoices')
            .update({ status: 'paid', updated_at: new Date().toISOString() })
            .eq('id', invoice_id);

        if (updateError) throw updateError;

        await recordAuditLog(
            profile.id,
            'AR_PAYMENT_RECEIVED',
            'ar_invoices',
            invoice_id,
            { status: 'unpaid' },
            { status: 'paid', journal_reference: refNumber }
        );

        // Notification: payment received
        await createNotification({
            userId: profile.id,
            title: `Payment received: ${invoice.invoice_number}`,
            message: `Amount: ${invoice.amount}`,
            type: 'success',
            module: 'finance',
            actionUrl: '/dashboard/finance/ar',
            organizationId: profile.organization_id,
        });

        return NextResponse.json({ message: 'Payment recorded and journal entry generated.', journal_ref: refNumber }, { status: 200 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
