import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { recordAuditLog } from '@/lib/audit';
import { createNotification } from '@/lib/notifications';

export async function GET() {
    try {
        const supabase = await createClient();
        const { data: projects, error } = await supabase
            .from('projects')
            .select(`
                *,
                assigned_user:assigned_user_id (
                    id,
                    first_name,
                    last_name,
                    role
                ),
                tasks:project_tasks (
                    id,
                    completed
                )
            `)
            .order('created_at', { ascending: false });

        if (error) throw error;

        return NextResponse.json(projects, { status: 200 });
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
        
        // 1. Get current logged-in user
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (!user || userError) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const { 
            name, 
            description, 
            type,
            client_name,
            manager,
            assigned_user_id,
            budget,
            start_date,
            end_date,
            status,
            crm_lead_id
        } = body;

        if (!name || !type) {
            return NextResponse.json(
                { error: 'Project name and type are required' },
                { status: 400 }
            );
        }

        // 2. Insert into Supabase
        const { data: newProject, error } = await supabase
            .from('projects')
            .insert({
                name,
                description: description || '',
                type,
                client_name: client_name || '',
                manager: manager || 'Unassigned',
                assigned_user_id: assigned_user_id || null,
                budget: Number(budget) || 0,
                start_date: start_date || new Date().toISOString().split('T')[0],
                end_date: end_date || null,
                status: status || 'Planning',
                crm_lead_id: crm_lead_id || null
            })
            .select()
            .single();

        if (error) throw error;

        // 3. Record Audit Log
        await recordAuditLog(
            user.id,
            'PROJECT_CREATED',
            'projects',
            newProject.id,
            null,
            newProject
        );

        // Notification: project created
        const targetUser = assigned_user_id || user.id;
        await createNotification({
            userId: targetUser,
            title: `New project: ${name}`,
            message: `Type: ${type} | Status: ${status || 'Planning'}`,
            type: 'success',
            module: 'projects',
            actionUrl: '/dashboard/projects',
        });

        return NextResponse.json({ message: 'Project created successfully', data: newProject }, { status: 201 });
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
        
        // 1. Get current logged-in user
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (!user || userError) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const { id, status, assigned_user_id } = body;

        if (!id) {
            return NextResponse.json(
                { error: 'Project ID is required' },
                { status: 400 }
            );
        }

        // 2. Fetch old value for audit trail
        const { data: oldProject } = await supabase
            .from('projects')
            .select('*')
            .eq('id', id)
            .single();

        // 3. Update project
        const updateObj: any = { updated_at: new Date().toISOString() };
        if (status) updateObj.status = status;
        if (assigned_user_id !== undefined) updateObj.assigned_user_id = assigned_user_id;

        const { data: updatedProject, error } = await supabase
            .from('projects')
            .update(updateObj)
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;

        // 4. Record Audit Log + Notification
        if (status && status !== oldProject?.status) {
            await recordAuditLog(
                user.id,
                'PROJECT_STATUS_CHANGED',
                'projects',
                id,
                { status: oldProject?.status },
                { status: updatedProject.status }
            );

            const targetUser = oldProject?.assigned_user_id || user.id;
            await createNotification({
                userId: targetUser,
                title: `Project "${oldProject?.name}" → ${status}`,
                message: `Status changed from ${oldProject?.status} to ${status}`,
                type: status === 'Closed' ? 'success' : 'info',
                module: 'projects',
                actionUrl: '/dashboard/projects',
            });
        }

        if (assigned_user_id !== undefined && assigned_user_id !== oldProject?.assigned_user_id) {
            await recordAuditLog(
                user.id,
                'PROJECT_EDITED',
                'projects',
                id,
                { assigned_to: oldProject?.assigned_user_id },
                { assigned_to: updatedProject.assigned_user_id, action: 'PROJECT_REASSIGNED' }
            );
        }

        return NextResponse.json({ message: 'Project updated successfully', data: updatedProject }, { status: 200 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}

export async function PUT(request: Request) {
    try {
        const supabase = await createClient();
        
        // 1. Get current logged-in user
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (!user || userError) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const { id, name, description, client_name, manager, assigned_user_id, budget, start_date, end_date } = body;

        if (!id) {
            return NextResponse.json({ error: 'Project ID is required' }, { status: 400 });
        }

        // 2. Fetch old value for audit trail
        const { data: oldProject } = await supabase
            .from('projects')
            .select('*')
            .eq('id', id)
            .single();

        // 3. Update project details
        const { data: updatedProject, error } = await supabase
            .from('projects')
            .update({
                name: name ?? oldProject?.name,
                description: description ?? oldProject?.description,
                client_name: client_name ?? oldProject?.client_name,
                manager: manager ?? oldProject?.manager,
                assigned_user_id: assigned_user_id !== undefined ? assigned_user_id : oldProject?.assigned_user_id,
                budget: budget !== undefined ? Number(budget) : oldProject?.budget,
                start_date: start_date ?? oldProject?.start_date,
                end_date: end_date ?? oldProject?.end_date,
                updated_at: new Date().toISOString()
            })
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;

        // 4. Record Audit Log
        await recordAuditLog(
            user.id,
            'PROJECT_EDITED',
            'projects',
            id,
            oldProject,
            updatedProject
        );

        return NextResponse.json({ message: 'Project fully updated successfully', data: updatedProject }, { status: 200 });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}


