import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const DB_FILE = path.join(process.cwd(), 'tmp', 'local_transactions.json');

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const itemId = searchParams.get('item_id');

        if (!itemId) {
            return NextResponse.json(
                { error: 'item_id is required' },
                { status: 400 }
            );
        }

        let transactions: any[] = [];
        
        if (fs.existsSync(DB_FILE)) {
            const data = fs.readFileSync(DB_FILE, 'utf8');
            transactions = JSON.parse(data);
        }

        // Filter for specific item and sort by newest first
        const itemTransactions = transactions
            .filter(t => t.item_id === itemId)
            .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

        return NextResponse.json(itemTransactions, { status: 200 });
        
    } catch (error: any) {
        console.error('Transactions API Error:', error);
        return NextResponse.json(
            { error: 'Failed to retrieve transactions' },
            { status: 500 }
        );
    }
}
