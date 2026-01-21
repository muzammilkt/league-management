export interface Player {
    id: string;
    name: string;
    photoUrl?: string;
    goals: number;
    assists: number;
}

export interface TeamStats {
    played: number;
    won: number;
    drawn: number;
    lost: number;
    gf: number;
    ga: number;
    gd: number;
    points: number;
}

export interface Team {
    id: string;
    name: string;
    logoUrl?: string;
    players: Record<string, Player>;
    stats: TeamStats;
}

export type MatchStatus = 'scheduled' | 'live' | 'half-time' | 'finished';
export type MatchType = 'league' | 'semi1' | 'semi2' | 'final';

export interface MatchEvent {
    type: 'goal' | 'assist';
    playerId: string;
    teamId: string;
    minute: number;
}

export interface Match {
    id: string;
    type: MatchType;
    homeTeamId: string;
    awayTeamId: string;
    status: MatchStatus;
    score: {
        home: number;
        away: number;
    };
    startTime: number;
    events?: MatchEvent[];
    momPlayerId?: string;
}

export interface User {
    uid: string;
    email: string;
    role: 'admin' | 'public';
}
