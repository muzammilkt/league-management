import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function calculatePointsTable(teams: Record<string, any>, matches: Record<string, any>) {
    const table = Object.values(teams).map(team => ({
        ...team,
        stats: {
            played: 0,
            won: 0,
            drawn: 0,
            lost: 0,
            gf: 0,
            ga: 0,
            gd: 0,
            points: 0
        }
    }));

    const processedLeagueMatches = Object.values(matches).filter(
        (m: any) => m.type === 'league' && ['finished', 'live', 'half-time'].includes(m.status)
    );

    processedLeagueMatches.forEach((match: any) => {
        const homeTeam = table.find(t => t.id === match.homeTeamId);
        const awayTeam = table.find(t => t.id === match.awayTeamId);

        if (!homeTeam || !awayTeam) return;

        homeTeam.stats.played++;
        awayTeam.stats.played++;
        homeTeam.stats.gf += match.score.home;
        homeTeam.stats.ga += match.score.away;
        awayTeam.stats.gf += match.score.away;
        awayTeam.stats.ga += match.score.home;

        if (match.score.home > match.score.away) {
            homeTeam.stats.won++;
            homeTeam.stats.points += 3;
            awayTeam.stats.lost++;
        } else if (match.score.home < match.score.away) {
            awayTeam.stats.won++;
            awayTeam.stats.points += 3;
            homeTeam.stats.lost++;
        } else {
            homeTeam.stats.drawn++;
            homeTeam.stats.points += 1;
            awayTeam.stats.drawn++;
            awayTeam.stats.points += 1;
        }

        homeTeam.stats.gd = homeTeam.stats.gf - homeTeam.stats.ga;
        awayTeam.stats.gd = awayTeam.stats.gf - awayTeam.stats.ga;
    });

    return table.sort((a, b) => {
        if (b.stats.points !== a.stats.points) return b.stats.points - a.stats.points;
        if (b.stats.gd !== a.stats.gd) return b.stats.gd - a.stats.gd;
        if (b.stats.gf !== a.stats.gf) return b.stats.gf - a.stats.gf;
        if (a.stats.ga !== b.stats.ga) return a.stats.ga - b.stats.ga;

        // Head-to-head
        const h2hMatches = processedLeagueMatches.filter((m: any) =>
            (m.homeTeamId === a.id && m.awayTeamId === b.id) ||
            (m.homeTeamId === b.id && m.awayTeamId === a.id)
        );

        let aH2H = 0;
        let bH2H = 0;

        h2hMatches.forEach((m: any) => {
            if (m.homeTeamId === a.id) { // A vs B
                if (m.score.home > m.score.away) aH2H += 3;
                else if (m.score.home < m.score.away) bH2H += 3;
                else { aH2H += 1; bH2H += 1; }
            } else { // B vs A
                if (m.score.home > m.score.away) bH2H += 3;
                else if (m.score.home < m.score.away) aH2H += 3;
                else { aH2H += 1; bH2H += 1; }
            }
        });

        if (bH2H !== aH2H) return bH2H - aH2H;

        return 0;
    });
}
