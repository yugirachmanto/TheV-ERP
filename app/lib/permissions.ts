export type PlanTier = 'free' | 'pro' | 'enterprise';

export interface UserProfile {
    id: string;
    first_name: string;
    last_name: string;
    role: string;
    organization_id?: string | null;
    permissions?: Record<string, Record<string, boolean>> | null;
    plan_tier?: PlanTier;
}

/**
 * Helper to check if a user has a specific granular permission.
 * Admins implicitly have all permissions.
 */
export function hasPermission(profile: UserProfile | null, module: string, action: string): boolean {
    if (!profile) return false;
    if (profile.role === 'admin') return true;
    if (!profile.permissions) return false;
    const modulePerms = profile.permissions[module];
    if (!modulePerms) return false;
    return !!modulePerms[action];
}

/**
 * SaaS tier guard: can this account invite/add more users?
 * Free accounts cannot invite anyone. Pro and Enterprise can.
 */
export function canInviteUsers(profile: UserProfile | null): boolean {
    if (!profile) return false;
    const tier = profile.plan_tier ?? 'free';
    return tier !== 'free';
}

/**
 * SaaS tier guard: is a premium (paid) feature accessible?
 * Manufacturing module is Pro-only.
 */
export function isPremiumFeature(feature: string, profile: UserProfile | null): boolean {
    if (!profile) return true; // blocked
    const tier = profile.plan_tier ?? 'free';
    if (tier === 'pro' || tier === 'enterprise') return false; // not locked
    const premiumFeatures = ['mfg'];
    return premiumFeatures.includes(feature);
}
