import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const DB_FILE = path.join(process.cwd(), 'tmp', 'local_attendance.json');

// Helper to get local attendance DB
function getLocalAttendance() {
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
function saveLocalAttendance(records: any[]) {
    try {
        const tmpDir = path.join(process.cwd(), 'tmp');
        if (!fs.existsSync(tmpDir)) {
            fs.mkdirSync(tmpDir);
        }
        fs.writeFileSync(DB_FILE, JSON.stringify(records, null, 2));
    } catch (e) {
        console.error('Failed to save local DB', e);
        throw e;
    }
}

export async function GET() {
    try {
        // Return all attendance records (normally filtered by date)
        const records = getLocalAttendance();
        return NextResponse.json(records, { status: 200 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { employee_id, action, date } = body; // action: 'clock_in' | 'clock_out'

        if (!employee_id || !action) {
            return NextResponse.json(
                { error: 'employee_id and action are required' },
                { status: 400 }
            );
        }

        const records = getLocalAttendance();
        const targetDate = date || new Date().toISOString().split('T')[0];
        
        // Find if record exists for today
        let recordIndex = records.findIndex((r: any) => r.employee_id === employee_id && r.shift_date === targetDate);
        let record = recordIndex >= 0 ? records[recordIndex] : null;

        const nowTime = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });

        if (action === 'clock_in') {
            if (record && record.clock_in_time) {
                return NextResponse.json({ error: 'Already clocked in for this date' }, { status: 400 });
            }
            if (!record) {
                record = {
                    id: Math.random().toString(36).substring(7),
                    employee_id,
                    shift_date: targetDate,
                    clock_in_time: nowTime,
                    clock_out_time: null,
                    status: 'Present',
                    total_hours: 0
                };
                records.push(record);
            } else {
                record.clock_in_time = nowTime;
                record.status = 'Present';
                records[recordIndex] = record;
            }
        } 
        else if (action === 'clock_out') {
            if (!record || !record.clock_in_time) {
                return NextResponse.json({ error: 'Cannot clock out before clocking in' }, { status: 400 });
            }
            record.clock_out_time = nowTime;
            
            // Calculate pseudo hours (mocking simple difference if needed, but for demo just setting random hours or 8)
            const [inH, inM] = record.clock_in_time.split(':').map(Number);
            const [outH, outM] = record.clock_out_time.split(':').map(Number);
            let hours = (outH + outM/60) - (inH + inM/60);
            if (hours < 0) hours += 24; // overnight shift
            
            record.total_hours = parseFloat(hours.toFixed(2));
            
            if (recordIndex >= 0) records[recordIndex] = record;
        }

        saveLocalAttendance(records);

        return NextResponse.json({ message: `Successfully ${action.replace('_', ' ')}ed`, data: record }, { status: 200 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
