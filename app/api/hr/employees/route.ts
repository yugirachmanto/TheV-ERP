import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getCurrentUser } from '@/app/lib/auth-utils';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { data: employees, error } = await supabaseAdmin
            .from('employees')
            .select('*')
            .eq('organization_id', profile.organization_id)
            .order('employee_number', { ascending: true });

        if (error) throw error;

        return NextResponse.json(employees, { status: 200 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const body = await request.json();
        const { 
            first_name, 
            last_name, 
            email,
            department, 
            job_title, 
            employment_type, 
            hire_date,
            base_salary 
        } = body;

        if (!first_name || !last_name) {
            return NextResponse.json({ error: 'First name and last name are required' }, { status: 400 });
        }

        // Generate a pseudo employee number for the new record
        // In production, you might use a database trigger or a sequence.
        const { count } = await supabaseAdmin
            .from('employees')
            .select('*', { count: 'exact', head: true })
            .eq('organization_id', profile.organization_id);

        const employeeNumber = `EMP-${new Date().getFullYear()}-${String((count || 0) + 1).padStart(4, '0')}`;

        const { data, error } = await supabaseAdmin
            .from('employees')
            .insert([{
                organization_id: profile.organization_id,
                employee_number: employeeNumber,
                first_name,
                last_name,
                email: email || '',
                department: department || 'Unassigned',
                job_title: job_title || 'Staff',
                employment_type: employment_type || 'Full-Time',
                hire_date: hire_date || new Date().toISOString().split('T')[0],
                base_salary: parseFloat(base_salary) || 0,
                status: 'active'
            }])
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json({ message: 'Employee onboarded successfully', data }, { status: 201 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
