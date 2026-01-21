import { useData } from '../lib/DataContext';
import { Star, Goal } from 'lucide-react';
import Loading from '../components/Loading';

export default function Stats() {
    const { teams, loading } = useData();

    if (loading) return <Loading />;

    // Flatten all players from all teams
    const allPlayers = Object.values(teams).flatMap(team =>
        Object.values(team.players).map(player => ({
            ...player,
            teamId: team.id,
            teamName: team.name,
            teamLogo: team.logoUrl
        }))
    );

    const topScorers = [...allPlayers].sort((a, b) => b.goals - a.goals).slice(0, 10);
    const topAssists = [...allPlayers].sort((a, b) => b.assists - a.assists).slice(0, 10);

    return (
        <div className="grid md:grid-cols-2 gap-8">
            {/* Golden Boot */}
            <section className="space-y-3">
                <h2 className="text-xl font-bold flex items-center gap-3 mb-4">
                    <Goal className="text-primary w-6 h-6" />
                    Golden Boot
                </h2>
                <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                    {topScorers.map((player, idx) => (
                        <div key={player.id} className="flex items-center gap-3 p-4 hover:bg-slate-800/30 transition-colors border-b border-slate-800 last:border-0">
                            <span className="w-5 text-xs font-black text-slate-500">{idx + 1}</span>
                            <div className="w-10 h-10 rounded-xl bg-slate-800 flex-shrink-0 border border-slate-700 overflow-hidden">
                                {player.photoUrl ? (
                                    <img src={player.photoUrl} className="w-full h-full object-cover" alt="" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary font-bold text-xs">
                                        {player.name.charAt(0)}
                                    </div>
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="font-bold truncate text-slate-100 text-sm">{player.name}</div>
                                <div className="text-[10px] text-slate-500 truncate">{player.teamName}</div>
                            </div>
                            <div className="text-xl font-black text-primary px-3 tabular-nums">
                                {player.goals}
                            </div>
                        </div>
                    ))}
                    {topScorers.length === 0 && <div className="p-8 text-center text-sm text-slate-500">No goals recorded yet.</div>}
                </div>
            </section>

            {/* Top Assists */}
            <section className="space-y-3">
                <h2 className="text-xl font-bold flex items-center gap-3 mb-4">
                    <Star className="text-yellow-500 w-6 h-6" />
                    Top Assists
                </h2>
                <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                    {topAssists.map((player, idx) => (
                        <div key={player.id} className="flex items-center gap-3 p-4 hover:bg-slate-800/30 transition-colors border-b border-slate-800 last:border-0">
                            <span className="w-5 text-xs font-black text-slate-500">{idx + 1}</span>
                            <div className="w-10 h-10 rounded-xl bg-slate-800 flex-shrink-0 border border-slate-700 overflow-hidden">
                                {player.photoUrl ? (
                                    <img src={player.photoUrl} className="w-full h-full object-cover" alt="" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-blue-500/10 text-blue-500 font-bold text-xs">
                                        {player.name.charAt(0)}
                                    </div>
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="font-bold truncate text-slate-100 text-sm">{player.name}</div>
                                <div className="text-[10px] text-slate-500 truncate">{player.teamName}</div>
                            </div>
                            <div className="text-xl font-black text-blue-400 px-3 tabular-nums">
                                {player.assists}
                            </div>
                        </div>
                    ))}
                    {topAssists.length === 0 && <div className="p-8 text-center text-sm text-slate-500">No assists recorded yet.</div>}
                </div>
            </section>
        </div>
    );
}
