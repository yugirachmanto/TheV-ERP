import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getCurrentUser } from '@/app/lib/auth-utils';
import { recordAuditLog } from '@/lib/audit';
import { createNotification } from '@/lib/notifications';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { data: entries, error } = await supabaseAdmin
            .from('journal_entries')
            .select(`
                *,
                journal_lines (
                    id,
                    debit,
                    credit,
                    description,
                    gl_accounts (
                        account_code,
                        account_name,
                        account_type
                    )
                ),
                profiles (
                    first_name,
                    last_name
                )
            `)
            .eq('organization_id', profile.organization_id)
            .order('created_at', { ascending: false });

        if (error) throw error;

        return NextResponse.json(entries, { status: 200 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const body = await request.json();
        const { date, description, reference_number, lines } = body;

        if (!date || !lines || !Array.isArray(lines) || lines.length < 2) {
            return NextResponse.json(
                { error: 'Invalid journal entry data. Must include date and at least 2 lines.' },
                { status: 400 }
            );
        }

        // Validate Double Entry Accounting rule
        let totalDebit = 0;
        let totalCredit = 0;
        for (const line of lines) {
            totalDebit += Number(line.debit || 0);
            totalCredit += Number(line.credit || 0);
        }

        // Use a small epsilon for floating point comparison if necessary, but typically toFixed(2) is safer
        if (totalDebit.toFixed(2) !== totalCredit.toFixed(2)) {
            return NextResponse.json(
                { error: `Journal unbalanced. Total Debits (${totalDebit}) must equal Total Credits (${totalCredit}).` },
                { status: 400 }
            );
        }

        const refNumber = reference_number || `JE-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

        // 1. Create Journal Entry Header
        const { data: entry, error: entryError } = await supabaseAdmin
            .from('journal_entries')
            .insert([{
                organization_id: profile.organization_id,
                reference_number: refNumber,
                date,
                description,
                created_by: profile.id,
                status: 'posted'
            }])
            .select()
            .single();

        if (entryError) throw entryError;

        // 2. Format and Insert Lines
        const linesToInsert = lines.map((line: any) => ({
            entry_id: entry.id,
            account_id: line.account_id,
            description: line.description || '',
            debit: line.debit || 0,
            credit: line.credit || 0
        }));

        const { error: linesError } = await supabaseAdmin
            .from('journal_lines')
            .insert(linesToInsert);

        if (linesError) {
            // Pseudo-rollback
            await supabaseAdmin.from('journal_entries').delete().eq('id', entry.id);
            throw linesError;
        }

        // Audit Logging
        await recordAuditLog(
            profile.id,
            'JOURNAL_ENTRY_POSTED',
            'journal_entries',
            entry.id,
            null,
            { reference: refNumber, total_amount: totalDebit }
        );

        // Notification: journal entry posted
        await createNotification({
            userId: profile.id,
            title: `Journal ${refNumber} posted`,
            message: `Amount: ${totalDebit.toFixed(2)} | ${lines.length} lines`,
            type: 'success',
            module: 'finance',
            actionUrl: '/dashboard/finance/gl',
            organizationId: profile.organization_id,
        });

        return NextResponse.json({ message: 'Journal entry posted successfully', id: entry.id }, { status: 201 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
