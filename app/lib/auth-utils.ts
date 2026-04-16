import { createClient } from '@/lib/supabase/server';
import { UserProfile, PlanTier } from './permissions';

/**
 * Helper to get the current authenticated user and their profile data,
 * including role, organization_id, permissions, and SaaS plan tier.
 * Server-side only.
 */
export async function getCurrentUser(): Promise<UserProfile | null> {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) return null;

        const { data: profile, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

        if (error || !profile) return null;

        // Resolve plan tier from the organization record, defaulting to 'free'
        let plan_tier: PlanTier = 'free';
        if (profile.organization_id) {
            const { data: org } = await supabase
                .from('organizations')
                .select('plan_tier')
                .eq('id', profile.organization_id)
                .single();
            if (org?.plan_tier) {
                plan_tier = org.plan_tier as PlanTier;
            }
        }

        return {
            id: user.id,
            first_name: profile.first_name || '',
            last_name: profile.last_name || '',
            role: profile.role || 'user',
            organization_id: profile.organization_id,
            permissions: profile.permissions || {},
            plan_tier,
        };
    } catch (e) {
        console.error('Error fetching current user profile:', e);
        return null;
    }
}
