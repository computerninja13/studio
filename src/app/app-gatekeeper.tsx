
'use client';

import { useEffect } from 'react';
import { useUser } from '@/context/user-context';
import { usePathname, useRouter } from 'next/navigation';

/**
 * This component handles top-level routing concerns for authenticated users.
 * It's rendered in the root layout to run on every page.
 */
export function AppGatekeeper() {
    const { user, isLoading } = useUser();
    const pathname = usePathname();
    const router = useRouter();

    useEffect(() => {
        if (isLoading) {
            return; // Wait until user status is known
        }
        
        // This is the primary redirect for already-logged-in users.
        // If a logged-in and approved user lands on a public auth page (e.g. login, signup),
        // this will redirect them to the dashboard.
        if (user && user.approved) {
            const isOnAuthPage = ['/', '/login', '/signup', '/forgot-password', '/pending-approval'].includes(pathname);
            if (isOnAuthPage) {
                router.replace('/dashboard');
            }
        }

    }, [isLoading, user, pathname, router]);

    // This component does not render anything. Its only job is to run the effect.
    return null;
}
