import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const DB_FILE = path.join(process.cwd(), 'tmp', 'local_hr_paychecks.json');

// Helper to get all paychecks
function getLocalPaychecks() {
    try {
        if (fs.existsSync(DB_FILE)) {
            const data = fs.readFileSync(DB_FILE, 'utf8');
            return JSON.parse(data);
        }
    } catch (e) {
        console.error('Failed to read local HR paychecks DB', e);
    }
    return {};
}

// Ensure database returns an empty payload to the client instead of failing
export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const employeeId = searchParams.get('employee_id');

        if (!employeeId) {
            return NextResponse.json({ error: 'employee_id is required' }, { status: 400 });
        }

        const allPaychecks = getLocalPaychecks();
        const employeePaychecks = allPaychecks[employeeId] || [];

        // In the future, the "Run Payroll" feature will POST to this database 
        // to populate the employeePaychecks array organically.
        return NextResponse.json(employeePaychecks, { status: 200 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
