import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { ref, get } from 'firebase/database';
import { auth, db } from './firebase';

interface AuthContextType {
    currentUser: FirebaseUser | null;
    isAdmin: boolean;
    loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Set a timeout to prevent infinite loading
        const timeout = setTimeout(() => {
            console.warn('Auth initialization timeout - setting loading to false');
            setLoading(false);
        }, 5000);

        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            clearTimeout(timeout);
            console.log('Auth state changed. User UID:', user?.uid);
            setCurrentUser(user);

            if (user) {
                try {
                    const userRef = ref(db, `users/${user.uid}`);
                    console.log('Checking admin status for:', user.uid);
                    const snapshot = await get(userRef);
                    const data = snapshot.val();
                    console.log('Admin status data:', data);

                    if (snapshot.exists() && data.role === 'admin') {
                        console.log('User IS admin');
                        setIsAdmin(true);
                    } else {
                        console.log('User is NOT admin', data);
                        setIsAdmin(false);
                    }
                } catch (error) {
                    console.error('Error checking admin status:', error);
                    setIsAdmin(false);
                }
            } else {
                console.log('No user found in onAuthStateChanged');
                setIsAdmin(false);
            }
            setLoading(false);
        });

        return () => {
            clearTimeout(timeout);
            unsubscribe();
        };
    }, []);

    return (
        <AuthContext.Provider value={{ currentUser, isAdmin, loading }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
