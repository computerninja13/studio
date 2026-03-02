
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
        
        const isOnAuthPage = ['/', '/login', '/signup', '/forgot-password'].includes(pathname);
        const isOnPendingPage = pathname === '/pending-approval';

        if (user) { // User is logged in
            if (user.approved) {
                // If an approved user lands on a public auth page or the pending page,
                // redirect them to the app dashboard.
                if (isOnAuthPage || isOnPendingPage) {
                    const redirectUrl = searchParams.get('redirect');
                    router.replace(redirectUrl || '/dashboard');
                }
            } else { // User is logged in but NOT approved
                // If an unapproved user is anywhere EXCEPT the pending page,
                // send them to the pending page.
                if (!isOnPendingPage) {
                    router.replace('/pending-approval');
                }
            }
        }
        // If `user` is null, no action is taken. The user can browse public pages.
        // Protected pages under `(app)` are guarded by `src/app/(app)/layout.tsx`.

    }, [isLoading, user, pathname, router, searchParams]);

    // This component does not render anything. Its only job is to run the effect.
    return null;
}
