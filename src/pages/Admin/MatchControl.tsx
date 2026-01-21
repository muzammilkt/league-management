import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../../lib/DataContext';
import { db } from '../../lib/firebase';
import { ref, update, push, set, remove } from 'firebase/database';
import { ChevronLeft, Goal, Star, CheckCircle, Play, Pause, Trash2, Edit2, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AnimatePresence } from 'framer-motion';
import Loading from '../../components/Loading';

export default function MatchControl() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { matches, teams, loading } = useData();
    const match = matches[id || ''];
    const homeTeam = teams[match?.homeTeamId];
    const awayTeam = teams[match?.awayTeamId];

    const [isProcessing, setIsProcessing] = useState(false);
    const [editingEvent, setEditingEvent] = useState<{ id: string, event: any } | null>(null);
    const [goalFlow, setGoalFlow] = useState<{
        step: 'scorer' | 'assist';
        side: 'home' | 'away';
        scorerId?: string;
    } | null>(null);

    if (loading) return <Loading />;
    if (!match) return <div>Match not found</div>;

    const updateScore = async (side: 'home' | 'away', delta: number) => {
        const newScore = Math.max(0, match.score[side] + delta);
        await update(ref(db, `matches/${id}/score`), { [side]: newScore });
    };

    const setStatus = async (status: string) => {
        if (isProcessing) return;
        setIsProcessing(true);
        try {
            await update(ref(db, `matches/${id}`), { status });
        } catch (error) {
            console.error('Error updating status:', error);
        } finally {
            setIsProcessing(false);
        }
    };

    const recordGoalSequence = async (scorerId: string, assistId: string | null) => {
        if (!goalFlow || isProcessing) return;
        setIsProcessing(true);

        try {
            const { side } = goalFlow;
            const teamId = side === 'home' ? match.homeTeamId : match.awayTeamId;
            const team = teams[teamId];

            // 1. Record Goal Event (Goal + Assist in one)
            const goalEventRef = push(ref(db, `matches/${id}/events`));
            await set(goalEventRef, {
                type: 'goal',
                playerId: scorerId,
                assistId: assistId || null, // Link assist directly to goal
                teamId,
                minute: 0
            });

            // 2. Update Scorer Stats
            const scorer = team.players[scorerId];
            await update(ref(db, `teams/${teamId}/players/${scorerId}`), {
                goals: (scorer.goals || 0) + 1
            });

            // 3. Update Assister Stats if exists
            if (assistId) {
                const assister = team.players[assistId];
                await update(ref(db, `teams/${teamId}/players/${assistId}`), {
                    assists: (assister.assists || 0) + 1
                });
            }

            // 4. Update Match Score
            await updateScore(side, 1);

            setGoalFlow(null);
        } catch (error) {
            console.error('Error recording goal:', error);
            alert('Failed to record goal');
        } finally {
            setIsProcessing(false);
        }
    };

    const deleteLastScore = async (side: 'home' | 'away') => {
        if (isProcessing) return;
        const teamId = side === 'home' ? match.homeTeamId : match.awayTeamId;
        const events = Object.entries(match.events || {}).reverse();
        const lastGoal = events.find(([_, e]) => (e as any).teamId === teamId && (e as any).type === 'goal');

        if (lastGoal) {
            await deleteEvent(lastGoal[0], lastGoal[1]);
        }
    };

    const deleteEvent = async (eventId: string, event: any) => {
        if (!confirm('Delete this event? Stats and scores will be updated.') || isProcessing) return;
        setIsProcessing(true);

        try {
            const { type, playerId, teamId, assistId } = event;
            const isHome = teamId === match.homeTeamId;
            const team = teams[teamId];

            // 1. Revert stats
            if (type === 'goal') {
                // Revert goal
                const scorer = team.players[playerId];
                if (scorer) {
                    await update(ref(db, `teams/${teamId}/players/${playerId}`), {
                        goals: Math.max(0, (scorer.goals || 0) - 1)
                    });
                }

                // Revert assist if linked
                if (assistId) {
                    const assister = team.players[assistId];
                    if (assister) {
                        await update(ref(db, `teams/${teamId}/players/${assistId}`), {
                            assists: Math.max(0, (assister.assists || 0) - 1)
                        });
                    }
                }

                // Revert score
                await updateScore(isHome ? 'home' : 'away', -1);

            } else if (type === 'assist') {
                // Legacy support for standalone assists
                const assister = team.players[playerId];
                if (assister) {
                    await update(ref(db, `teams/${teamId}/players/${playerId}`), {
                        assists: Math.max(0, (assister.assists || 0) - 1)
                    });
                }
            }

            // Remove the event
            await remove(ref(db, `matches/${id}/events/${eventId}`));
        } catch (e) {
            console.error(e);
            alert('Error deleting event');
        } finally {
            setIsProcessing(false);
        }
    };

    const editEvent = async (eventId: string, oldEvent: any, newPlayerId: string, newAssistId: string | null) => {
        if (isProcessing) return;

        // precise undefined/null check
        const currentAssistId = oldEvent.assistId || null;
        const targetAssistId = newAssistId || null;

        if (oldEvent.playerId === newPlayerId && currentAssistId === targetAssistId) {
            setEditingEvent(null);
            return;
        }
        setIsProcessing(true);

        try {
            const { type, teamId, playerId: oldPlayerId, assistId: oldAssistId } = oldEvent;

            // We only support full editing for 'goal' types now as they contain the assist logic
            if (type === 'goal') {
                const team = teams[teamId];

                // 1. Handle Scorer Change
                if (oldPlayerId !== newPlayerId) {
                    // Decrement old scorer
                    const oldScorer = team.players[oldPlayerId];
                    if (oldScorer) {
                        await update(ref(db, `teams/${teamId}/players/${oldPlayerId}`), {
                            goals: Math.max(0, (oldScorer.goals || 0) - 1)
                        });
                    }
                    // Increment new scorer
                    const newScorer = team.players[newPlayerId];
                    if (newScorer) {
                        await update(ref(db, `teams/${teamId}/players/${newPlayerId}`), {
                            goals: (newScorer.goals || 0) + 1
                        });
                    }
                }

                // 2. Handle Assist Change
                // Convert undefined to null for comparison
                const safeOldAssistId = oldAssistId || null;
                const safeNewAssistId = newAssistId || null;

                if (safeOldAssistId !== safeNewAssistId) {
                    // Decrement old assister if existed
                    if (safeOldAssistId) {
                        const oldAssister = team.players[safeOldAssistId];
                        if (oldAssister) {
                            await update(ref(db, `teams/${teamId}/players/${safeOldAssistId}`), {
                                assists: Math.max(0, (oldAssister.assists || 0) - 1)
                            });
                        }
                    }

                    // Increment new assister if exists
                    if (safeNewAssistId) {
                        const newAssister = team.players[safeNewAssistId];
                        if (newAssister) {
                            await update(ref(db, `teams/${teamId}/players/${safeNewAssistId}`), {
                                assists: (newAssister.assists || 0) + 1
                            });
                        }
                    }
                }

                // 3. Update Event
                await update(ref(db, `matches/${id}/events/${eventId}`), {
                    playerId: newPlayerId,
                    assistId: safeNewAssistId
                });
            } else {
                // Fallback for legacy simple events (if any)
                // Just update player
                if (oldPlayerId !== newPlayerId) {
                    const statKey = 'assists';
                    // Decrement old
                    const oldPlayer = teams[teamId].players[oldPlayerId];
                    if (oldPlayer) {
                        await update(ref(db, `teams/${teamId}/players/${oldPlayerId}`), {
                            [statKey]: Math.max(0, (oldPlayer[statKey] || 0) - 1)
                        });
                    }
                    // Increment new
                    const newPlayer = teams[teamId].players[newPlayerId];
                    if (newPlayer) {
                        await update(ref(db, `teams/${teamId}/players/${newPlayerId}`), {
                            [statKey]: (newPlayer[statKey] || 0) + 1
                        });
                    }
                    await update(ref(db, `matches/${id}/events/${eventId}`), { playerId: newPlayerId });
                }
            }

            setEditingEvent(null);
        } catch (error) {
            console.error('Error editing event:', error);
            alert('Failed to edit event');
        } finally {
            setIsProcessing(false);
        }
    };

    const finishMatch = async () => {
        if (isProcessing) return;

        // Prevent accidental double clicks from showing two confirms
        const confirmed = window.confirm('Finish match? Stats will be finalized.');
        if (confirmed) {
            setIsProcessing(true);
            try {
                await update(ref(db, `matches/${id}`), { status: 'finished' });
                navigate('/admin');
            } catch (error) {
                console.error('Error finishing match:', error);
                alert('Failed to finish match. Please try again.');
                setIsProcessing(false);
            }
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500 pb-20">
            <button onClick={() => navigate('/admin')} className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors text-sm">
                <ChevronLeft className="w-4 h-4" /> Back to Dashboard
            </button>

            {/* Match Header */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-center relative overflow-hidden shadow-2xl">
                <div className="flex items-start justify-between mb-6">
                    <div className="flex-1 flex flex-col items-center gap-3">
                        <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center p-3 border border-slate-700 shrink-0">
                            {homeTeam?.logoUrl ? <img src={homeTeam.logoUrl} className="w-full h-full object-contain" /> : <Goal className="text-slate-600" />}
                        </div>
                        <span className="font-black text-lg leading-tight text-center min-h-[3rem] flex items-start justify-center px-1">{homeTeam?.name}</span>
                    </div>

                    <div className="flex flex-col items-center gap-3 pt-3">
                        <div className="text-4xl font-black tabular-nums tracking-tighter flex items-center gap-3">
                            <span className="text-slate-100">{match.score.home}</span>
                            <span className="text-slate-700">:</span>
                            <span className="text-slate-100">{match.score.away}</span>
                        </div>
                        <div className={cn(
                            "px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest transition-colors",
                            match.status === 'live' ? "bg-primary text-white animate-pulse" :
                                match.status === 'half-time' ? "bg-orange-500 text-white" :
                                    "bg-slate-800 text-slate-500"
                        )}>
                            {match.status === 'half-time' ? 'Half Time' : match.status}
                        </div>
                    </div>

                    <div className="flex-1 flex flex-col items-center gap-3">
                        <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center p-3 border border-slate-700 shrink-0">
                            {awayTeam?.logoUrl ? <img src={awayTeam.logoUrl} className="w-full h-full object-contain" /> : <Goal className="text-slate-600" />}
                        </div>
                        <span className="font-black text-lg leading-tight text-center min-h-[3rem] flex items-start justify-center px-1">{awayTeam?.name}</span>
                    </div>
                </div>

                <div className="flex justify-center gap-3">
                    {match.status === 'scheduled' && (
                        <button
                            type="button"
                            onClick={() => setStatus('live')}
                            disabled={isProcessing}
                            className="bg-primary text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 text-sm disabled:opacity-50"
                        >
                            <Play className="w-3.5 h-3.5 fill-white" /> Start Match
                        </button>
                    )}
                    {match.status === 'live' && (
                        <>
                            <button
                                type="button"
                                onClick={() => setStatus('half-time')}
                                disabled={isProcessing}
                                className="bg-orange-500 text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 text-sm disabled:opacity-50"
                            >
                                <Pause className="w-3.5 h-3.5 fill-white" /> Half Time
                            </button>
                            <button
                                type="button"
                                onClick={finishMatch}
                                disabled={isProcessing}
                                className="bg-green-600 text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 text-sm disabled:opacity-50"
                            >
                                <CheckCircle className="w-3.5 h-3.5" /> {isProcessing ? 'Processing...' : 'Finish Match'}
                            </button>
                        </>
                    )}
                    {match.status === 'half-time' && (
                        <>
                            <button
                                type="button"
                                onClick={() => setStatus('live')}
                                disabled={isProcessing}
                                className="bg-primary text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 text-sm disabled:opacity-50"
                            >
                                <Play className="w-3.5 h-3.5 fill-white" /> Resume (2nd Half)
                            </button>
                            <button
                                type="button"
                                onClick={finishMatch}
                                disabled={isProcessing}
                                className="bg-green-600 text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 text-sm disabled:opacity-50"
                            >
                                <CheckCircle className="w-3.5 h-3.5" /> {isProcessing ? 'Processing...' : 'Finish Match'}
                            </button>
                        </>
                    )}
                </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                {/* Score Control */}
                <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5 relative">
                    <h3 className="text-base font-bold">Match Score</h3>
                    <div className="flex gap-3">
                        <div className="flex-1 bg-slate-800/50 p-2.5 rounded-xl flex items-center justify-between gap-2 overflow-hidden">
                            <span className="font-bold text-[11px] leading-tight truncate flex-1" title={homeTeam?.name}>{homeTeam?.name}</span>
                            <div className="flex gap-1.5">
                                <button
                                    onClick={() => deleteLastScore('home')}
                                    disabled={isProcessing}
                                    className="w-7 h-7 rounded-lg bg-slate-700 flex items-center justify-center hover:bg-red-500/20 transition-colors disabled:opacity-50 text-sm"
                                    title="Delete last goal"
                                >
                                    -
                                </button>
                                <button
                                    onClick={() => setGoalFlow({ step: 'scorer', side: 'home' })}
                                    disabled={isProcessing}
                                    className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center text-white hover:scale-110 transition-transform disabled:opacity-50 text-sm"
                                >
                                    +
                                </button>
                            </div>
                        </div>
                        <div className="flex-1 bg-slate-800/50 p-2.5 rounded-xl flex items-center justify-between gap-2 overflow-hidden">
                            <span className="font-bold text-[11px] leading-tight truncate flex-1 text-right" title={awayTeam?.name}>{awayTeam?.name}</span>
                            <div className="flex gap-1.5">
                                <button
                                    onClick={() => deleteLastScore('away')}
                                    disabled={isProcessing}
                                    className="w-7 h-7 rounded-lg bg-slate-700 flex items-center justify-center hover:bg-red-500/20 transition-colors disabled:opacity-50 text-sm"
                                    title="Delete last goal"
                                >
                                    -
                                </button>
                                <button
                                    onClick={() => setGoalFlow({ step: 'scorer', side: 'away' })}
                                    disabled={isProcessing}
                                    className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center text-white hover:scale-110 transition-transform disabled:opacity-50 text-sm"
                                >
                                    +
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Goal Wizard Modal */}
                    <AnimatePresence>
                        {goalFlow && (
                            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
                                <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-3xl p-6 shadow-2xl scale-100 animate-in zoom-in-95 duration-200 flex flex-col max-h-[80vh]">
                                    <div className="flex justify-between items-center mb-6 shrink-0">
                                        <div>
                                            <h4 className="font-black text-xl text-white">
                                                {goalFlow.step === 'scorer' ? 'Who scored?' : 'Who assisted?'}
                                            </h4>
                                            <p className="text-slate-400 text-sm font-medium">
                                                {goalFlow.side === 'home' ? homeTeam?.name : awayTeam?.name}
                                            </p>
                                        </div>
                                        <button
                                            onClick={() => setGoalFlow(null)}
                                            className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:bg-slate-700 hover:text-white transition-colors"
                                        >
                                            <X className="w-5 h-5" />
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 overflow-y-auto pr-2 custom-scrollbar">
                                        {goalFlow.step === 'assist' && (
                                            <button
                                                onClick={() => recordGoalSequence(goalFlow.scorerId!, null)}
                                                disabled={isProcessing}
                                                className="bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white p-4 rounded-2xl font-bold text-sm transition-all border border-dashed border-slate-700 hover:border-slate-600 flex flex-col items-center gap-2 min-h-[100px] justify-center"
                                            >
                                                <span className="block w-10 h-10 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center">
                                                    <X className="w-5 h-5" />
                                                </span>
                                                <span className="truncate w-full text-center">No Assist</span>
                                            </button>
                                        )}

                                        {Object.values((goalFlow.side === 'home' ? homeTeam : awayTeam).players)
                                            .filter(p => goalFlow.step === 'scorer' || p.id !== goalFlow.scorerId)
                                            .map(player => (
                                                <button
                                                    key={player.id}
                                                    onClick={() => {
                                                        if (goalFlow.step === 'scorer') {
                                                            setGoalFlow({ ...goalFlow, step: 'assist', scorerId: player.id });
                                                        } else {
                                                            recordGoalSequence(goalFlow.scorerId!, player.id);
                                                        }
                                                    }}
                                                    disabled={isProcessing}
                                                    className="bg-slate-800 hover:bg-primary hover:text-white text-slate-200 p-4 rounded-2xl font-bold text-sm transition-all border border-slate-700 hover:border-primary flex flex-col items-center gap-2 group min-h-[100px] justify-center"
                                                >
                                                    <span className="block w-10 h-10 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center group-hover:border-white/20 text-sm font-black text-slate-500 group-hover:text-white transition-colors">
                                                        {(player as any).number || '#'}
                                                    </span>
                                                    <span className="truncate w-full text-center leading-tight">{player.name}</span>
                                                </button>
                                            ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </AnimatePresence>
                </section>
            </div>

            {/* Match Events Feed */}
            <section className="space-y-3">
                <h3 className="text-lg font-bold px-2">Match Events</h3>
                <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                    {Object.entries(match.events || {}).reverse().map(([eventId, event]: [string, any]) => {
                        const isEditing = editingEvent?.id === eventId;
                        // Helper to get player name safely
                        const getPlayerName = (tId: string, pId: string) => teams[tId]?.players[pId]?.name || 'Unknown';

                        return (
                            <div key={eventId} className="flex items-center gap-3 p-3 border-b border-slate-800 last:border-0 group min-h-[64px]">
                                <div className={cn("p-1.5 rounded-md shrink-0", event.type === 'goal' ? "bg-primary/10 text-primary" : "bg-blue-500/10 text-blue-500")}>
                                    {event.type === 'goal' ? <Goal className="w-4 h-4" /> : <Star className="w-4 h-4" />}
                                </div>

                                {isEditing ? (
                                    <div className="flex-1 flex flex-col gap-2">
                                        {/* Edit Scorer */}
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] text-slate-500 w-12 shrink-0">Scorer:</span>
                                            <select
                                                value={editingEvent.event.playerId}
                                                onChange={(e) => setEditingEvent({ ...editingEvent, event: { ...editingEvent.event, playerId: e.target.value } })}
                                                className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs outline-none focus:border-primary"
                                            >
                                                {Object.values(teams[event.teamId]?.players || {}).map(p => (
                                                    <option key={p.id} value={p.id}>{p.name}</option>
                                                ))}
                                            </select>
                                        </div>

                                        {/* Edit Assist */}
                                        {event.type === 'goal' && (
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] text-slate-500 w-12 shrink-0">Assist:</span>
                                                <select
                                                    value={editingEvent.event.assistId || ''}
                                                    onChange={(e) => setEditingEvent({ ...editingEvent, event: { ...editingEvent.event, assistId: e.target.value || null } })}
                                                    className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs outline-none focus:border-primary"
                                                >
                                                    <option value="">No Assist</option>
                                                    {Object.values(teams[event.teamId]?.players || {})
                                                        .filter(p => p.id !== editingEvent.event.playerId) // Cannot assist self
                                                        .map(p => (
                                                            <option key={p.id} value={p.id}>{p.name}</option>
                                                        ))}
                                                </select>
                                            </div>
                                        )}

                                        <div className="flex gap-2 mt-1">
                                            <button
                                                onClick={() => editEvent(eventId, event, editingEvent.event.playerId, editingEvent.event.assistId)}
                                                className="flex-1 py-1.5 bg-primary text-white text-[10px] font-bold rounded-md hover:bg-primary/90 transition-colors"
                                            >
                                                Save Changes
                                            </button>
                                            <button
                                                onClick={() => setEditingEvent(null)}
                                                className="px-3 py-1.5 bg-slate-800 text-slate-400 text-[10px] font-bold rounded-md hover:text-white transition-colors border border-slate-700 hover:border-slate-600"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <div className="flex-1 min-w-0">
                                            <div className="font-bold text-sm truncate flex items-center gap-2">
                                                {getPlayerName(event.teamId, event.playerId)}
                                                {event.assistId && (
                                                    <span className="text-[10px] text-slate-500 font-normal border border-slate-700 rounded-md px-1.5 py-0.5 ml-1">
                                                        Asst: {getPlayerName(event.teamId, event.assistId)}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-[10px] text-slate-500 uppercase tracking-widest truncate">{event.type} • {teams[event.teamId]?.name}</div>
                                        </div>
                                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button
                                                onClick={() => setEditingEvent({ id: eventId, event })}
                                                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition-all"
                                                title="Edit Event"
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => deleteEvent(eventId, event)}
                                                className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-md transition-all"
                                                title="Delete Event"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>
                        );
                    })}
                    {Object.keys(match.events || {}).length === 0 && <div className="p-8 text-center text-sm text-slate-500 italic">No events logged yet</div>}
                </div>
            </section>
        </div>
    );
}
