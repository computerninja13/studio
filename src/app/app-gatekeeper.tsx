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
        
        // If a logged-in and approved user lands on a public auth page,
        // redirect them to the dashboard. This prevents them from seeing login/signup pages.
        if (user && user.approved) {
            const isOnAuthPage = ['/', '/login', '/signup', '/forgot-password'].includes(pathname);
            if (isOnAuthPage) {
                router.replace('/dashboard');
            }
        }

    }, [isLoading, user, pathname, router]);

    // This component does not render anything.
    return null;
}
