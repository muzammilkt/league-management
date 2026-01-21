import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../../lib/DataContext';
import { db } from '../../lib/firebase';
import { push, ref } from 'firebase/database';
import { Users, Calendar, Play, Plus, X } from 'lucide-react';

import Loading from '../../components/Loading';

export default function AdminDashboard() {
    const { teams, matches, loading } = useData();

    if (loading) return <Loading />;

    const [showMatchModal, setShowMatchModal] = useState(false);
    const [newMatch, setNewMatch] = useState({
        homeTeamId: '',
        awayTeamId: '',
        type: 'semi1',
        date: '',
        time: ''
    });



    const createMatch = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const startTime = new Date(`${newMatch.date}T${newMatch.time}`).getTime();

            await push(ref(db, 'matches'), {
                homeTeamId: newMatch.homeTeamId,
                awayTeamId: newMatch.awayTeamId,
                type: newMatch.type,
                status: 'scheduled',
                startTime,
                score: { home: 0, away: 0 }
            });
            setShowMatchModal(false);
            setNewMatch({ homeTeamId: '', awayTeamId: '', type: 'semi1', date: '', time: '' });
            alert('Match created successfully!');
        } catch (error) {
            console.error(error);
            alert('Error creating match');
        }
    };

    return (
        <div className="space-y-8 relative">

            {/* Action Grid */}
            <div className="grid md:grid-cols-3 gap-4">
                <Link to="/admin/teams" className="bg-slate-900 p-6 rounded-2xl border border-slate-800 flex flex-col items-center text-center group hover:border-primary/50 transition-all">
                    <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                        <Users className="text-blue-500 w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-bold mb-1">Manage Teams</h3>
                    <p className="text-xs text-slate-500">Add teams, rosters and upload logos</p>
                    <div className="mt-4 font-black text-2xl text-blue-400">{Object.keys(teams).length} / 6</div>
                </Link>

                <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 flex flex-col items-center text-center">
                    <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-3">
                        <Calendar className="text-primary w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-bold mb-1">Total Matches</h3>
                    <p className="text-xs text-slate-500">Scheduled & Finished</p>
                    <div className="mt-4 font-black text-2xl text-primary">{Object.keys(matches).length}</div>
                </div>

                <button
                    onClick={() => setShowMatchModal(true)}
                    className="bg-slate-900 p-6 rounded-2xl border border-slate-800 flex flex-col items-center text-center group hover:border-yellow-500/50 transition-all"
                >
                    <div className="w-12 h-12 bg-yellow-500/10 rounded-xl flex items-center justify-center mb-3 transition-transform group-hover:rotate-12">
                        <Plus className="text-yellow-500 w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold mb-1">Add Knockout Match</h3>
                    <p className="text-xs text-slate-500">Manually schedule semi-finals or finals</p>
                </button>


            </div>

            {/* Active/Scheduled Matches List */}
            <section className="space-y-4">
                <h2 className="text-xl font-bold px-2">Matches / Fixtures</h2>
                <div className="grid gap-3">
                    {Object.values(matches)
                        .sort((a, b) => a.startTime - b.startTime) // Oldest first
                        .map(match => (
                            <div key={match.id} className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
                                <div>
                                    <div className="text-[10px] font-black uppercase text-slate-500 mb-1 flex items-center gap-2">
                                        {match.type}
                                        {match.status === 'finished' && <span className="text-green-500">● Finished</span>}
                                    </div>
                                    <div className="font-bold text-base flex flex-col sm:flex-row sm:items-center sm:gap-2">
                                        <span className={match.status === 'finished' && match.score.home > match.score.away ? 'text-green-400' : ''}>
                                            {teams[match.homeTeamId]?.name}
                                        </span>
                                        <span className="text-slate-500 text-xs">vs</span>
                                        <span className={match.status === 'finished' && match.score.away > match.score.home ? 'text-green-400' : ''}>
                                            {teams[match.awayTeamId]?.name}
                                        </span>
                                    </div>
                                    <div className="text-xs text-slate-500 mt-1">
                                        {new Date(match.startTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}
                                    </div>
                                </div>
                                <Link
                                    to={`/admin/match-control/${match.id}`}
                                    className="bg-slate-800 text-slate-200 hover:bg-primary hover:text-white p-3 rounded-xl transition-all"
                                >
                                    <Play className="fill-current w-5 h-5" />
                                </Link>
                            </div>
                        ))}
                    {Object.values(matches).length === 0 && (
                        <div className="text-center py-8 text-sm text-slate-500 border-2 border-dashed border-slate-800 rounded-2xl">
                            No matches found. Create one!
                        </div>
                    )}
                </div>
            </section>

            {/* Create Match Modal */}
            {showMatchModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-3xl p-6 shadow-2xl">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="font-bold text-lg text-white">Add Knockout Match</h3>
                            <button onClick={() => setShowMatchModal(false)} className="bg-slate-800 p-2 rounded-full hover:bg-slate-700 transition-colors">
                                <X className="w-4 h-4 text-slate-400" />
                            </button>
                        </div>

                        <form onSubmit={createMatch} className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-400 uppercase">Home Team</label>
                                <select
                                    required
                                    className="w-full bg-slate-800 border-slate-700 rounded-xl px-4 py-3 text-sm focus:ring-2 ring-primary outline-none"
                                    value={newMatch.homeTeamId}
                                    onChange={e => setNewMatch({ ...newMatch, homeTeamId: e.target.value })}
                                >
                                    <option value="">Select Team</option>
                                    {Object.values(teams).map(t => (
                                        <option key={t.id} value={t.id}>{t.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-400 uppercase">Away Team</label>
                                <select
                                    required
                                    className="w-full bg-slate-800 border-slate-700 rounded-xl px-4 py-3 text-sm focus:ring-2 ring-primary outline-none"
                                    value={newMatch.awayTeamId}
                                    onChange={e => setNewMatch({ ...newMatch, awayTeamId: e.target.value })}
                                >
                                    <option value="">Select Team</option>
                                    {Object.values(teams).map(t => (
                                        <option key={t.id} value={t.id}>{t.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-400 uppercase">Stage</label>
                                <select
                                    required
                                    className="w-full bg-slate-800 border-slate-700 rounded-xl px-4 py-3 text-sm focus:ring-2 ring-primary outline-none"
                                    value={newMatch.type}
                                    onChange={e => setNewMatch({ ...newMatch, type: e.target.value })}
                                >
                                    <option value="semi1">Semi Final 1</option>
                                    <option value="semi2">Semi Final 2</option>
                                    <option value="final">Final</option>
                                    <option value="league">League Match</option>
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-slate-400 uppercase">Date</label>
                                    <input
                                        type="date"
                                        required
                                        className="w-full bg-slate-800 border-slate-700 rounded-xl px-4 py-3 text-sm focus:ring-2 ring-primary outline-none"
                                        value={newMatch.date}
                                        onChange={e => setNewMatch({ ...newMatch, date: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-slate-400 uppercase">Time</label>
                                    <input
                                        type="time"
                                        required
                                        className="w-full bg-slate-800 border-slate-700 rounded-xl px-4 py-3 text-sm focus:ring-2 ring-primary outline-none"
                                        value={newMatch.time}
                                        onChange={e => setNewMatch({ ...newMatch, time: e.target.value })}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="w-full bg-primary text-white font-bold py-4 rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-primary/20"
                            >
                                Create Match
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
