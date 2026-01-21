import { useData } from '../lib/DataContext';
import { Users, Info, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Teams() {
    const { teams, loading } = useData();

    if (loading) return <div className="animate-pulse flex items-center justify-center h-64">Loading...</div>;

    const teamList = Object.values(teams);

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div>
                <h1 className="text-2xl font-black tracking-tight mb-1">Competing Teams</h1>
                <p className="text-slate-500 text-sm">Meet the contenders of the tournament</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {teamList.map((team) => (
                    <Link
                        key={team.id}
                        to={`/teams/${team.id}`}
                        className="group bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-primary/50 transition-all hover:shadow-2xl hover:shadow-primary/10"
                    >
                        <div className="flex items-center gap-4">
                            <div className="w-16 h-16 bg-slate-800 rounded-xl flex items-center justify-center p-3 border border-slate-700 shadow-xl group-hover:scale-110 transition-transform">
                                {team.logoUrl ? (
                                    <img src={team.logoUrl} className="w-full h-full object-contain" alt={team.name} />
                                ) : (
                                    <Users className="w-8 h-8 text-slate-600" />
                                )}
                            </div>
                            <div className="flex-1">
                                <h3 className="text-lg font-black mb-0.5 group-hover:text-primary transition-colors">{team.name}</h3>
                                <div className="flex items-center gap-2 text-slate-500 text-[11px]">
                                    <Users className="w-3 h-3" />
                                    <span>{Object.keys(team.players || {}).length} Players</span>
                                </div>
                            </div>
                        </div>

                        <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-800/50 pt-4">
                            <div className="text-center">
                                <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-0.5">Played</div>
                                <div className="text-base font-bold">{team.stats.played}</div>
                            </div>
                            <div className="text-center">
                                <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-0.5">Won</div>
                                <div className="text-base font-bold">{team.stats.won}</div>
                            </div>
                            <div className="text-center border-l border-slate-800/50">
                                <div className="text-[10px] font-black uppercase tracking-widest text-primary mb-0.5">Points</div>
                                <div className="text-base font-black text-primary">{team.stats.points}</div>
                            </div>
                        </div>

                        <div className="mt-6 flex items-center justify-between text-xs font-bold text-slate-400 group-hover:text-white transition-colors">
                            <div className="flex items-center gap-1">
                                <Info className="w-3 h-3" />
                                View Details
                            </div>
                            <ArrowRight className="w-4 h-4 -translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all font-bold text-primary" />
                        </div>
                    </Link>
                ))}

                {teamList.length === 0 && (
                    <div className="col-span-full py-16 bg-slate-900/50 rounded-2xl border border-dashed border-slate-800 text-center">
                        <Users className="w-12 h-12 text-slate-700 mx-auto mb-3" />
                        <h3 className="text-lg font-bold text-slate-400">No teams registered yet</h3>
                        <p className="text-xs text-slate-600">The tournament is waiting for its contenders.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
