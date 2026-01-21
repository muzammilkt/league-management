import { useState } from 'react';
import { useData } from '../lib/DataContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, CheckCircle2, Play, Pause, Goal } from 'lucide-react';
import { cn } from '../lib/utils';
import Loading from '../components/Loading';

export default function Fixtures() {
    const { matches, teams, loading } = useData();
    const [activeTab, setActiveTab] = useState<'league' | 'knockouts'>('league');

    const leagueMatches = Object.values(matches).filter(m => m.type === 'league').sort((a, b) => a.startTime - b.startTime);
    const knockoutMatches = Object.values(matches).filter(m => m.type !== 'league').sort((a, b) => a.startTime - b.startTime);

    const renderScorers = (teamId: string, events?: Record<string, any> | any[]) => {
        if (!events) return null;
        const eventList = Array.isArray(events) ? events : Object.values(events);
        const goals = eventList.filter(e => e.type === 'goal' && e.teamId === teamId);
        if (goals.length === 0) return null;

        const scorersMap = goals.reduce((acc, curr) => {
            const name = teams[teamId]?.players[curr.playerId]?.name || 'Unknown';
            acc[name] = (acc[name] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        return (
            <div className="flex flex-col items-center gap-0.5 mt-1">
                {(Object.entries(scorersMap) as [string, number][]).map(([name, count]) => (
                    <div key={name} className="flex items-center gap-1 text-[9px] text-slate-400 font-medium whitespace-nowrap">
                        <Goal className="w-2.5 h-2.5 opacity-50 shrink-0" />
                        <span>{name} {count > 1 ? `(${count})` : ''}</span>
                    </div>
                ))}
            </div>
        );
    };

    if (loading) return <Loading />;

    return (
        <div className="space-y-6">
            <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800">
                <button
                    onClick={() => setActiveTab('league')}
                    className={cn(
                        "flex-1 py-2 rounded-lg font-bold transition-all text-sm",
                        activeTab === 'league' ? "bg-primary text-white" : "text-slate-500"
                    )}
                >
                    League Stage
                </button>
                <button
                    onClick={() => setActiveTab('knockouts')}
                    className={cn(
                        "flex-1 py-2 rounded-lg font-bold transition-all text-sm",
                        activeTab === 'knockouts' ? "bg-primary text-white" : "text-slate-500"
                    )}
                >
                    Knockouts
                </button>
            </div>

            <AnimatePresence mode="wait">
                <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4"
                >
                    {(activeTab === 'league' ? leagueMatches : knockoutMatches).map((match) => (
                        <div key={match.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg">
                            <div className="flex justify-between items-center mb-4">
                                <span className="text-[10px] font-black uppercase tracking-[0.1em] text-slate-500 bg-slate-800 px-2.5 py-0.5 rounded-full">
                                    {match.type === 'league' ? 'League' : match.type.toUpperCase()}
                                </span>
                                <div className="flex items-center gap-1.5">
                                    {match.status === 'finished' ? (
                                        <span className="flex items-center gap-1 text-[10px] text-green-500 font-bold">
                                            <CheckCircle2 className="w-3 h-3" /> Finished
                                        </span>
                                    ) : match.status === 'live' ? (
                                        <span className="flex items-center gap-1 text-[10px] text-primary font-bold animate-pulse">
                                            <Play className="w-3 h-3 fill-primary" /> Live
                                        </span>
                                    ) : match.status === 'half-time' ? (
                                        <span className="flex items-center gap-1 text-[10px] text-orange-500 font-bold">
                                            <Pause className="w-3 h-3 fill-orange-500" /> Half Time
                                        </span>
                                    ) : (
                                        <span className="text-[10px] text-slate-500 font-medium">
                                            {new Date(match.startTime).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-3">
                                <div className="flex-1 flex flex-col items-center gap-2">
                                    <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center border border-slate-700">
                                        {teams[match.homeTeamId]?.logoUrl ? (
                                            <img src={teams[match.homeTeamId].logoUrl} className="w-8 h-8 object-contain" alt="" />
                                        ) : (
                                            <Calendar className="text-slate-600 w-5 h-5" />
                                        )}
                                    </div>
                                    <span className="font-bold text-center text-[11px] leading-tight h-8 flex items-center">{teams[match.homeTeamId]?.name || 'TBD'}</span>
                                    {renderScorers(match.homeTeamId, match.events)}
                                </div>

                                <div className="flex flex-col items-center px-2">
                                    <div className="text-2xl font-black tabular-nums tracking-tighter">
                                        {match.status === 'scheduled' ? 'VS' : `${match.score.home} - ${match.score.away}`}
                                    </div>
                                </div>

                                <div className="flex-1 flex flex-col items-center gap-2">
                                    <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center border border-slate-700">
                                        {teams[match.awayTeamId]?.logoUrl ? (
                                            <img src={teams[match.awayTeamId].logoUrl} className="w-8 h-8 object-contain" alt="" />
                                        ) : (
                                            <Calendar className="text-slate-600 w-5 h-5" />
                                        )}
                                    </div>
                                    <span className="font-bold text-center text-[11px] leading-tight h-8 flex items-center">{teams[match.awayTeamId]?.name || 'TBD'}</span>
                                    {renderScorers(match.awayTeamId, match.events)}
                                </div>
                            </div>
                        </div>
                    ))}

                    {(activeTab === 'league' ? leagueMatches : knockoutMatches).length === 0 && (
                        <div className="text-center py-20 text-slate-500 border-2 border-dashed border-slate-800 rounded-3xl">
                            No matches found for this stage.
                        </div>
                    )}
                </motion.div>
            </AnimatePresence>
        </div>
    );
}
