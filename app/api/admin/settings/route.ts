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

        const { data, error } = await supabaseAdmin
            .from('system_settings')
            .select('*');

        if (error) throw error;

        // Convert key-value array to an object
        const settings = data.reduce((acc: any, item: any) => {
            acc[item.setting_key] = item.setting_value;
            return acc;
        }, {});

        return NextResponse.json(settings, { status: 200 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const profile = await getCurrentUser();
        if (!profile) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        if (profile.role !== 'admin' && profile.role !== 'manager') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const body = await request.json();
        const { settings } = body; 

        if (!settings) {
            return NextResponse.json({ error: 'Settings object is required' }, { status: 400 });
        }

        const upserts = Object.keys(settings).map((key) => ({
            setting_key: key,
            setting_value: typeof settings[key] === 'object' ? JSON.stringify(settings[key]) : String(settings[key]),
            updated_at: new Date().toISOString()
        }));

        const { error } = await supabaseAdmin
            .from('system_settings')
            .upsert(upserts, { onConflict: 'setting_key' });

        if (error) throw error;

        return NextResponse.json({ message: 'Settings updated successfully' }, { status: 200 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
