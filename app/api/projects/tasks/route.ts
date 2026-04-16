import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { recordAuditLog } from '@/lib/audit';

export async function GET(request: Request) {
    try {
        const supabase = await createClient();
        const { searchParams } = new URL(request.url);
        const projectId = searchParams.get('project_id');

        if (!projectId) {
            return NextResponse.json({ error: 'project_id is required' }, { status: 400 });
        }

        const { data: tasks, error } = await supabase
            .from('project_tasks')
            .select(`
                *,
                assigned_user:assigned_user_id (
                    first_name,
                    last_name,
                    role
                )
            `)
            .eq('project_id', projectId)
            .order('created_at', { ascending: true });

        if (error) throw error;

        return NextResponse.json(tasks || [], { status: 200 });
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
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const { project_id, title, description, assigned_user_id, priority, due_date } = body;

        if (!project_id || !title) {
            return NextResponse.json({ error: 'project_id and title are required' }, { status: 400 });
        }

        const { data: newTask, error } = await supabase
            .from('project_tasks')
            .insert({
                project_id,
                title,
                description: description || '',
                assigned_user_id: assigned_user_id || null,
                priority: priority || 'Medium',
                due_date: due_date || null,
                completed: false
            })
            .select()
            .single();

        if (error) throw error;

        // Record Audit Log
        await recordAuditLog(
            user.id,
            'PROJECT_EDITED', // Reuse edited for now or add TASK_CREATED to AuditAction type
            'project_tasks',
            newTask.id,
            null,
            { action: 'TASK_CREATED', title: newTask.title }
        );

        return NextResponse.json(newTask, { status: 201 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}

export async function PATCH(request: Request) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const { id, completed, title, description, assigned_user_id, priority, due_date } = body;

        if (!id) {
            return NextResponse.json({ error: 'Task ID is required' }, { status: 400 });
        }

        // Fetch old task for audit
        const { data: oldTask } = await supabase
            .from('project_tasks')
            .select('*')
            .eq('id', id)
            .single();

        const { data: updatedTask, error } = await supabase
            .from('project_tasks')
            .update({
                completed: completed !== undefined ? completed : oldTask?.completed,
                title: title ?? oldTask?.title,
                description: description ?? oldTask?.description,
                assigned_user_id: assigned_user_id !== undefined ? assigned_user_id : oldTask?.assigned_user_id,
                priority: priority ?? oldTask?.priority,
                due_date: due_date ?? oldTask?.due_date,
                updated_at: new Date().toISOString()
            })
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;

        // Audit Log for status change
        if (completed !== undefined && completed !== oldTask?.completed) {
            await recordAuditLog(
                user.id,
                'PROJECT_EDITED',
                'project_tasks',
                id,
                { completed: oldTask?.completed },
                { completed: updatedTask.completed, action: 'TASK_STATUS_TOGGLED' }
            );
        }

        return NextResponse.json(updatedTask, { status: 200 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}

export async function DELETE(request: Request) {
    try {
        const supabase = await createClient();
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'Task ID is required' }, { status: 400 });
        }

        const { error } = await supabase
            .from('project_tasks')
            .delete()
            .eq('id', id);

        if (error) throw error;

        return NextResponse.json({ message: 'Task deleted successfully' }, { status: 200 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
