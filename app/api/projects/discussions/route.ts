import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
    try {
        const supabase = await createClient();
        const { searchParams } = new URL(request.url);
        const projectId = searchParams.get('project_id');

        if (!projectId) {
            return NextResponse.json({ error: 'project_id is required' }, { status: 400 });
        }

        console.log('Fetching discussions for project_id:', projectId);
        
        const { data: messages, error } = await supabase
            .from('project_discussions')
            .select(`
                *,
                profiles:sender_id (
                    first_name,
                    last_name,
                    role
                )
            `)
            .eq('project_id', projectId)
            .order('created_at', { ascending: true });

        if (error) {
            console.error('❌ FETCH HISTORY ERROR:', error);
            throw error;
        }

        console.log(`📂 Found ${messages?.length || 0} history messages for project ${projectId}`);

        if (error) {
            console.error('❌ FETCH HISTORY ERROR:', error);
            throw error;
        }

        console.log(`📂 Found ${messages?.length || 0} history messages for project ${projectId}`);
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

        const { data: newMessage, error } = await supabase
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
