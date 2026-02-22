
'use client';

import { useEffect } from 'react';
import { useUser } from '@/context/user-context';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

/**
 * This component handles top-level routing concerns for authenticated users.
 * It's rendered in the root layout to run on every page.
 */
export function AppGatekeeper() {
    const { user, isLoading } = useUser();
    const pathname = usePathname();
    const router = useRouter();
    const searchParams = useSearchParams();

    useEffect(() => {
        if (isLoading) {
            return; // Wait until user status is known
        }
        
        // This is the primary redirect for already-logged-in users.
        // It handles the case where a logged-in user lands on a public page.
        if (user && user.approved) {
            const isOnAuthPage = ['/', '/login', '/signup', '/forgot-password', '/pending-approval'].includes(pathname);
            if (isOnAuthPage) {
                const redirectUrl = searchParams.get('redirect');
                // If there's a redirect param from an email link, go there.
                // Otherwise, they just landed on the login page, so send them to the dashboard.
                router.replace(redirectUrl || '/dashboard');
            }
        }

    }, [isLoading, user, pathname, router, searchParams]);

    // This component does not render anything. Its only job is to run the effect.
    return null;
}
