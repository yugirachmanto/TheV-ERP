import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

/**
 * Auth Callback Route
 * 
 * Handles Supabase auth redirects (invitations, password resets, magic links).
 * Supabase sends users here with a `code` query param.
 * We exchange the code for a session, then redirect to the `next` param
 * (defaults to /dashboard).
 */
export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const next = searchParams.get('next') || '/dashboard';
    const origin = new URL(request.url).origin;

    if (code) {
        const supabase = await createClient();
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        
        if (!error) {
            return NextResponse.redirect(`${origin}${next}`);
        }
        
        console.error('Auth callback error:', error.message);
    }

    // If no code or error, redirect to login
    return NextResponse.redirect(`${origin}/login?error=invalid_callback`);
}
