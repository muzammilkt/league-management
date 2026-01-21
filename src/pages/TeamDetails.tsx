import { useParams } from 'react-router-dom';
import { useData } from '../lib/DataContext';
import { Trophy, Goal, Star, Users } from 'lucide-react';
import { cn } from '../lib/utils';
import Loading from '../components/Loading';

export default function TeamDetails() {
    const { id } = useParams();
    const { teams, matches, loading } = useData();
    const team = teams[id || ''];

    if (loading) return <Loading />;
    if (!team) return <div className="text-center py-20 font-bold text-2xl">Team not found</div>;

    const teamMatches = Object.values(matches || {})
        .filter(m => m.homeTeamId === id || m.awayTeamId === id)
        .sort((a, b) => b.startTime - a.startTime);

    const players = Object.values(team.players || {}).sort((a, b) => b.goals - a.goals);

    return (
        <div className="space-y-8">
            {/* Team Header */}
            <div className="relative overflow-hidden bg-slate-900 rounded-3xl p-6 md:p-10 border border-slate-800">
                <div className="absolute top-0 right-0 w-48 h-48 bg-primary/10 blur-[80px] -mr-24 -mt-24 rounded-full" />
                <div className="relative flex flex-col md:flex-row items-center gap-6">
                    <div className="w-24 h-24 md:w-36 md:h-36 bg-slate-800 rounded-2xl flex items-center justify-center p-4 border border-slate-700 shadow-2xl">
                        {team.logoUrl ? (
                            <img src={team.logoUrl} className="w-full h-full object-contain" alt="" />
                        ) : (
                            <Users className="w-12 h-12 text-slate-600" />
                        )}
                    </div>
                    <div className="text-center md:text-left">
                        <h1 className="text-3xl md:text-4xl font-black tracking-tight mb-3">{team.name}</h1>
                        <div className="flex flex-wrap justify-center md:justify-start gap-3">
                            <div className="px-4 py-2 bg-slate-800/50 rounded-xl border border-slate-700 text-center min-w-[80px]">
                                <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-0.5">Points</div>
                                <div className="text-xl font-black text-primary">{team.stats.points}</div>
                            </div>
                            <div className="px-4 py-2 bg-slate-800/50 rounded-xl border border-slate-700 text-center min-w-[80px]">
                                <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-0.5">Played</div>
                                <div className="text-xl font-black">{team.stats.played}</div>
                            </div>
                            <div className="px-4 py-2 bg-slate-800/50 rounded-xl border border-slate-700 text-center min-w-[80px]">
                                <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-0.5">Goal Diff</div>
                                <div className="text-xl font-black">{team.stats.gd > 0 ? `+${team.stats.gd}` : team.stats.gd}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                {/* Squad */}
                <section className="space-y-4">
                    <h2 className="text-xl font-bold flex items-center gap-3">
                        <Users className="text-slate-400 w-5 h-5" />
                        The Squad
                    </h2>
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                        {players.map(player => (
                            <div key={player.id} className="flex items-center gap-3 p-4 border-b border-slate-800 last:border-0 hover:bg-slate-800/20 transition-colors">
                                <div className="w-8 h-8 rounded-lg bg-slate-800 overflow-hidden border border-slate-700">
                                    {player.photoUrl ? (
                                        <img src={player.photoUrl} className="w-full h-full object-cover" alt="" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-slate-600">
                                            {player.name.charAt(0)}
                                        </div>
                                    )}
                                </div>
                                <div className="flex-1 font-bold text-sm">{player.name}</div>
                                <div className="flex items-center gap-3">
                                    <div className="flex items-center gap-1">
                                        <Goal className="w-3.5 h-3.5 text-primary" />
                                        <span className="font-black tabular-nums text-sm">{player.goals}</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <Star className="w-3.5 h-3.5 text-blue-400" />
                                        <span className="font-black tabular-nums text-sm">{player.assists}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Recent Results */}
                <section className="space-y-4">
                    <h2 className="text-xl font-bold flex items-center gap-3">
                        <Trophy className="text-slate-400 w-5 h-5" />
                        Recent Results
                    </h2>
                    <div className="space-y-3">
                        {teamMatches.map(match => {
                            const homeTeam = teams[match.homeTeamId];
                            const awayTeam = teams[match.awayTeamId];
                            const isWin = (match.homeTeamId === id && match.score.home > match.score.away) ||
                                (match.awayTeamId === id && match.score.away > match.score.home);
                            const isDraw = match.score.home === match.score.away;

                            return (
                                <div key={match.id} className="bg-slate-900/50 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
                                    <div className="flex-1 flex flex-col">
                                        <span className="text-[10px] font-black uppercase text-slate-500 mb-0.5">{match.type}</span>
                                        <div className="font-bold text-sm flex items-center gap-2">
                                            {homeTeam?.name} <span className="text-slate-500 text-[10px]">vs</span> {awayTeam?.name}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className={cn(
                                            "px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase",
                                            isDraw ? "bg-slate-700 text-slate-300" : isWin ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                                        )}>
                                            {match.status === 'scheduled' ? 'Scheduled' :
                                                match.status === 'live' ? 'Live' :
                                                    match.status === 'half-time' ? 'Half Time' :
                                                        isDraw ? 'Draw' : isWin ? 'Win' : 'Loss'}
                                        </div>
                                        <div className="text-lg font-black tabular-nums">
                                            {match.status === 'scheduled' ? '-' : `${match.score.home}:${match.score.away}`}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        {teamMatches.length === 0 && <div className="text-center py-8 text-sm text-slate-500 italic">No matches played yet</div>}
                    </div>
                </section>
            </div>
        </div>
    );
}
