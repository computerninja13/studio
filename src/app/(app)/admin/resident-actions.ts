
'use server';

import { initializeFirebase } from '@/firebase';
import { User, getAuth } from 'firebase/auth';
import { addDoc, collection, deleteDoc, doc, getDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

// This is a placeholder for a more robust session management solution
// that would be needed in a production environment. For this context,
// we are assuming the server action has access to the user's auth state.
async function getAdminUser(): Promise<User | null> {
    const { auth } = initializeFirebase();
    // In a real server environment, you'd get the user from a session cookie or token.
    // auth.currentUser is a client-side concept, but we use it here as a stand-in.
    return auth.currentUser;
}


export async function addOfflineResident(formData: { name: string, address: string, email?: string, phone?: string }) {
    const { firestore } = initializeFirebase();
    const adminUser = await getAdminUser();
    
    // This admin check is not fully secure in a real-world scenario without a proper server-side session.
    // It relies on the client's reported auth state.
    if (!adminUser) {
         return { success: false, error: 'Authentication required.' };
    }
    const adminDocRef = doc(firestore, 'users', adminUser.uid);
    const adminDoc = await getDoc(adminDocRef);

    if (!adminDoc.exists() || adminDoc.data().role !== 'admin') {
        return { success: false, error: 'Permission denied. You must be an admin.' };
    }

    try {
        const offlineResidentsCol = collection(firestore, 'offline_residents');
        await addDoc(offlineResidentsCol, {
            name: formData.name,
            address: formData.address,
            email: formData.email || null,
            phone: formData.phone || null
        });
        
        revalidatePath('/directory'); // Invalidate cache for the directory page
        return { success: true };
    } catch (error: any) {
        console.error("Error in addOfflineResident server action: ", error);
        return { success: false, error: error.message };
    }
}

export async function deleteOfflineResident(id: string) {
    const { firestore } = initializeFirebase();
    const adminUser = await getAdminUser();
    
    if (!adminUser) {
         return { success: false, error: 'Authentication required.' };
    }
    const adminDocRef = doc(firestore, 'users', adminUser.uid);
    const adminDoc = await getDoc(adminDocRef);

    if (!adminDoc.exists() || adminDoc.data().role !== 'admin') {
        return { success: false, error: 'Permission denied. You must be an admin.' };
    }
    
    if (!id) {
        return { success: false, error: 'Document ID is missing.' };
    }

    try {
        const residentDocRef = doc(firestore, 'offline_residents', id);
        await deleteDoc(residentDocRef);

        revalidatePath('/directory'); // Invalidate cache for the directory page
        return { success: true };
    } catch (error: any) {
        console.error("Error in deleteOfflineResident server action: ", error);
        return { success: false, error: error.message };
    }
}

