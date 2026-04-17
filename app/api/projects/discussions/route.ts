import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createClient as createServiceClient } from '@supabase/supabase-js';
import { createNotification, getProjectAssignedUser } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

const supabaseAdmin = createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const projectId = searchParams.get('project_id');

        if (!projectId) {
            return NextResponse.json({ error: 'project_id is required' }, { status: 400 });
        }

        console.log('Fetching discussions for project_id:', projectId);
        
        const { data: messages, error } = await supabaseAdmin
            .from('project_discussions')
            .select('*')
            .eq('project_id', projectId)
            .order('created_at', { ascending: true });

        if (error) {
            console.error('❌ FETCH HISTORY ERROR:', error);
            throw error;
        }

        console.log(`📂 Found ${messages?.length || 0} messages for project ${projectId}`);
        return NextResponse.json(messages || [], { status: 200 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const supabase = await createClient();
        
        // Get current user to link sender_id
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const { project_id, sender_name, content, attachments } = body;

        if (!project_id) {
            return NextResponse.json(
                { error: 'project_id is required' },
                { status: 400 }
            );
        }

        // Use admin client to bypass RLS for insert too
        const { data: newMessage, error } = await supabaseAdmin
            .from('project_discussions')
            .insert({
                project_id,
                sender_id: user.id,
                sender_name: sender_name || 'Anonymous',
                content: content || '',
                attachments: attachments || []
            })
            .select()
            .single();

        if (error) throw error;

        // Notification: new chat message to the assigned project user
        const assignedUser = await getProjectAssignedUser(project_id);
        if (assignedUser && assignedUser !== user.id) {
            await createNotification({
                userId: assignedUser,
                title: `New message in project`,
                message: (content || '').substring(0, 80) + ((content || '').length > 80 ? '...' : ''),
                type: 'info',
                module: 'projects',
                actionUrl: '/dashboard/projects',
            });
        }

        return NextResponse.json({ message: 'Message added successfully', data: newMessage }, { status: 201 });
    } catch (error: any) {
        console.error('❌ DISCUSSIONS API ERROR:', {
            message: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint,
            stack: error.stack
        });
        
        return NextResponse.json(
            { 
                error: error.message || 'Internal Server Error',
                code: error.code,
                details: error.details,
                hint: error.hint
            },
            { status: 500 }
        );
    }
}
