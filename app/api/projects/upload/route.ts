import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function POST(request: Request) {
    try {
        const formData = await request.formData();
        const file = formData.get('file') as File | null;

        if (!file) {
            return NextResponse.json({ error: 'No file explicitly provided.' }, { status: 400 });
        }

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        // Sanitize file name ensuring it is safe
        const rawFileName = file.name || 'unnamed_file';
        const sanitizedFileName = rawFileName.replace(/[^a-zA-Z0-9.\-_]/g, '_');
        const uniqueFileName = `${Date.now()}_${sanitizedFileName}`;

        // Define upload directory
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'projects');
        
        // Ensure directory exists
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        const filePath = path.join(uploadDir, uniqueFileName);
        
        // Write the file
        fs.writeFileSync(filePath, buffer);

        // Return the url path that the frontend can use to load it natively
        const fileUrl = `/uploads/projects/${uniqueFileName}`;

        return NextResponse.json({ 
            success: true, 
            file_name: rawFileName,
            url: fileUrl,
            type: file.type 
        }, { status: 201 });

    } catch (error: any) {
        console.error('File Upload Error:', error);
        return NextResponse.json(
            { error: error.message || 'Internal Server Error during file upload.' },
            { status: 500 }
        );
    }
}
