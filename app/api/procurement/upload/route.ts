import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function POST(request: Request) {
    try {
        const formData = await request.formData();
        const file = formData.get('file') as File | null;

        if (!file) {
            return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
        }

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        // Sanitize file name
        const rawFileName = file.name || 'invoice';
        const sanitizedFileName = rawFileName.replace(/[^a-zA-Z0-9.\-_]/g, '_');
        const uniqueFileName = `PO_INV_${Date.now()}_${sanitizedFileName}`;

        // Define upload directory
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'procurement');
        
        // Ensure directory exists
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        const filePath = path.join(uploadDir, uniqueFileName);
        
        // Write the file
        fs.writeFileSync(filePath, buffer);

        // Return the url path
        const fileUrl = `/uploads/procurement/${uniqueFileName}`;

        return NextResponse.json({ 
            success: true, 
            file_name: rawFileName,
            url: fileUrl,
            type: file.type 
        }, { status: 201 });

    } catch (error: any) {
        console.error('Procurement Upload Error:', error);
        return NextResponse.json(
            { error: error.message || 'Internal Server Error during file upload.' },
            { status: 500 }
        );
    }
}
