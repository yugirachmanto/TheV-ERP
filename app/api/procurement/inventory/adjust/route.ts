import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const DB_FILE = path.join(process.cwd(), 'tmp', 'local_transactions.json');

// Helper to get local DB
function getLocalTransactions() {
    try {
        if (fs.existsSync(DB_FILE)) {
            const data = fs.readFileSync(DB_FILE, 'utf8');
            return JSON.parse(data);
        }
    } catch (e) {
        console.error('Failed to read local DB', e);
    }
    return [];
}

// Helper to save local DB
function saveLocalTransaction(transaction: any) {
    try {
        const transactions = getLocalTransactions();
        transactions.push({
            ...transaction,
            id: Math.random().toString(36).substring(7),
            created_at: new Date().toISOString()
        });
        
        // Ensure tmp dir exists
        const tmpDir = path.join(process.cwd(), 'tmp');
        if (!fs.existsSync(tmpDir)) {
            fs.mkdirSync(tmpDir);
        }

        fs.writeFileSync(DB_FILE, JSON.stringify(transactions, null, 2));
    } catch (e) {
        console.error('Failed to save local DB', e);
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { item_id, qty_diff, reason } = body;

        if (!item_id || qty_diff === undefined) {
            return NextResponse.json(
                { error: 'item_id and qty_diff are required' },
                { status: 400 }
            );
        }

        // 1. Get current stock
        const { data: item, error: fetchError } = await supabaseAdmin
            .from('inventory_items')
            .select('stock_on_hand, item_name')
            .eq('id', item_id)
            .single();

        if (fetchError || !item) {
            return NextResponse.json(
                { error: 'Item not found' },
                { status: 404 }
            );
        }

        // 2. Calculate new stock
        const currentStock = Number(item.stock_on_hand) || 0;
        const newStock = currentStock + Number(qty_diff);

        if (newStock < 0) {
            return NextResponse.json(
                { error: 'Cannot reduce stock below 0' },
                { status: 400 }
            );
        }

        // 3. Update stock in Supabase
        const { error: updateError } = await supabaseAdmin
            .from('inventory_items')
            .update({ 
                stock_on_hand: newStock,
                updated_at: new Date().toISOString()
            })
            .eq('id', item_id);

        if (updateError) {
            throw updateError;
        }

        // 4. Log transaction
        const transactionType = Number(qty_diff) > 0 ? 'receipt' : 'adjustment';
        saveLocalTransaction({
            item_id,
            item_name: item.item_name,
            transaction_type: transactionType,
            quantity_change: Number(qty_diff),
            reference_note: reason
        });

        return NextResponse.json(
            { message: 'Stock adjusted successfully', new_stock: newStock },
            { status: 200 }
        );

    } catch (error: any) {
        console.error('Adjustment API Error:', error);
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
