import { useData } from '../lib/DataContext';
import { calculatePointsTable } from '../lib/utils';
import { Trophy, Zap, Calendar, Play, Pause, Goal } from 'lucide-react';
import { Link } from 'react-router-dom';
import Loading from '../components/Loading';

const getInitials = (name: string) => {
    return name
        .split(' ')
        .map(word => word.toUpperCase() === 'FC' ? 'FC' : word[0])
        .join('')
        .slice(0, 3)
        .toUpperCase();
};

export default function Home() {
    const { teams, matches, loading } = useData();
    const table = calculatePointsTable(teams, matches);

    const liveMatches = Object.values(matches).filter(m => m.status === 'live' || m.status === 'half-time').sort((a, b) => a.startTime - b.startTime);
    const activeMatchTeamIds = new Set(liveMatches.flatMap(m => [m.homeTeamId, m.awayTeamId]));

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
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Live Ticker */}
            {liveMatches.length > 0 && (
                <section className="bg-primary/10 border border-primary/20 rounded-2xl overflow-hidden">
                    <div className="bg-primary px-4 py-2 text-xs font-black uppercase tracking-widest flex items-center gap-2">
                        <Zap className="w-4 h-4 fill-white" />
                        Live Now
                    </div>
                    <div className="p-4 flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory">
                        {liveMatches.map(match => (
                            <div key={match.id} className="min-w-[85vw] sm:min-w-[400px] snap-center bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex-shrink-0">
                                <div className="flex justify-between items-center mb-4">
                                    <span className="text-[10px] font-black uppercase tracking-[0.1em] text-slate-500 bg-slate-800 px-2.5 py-0.5 rounded-full">
                                        {match.type === 'league' ? 'League' : match.type.toUpperCase()}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        {match.status === 'live' ? (
                                            <span className="flex items-center gap-1 text-[10px] text-primary font-bold animate-pulse">
                                                <Play className="w-3 h-3 fill-primary" /> Live
                                            </span>
                                        ) : match.status === 'half-time' ? (
                                            <span className="flex items-center gap-1 text-[10px] text-orange-500 font-bold">
                                                <Pause className="w-3 h-3 fill-orange-500" /> Half Time
                                            </span>
                                        ) : null}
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
                                            {match.score.home} - {match.score.away}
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
                    </div>
                </section>
            )}

            {/* Points Table */}
            <section className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
                <div className="p-4 border-b border-slate-800 flex justify-between items-center">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                        <Trophy className="text-yellow-500 w-5 h-5" />
                        League Standings
                    </h2>
                </div>
                <div className="overflow-hidden">
                    <table className="w-full text-left border-collapse table-fixed">
                        <thead className="bg-slate-800/50 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                            <tr>
                                <th className="py-3 pl-2 w-6 text-center rounded-tl-lg">#</th>
                                <th className="py-3 px-1 text-left">Team</th>
                                <th className="py-3 px-0.5 w-6 text-center">P</th>
                                <th className="py-3 px-0.5 w-6 text-center">W</th>
                                <th className="py-3 px-0.5 w-6 text-center">D</th>
                                <th className="py-3 px-0.5 w-6 text-center">L</th>
                                <th className="py-3 px-0.5 w-7 text-center">GD</th>
                                <th className="py-3 pr-2 w-8 text-center text-white rounded-tr-lg">PTS</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                            {table.map((team, index) => (
                                <tr key={team.id} className={`hover:bg-slate-800/30 transition-colors ${index < 4 ? 'bg-emerald-500/10' : ''}`}>
                                    <td className={`py-3 pl-2 text-center font-medium ${index < 4 ? 'text-emerald-400 font-bold' : 'text-slate-500'}`}>{index + 1}</td>
                                    <td className="py-3 px-1">
                                        <Link to={`/teams/${team.id}`} className="flex items-center gap-1.5 sm:gap-3 w-full">
                                            <div className={`relative shrink-0 ${activeMatchTeamIds.has(team.id) ? 'ring-2 ring-primary ring-offset-2 ring-offset-slate-900 rounded-full animate-pulse' : ''}`}>
                                                {team.logoUrl ? (
                                                    <img src={team.logoUrl} className="w-5 h-5 sm:w-8 sm:h-8 rounded-full object-cover block" alt="" />
                                                ) : (
                                                    <div className="w-5 h-5 sm:w-8 sm:h-8 rounded-full bg-slate-700 flex items-center justify-center text-[7px] sm:text-[10px] font-bold">
                                                        {getInitials(team.name)}
                                                    </div>
                                                )}
                                                {activeMatchTeamIds.has(team.id) && (
                                                    <div className="absolute -bottom-0.5 -right-0.5 w-2 h-2 bg-primary border-2 border-slate-900 rounded-full flex items-center justify-center">
                                                        <span className="w-0.5 h-0.5 bg-white rounded-full animate-ping" />
                                                    </div>
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1 flex flex-col justify-center">
                                                <div className="flex items-center gap-1">
                                                    <span className="font-bold text-[10px] sm:text-sm truncate leading-none">
                                                        {team.name}
                                                    </span>
                                                    {activeMatchTeamIds.has(team.id) && (
                                                        <span className="hidden xs:inline-flex shrink-0 items-center gap-1 bg-primary/15 text-primary px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider">
                                                            LIVE
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </Link>
                                    </td>
                                    <td className="py-3 px-0.5 text-center text-xs font-medium text-slate-300">{team.stats.played}</td>
                                    <td className="py-3 px-0.5 text-center text-xs text-slate-400">{team.stats.won}</td>
                                    <td className="py-3 px-0.5 text-center text-xs text-slate-400">{team.stats.drawn}</td>
                                    <td className="py-3 px-0.5 text-center text-xs text-slate-400">{team.stats.lost}</td>
                                    <td className="py-3 px-0.5 text-center text-xs font-medium text-slate-300">{team.stats.gd}</td>
                                    <td className="py-3 pr-2 text-center text-sm font-black text-primary">{team.stats.points}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Quick Access */}
            <div className="grid grid-cols-2 gap-4">
                <Link to="/fixtures" className="bg-slate-900 p-5 rounded-2xl border border-slate-800 hover:border-primary/50 transition-all group">
                    <Calendar className="text-slate-400 group-hover:text-primary mb-3 transition-colors w-5 h-5" />
                    <h3 className="font-bold text-base">Fixtures</h3>
                    <p className="text-xs text-slate-500">Match schedule</p>
                </Link>
                <Link to="/stats" className="bg-slate-900 p-5 rounded-2xl border border-slate-800 hover:border-primary/50 transition-all group">
                    <BarChart3 className="text-slate-400 group-hover:text-primary mb-3 transition-colors w-5 h-5" />
                    <h3 className="font-bold text-base">Top Stats</h3>
                    <p className="text-xs text-slate-500">Boot & Assists</p>
                </Link>
            </div>
        </div>
    );
}

const BarChart3 = ({ className }: { className?: string }) => (
    <svg className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>
);
