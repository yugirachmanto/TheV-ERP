import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const DB_FILE = path.join(process.cwd(), 'tmp', 'local_hr_documents.json');

// Helper to get all documents
function getLocalDocuments() {
    try {
        if (fs.existsSync(DB_FILE)) {
            const data = fs.readFileSync(DB_FILE, 'utf8');
            return JSON.parse(data);
        }
    } catch (e) {
        console.error('Failed to read local HR documents DB', e);
    }
    return {};
}

// Helper to save documents dictionary
function saveLocalDocuments(data: any) {
    try {
        const tmpDir = path.join(process.cwd(), 'tmp');
        if (!fs.existsSync(tmpDir)) {
            fs.mkdirSync(tmpDir);
        }
        fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
    } catch (e) {
        console.error('Failed to save local HR documents DB', e);
        throw e;
    }
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const employeeId = searchParams.get('employee_id');

        if (!employeeId) {
            return NextResponse.json({ error: 'employee_id is required' }, { status: 400 });
        }

        const allDocs = getLocalDocuments();
        const employeeDocs = allDocs[employeeId] || [];

        return NextResponse.json(employeeDocs, { status: 200 });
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
        const { employee_id, category, file_name, url, file_type, uploaded_by } = body;

        if (!employee_id || !file_name || !url) {
            return NextResponse.json(
                { error: 'employee_id, file_name, and url are required' },
                { status: 400 }
            );
        }

        const allDocs = getLocalDocuments();
        
        if (!allDocs[employee_id]) {
            allDocs[employee_id] = [];
        }

        const newDoc = {
            id: Math.random().toString(36).substring(7),
            category: category || 'Misc',
            file_name,
            url,
            file_type: file_type || 'application/octet-stream',
            uploaded_by: uploaded_by || 'HR Admin',
            created_at: new Date().toISOString()
        };

        allDocs[employee_id].push(newDoc);
        saveLocalDocuments(allDocs);

        return NextResponse.json({ message: 'Document added successfully', data: newDoc }, { status: 201 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
