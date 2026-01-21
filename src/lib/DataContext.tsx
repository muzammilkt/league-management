import React, { createContext, useContext, useEffect, useState } from 'react';
import { ref, onValue } from 'firebase/database';
import { db } from './firebase';
import type { Team, Match } from './types';

interface DataContextType {
    teams: Record<string, Team>;
    matches: Record<string, Match>;
    loading: boolean;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: React.ReactNode }) {
    const [teams, setTeams] = useState<Record<string, Team>>({});
    const [matches, setMatches] = useState<Record<string, Match>>({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Set a timeout to prevent infinite loading
        const timeout = setTimeout(() => {
            console.warn('Data initialization timeout - setting loading to false');
            setLoading(false);
        }, 5000);

        const teamsRef = ref(db, 'teams');
        const matchesRef = ref(db, 'matches');

        let teamsLoaded = false;
        let matchesLoaded = false;

        const checkBothLoaded = () => {
            if (teamsLoaded && matchesLoaded) {
                clearTimeout(timeout);
                setLoading(false);
            }
        };

        const unsubscribeTeams = onValue(teamsRef, (snapshot) => {
            setTeams(snapshot.val() || {});
            teamsLoaded = true;
            checkBothLoaded();
        }, (error) => {
            console.error('Error loading teams:', error);
            teamsLoaded = true;
            checkBothLoaded();
        });

        const unsubscribeMatches = onValue(matchesRef, (snapshot) => {
            setMatches(snapshot.val() || {});
            matchesLoaded = true;
            checkBothLoaded();
        }, (error) => {
            console.error('Error loading matches:', error);
            matchesLoaded = true;
            checkBothLoaded();
        });

        return () => {
            clearTimeout(timeout);
            unsubscribeTeams();
            unsubscribeMatches();
        };
    }, []);

    return (
        <DataContext.Provider value={{ teams, matches, loading }}>
            {children}
        </DataContext.Provider>
    );
}

export function useData() {
    const context = useContext(DataContext);
    if (context === undefined) {
        throw new Error('useData must be used within a DataProvider');
    }
    return context;
}
