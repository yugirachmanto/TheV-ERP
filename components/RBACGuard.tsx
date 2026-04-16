'use client';

import React from 'react';
import { UserProfile, hasPermission } from '@/app/lib/permissions';

interface RBACGuardProps {
    children: React.ReactNode;
    profile: UserProfile | null;
    module: string;
    action: string;
    fallback?: React.ReactNode;
}

/**
 * A client-side guard component to conditionally render content 
 * based on granular user permissions.
 */
export default function RBACGuard({ 
    children, 
    profile, 
    module, 
    action, 
    fallback = null 
}: RBACGuardProps) {
    const isAllowed = hasPermission(profile, module, action);

    if (isAllowed) {
        return <>{children}</>;
    }

    return <>{fallback}</>;
}
