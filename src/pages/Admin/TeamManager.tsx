import { useState } from 'react';
import { useData } from '../../lib/DataContext';
import { db, storage } from '../../lib/firebase';
import { ref, set, push, remove } from 'firebase/database';
import { ref as sRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Plus, Trash2, Upload, UserPlus } from 'lucide-react';
import Loading from '../../components/Loading';

export default function TeamManager() {
    const { teams, loading } = useData();

    if (loading) return <Loading />;

    const [newTeamName, setNewTeamName] = useState('');
    const [uploading, setUploading] = useState(false);
    const [adding, setAdding] = useState(false);

    const addTeam = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (!newTeamName.trim() || Object.keys(teams).length >= 6 || adding) return;

        setAdding(true);
        try {
            console.log('Adding team:', newTeamName);
            const teamsRef = ref(db, 'teams');
            const newTeamRef = push(teamsRef);
            await set(newTeamRef, {
                id: newTeamRef.key,
                name: newTeamName.trim(),
                players: {},
                stats: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0 }
            });
            console.log('Team added successfully');
            setNewTeamName('');
        } catch (err) {
            console.error('Error adding team:', err);
            alert('Failed to add team. Check console for details.');
        } finally {
            setAdding(false);
        }
    };

    const deleteTeam = async (id: string) => {
        if (confirm('Delete team and all its players?')) {
            await remove(ref(db, `teams/${id}`));
        }
    };

    const handleLogoUpload = async (teamId: string, file: File) => {
        setUploading(true);
        try {
            const storageRef = sRef(storage, `logos/${teamId}`);
            await uploadBytes(storageRef, file);
            const url = await getDownloadURL(storageRef);
            await set(ref(db, `teams/${teamId}/logoUrl`), url);
        } catch (err) {
            console.error(err);
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold">Team Management</h1>
                    <p className="text-slate-500 text-sm">Add up to 6 teams for the tournament</p>
                </div>
                {Object.keys(teams).length < 6 && (
                    <form onSubmit={addTeam} className="flex gap-2">
                        <input
                            type="text"
                            value={newTeamName}
                            onChange={(e) => setNewTeamName(e.target.value)}
                            placeholder="Enter Team Name"
                            disabled={adding}
                            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 text-sm"
                        />
                        <button
                            type="submit"
                            disabled={adding || !newTeamName.trim()}
                            className="bg-primary text-white p-2 rounded-lg hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100"
                        >
                            {adding ? <div className="w-5 h-5 border-2 border-white border-t-transparent animate-spin rounded-full" /> : <Plus className="w-5 h-5" />}
                        </button>
                    </form>
                )}
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                {Object.values(teams).map((team) => (
                    <TeamCard
                        key={team.id}
                        team={team}
                        onDelete={() => deleteTeam(team.id)}
                        onUploadLogo={(file: File) => handleLogoUpload(team.id, file)}
                        uploading={uploading}
                    />
                ))}
            </div>
        </div>
    );
}

function TeamCard({ team, onDelete, onUploadLogo, uploading }: any) {
    const [playerName, setPlayerName] = useState('');

    const addPlayer = async () => {
        if (!playerName) return;
        const playersRef = ref(db, `teams/${team.id}/players`);
        const newPlayerRef = push(playersRef);
        await set(newPlayerRef, {
            id: newPlayerRef.key,
            name: playerName,
            goals: 0,
            assists: 0
        });
        setPlayerName('');
    };

    const deletePlayer = async (pId: string) => {
        await remove(ref(db, `teams/${team.id}/players/${pId}`));
    };

    return (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl relative overflow-hidden group">
            <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                    <div className="relative group/logo">
                        <div className="w-12 h-12 bg-slate-800 rounded-xl flex items-center justify-center border border-slate-700 overflow-hidden">
                            {team.logoUrl ? (
                                <img src={team.logoUrl} className="w-full h-full object-contain" alt="" />
                            ) : (
                                <Upload className="text-slate-600 w-5 h-5" />
                            )}
                        </div>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => e.target.files?.[0] && onUploadLogo(e.target.files[0])}
                            className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                        {uploading && <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-xl"><div className="w-4 h-4 border-2 border-white border-t-transparent animate-spin rounded-full" /></div>}
                    </div>
                    <h3 className="text-lg font-bold">{team.name}</h3>
                </div>
                <button onClick={onDelete} className="text-slate-600 hover:text-red-500 transition-colors">
                    <Trash2 className="w-4 h-4" />
                </button>
            </div>

            <div className="space-y-3">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        placeholder="Add Player Name"
                        className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm focus:outline-none"
                    />
                    <button onClick={addPlayer} className="bg-slate-800 hover:bg-slate-700 p-1.5 rounded-lg border border-slate-700">
                        <UserPlus className="w-4 h-4" />
                    </button>
                </div>

                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-2 custom-scrollbar">
                    {Object.values(team.players || {}).map((player: any) => (
                        <div key={player.id} className="flex items-center justify-between bg-slate-800/50 p-2.5 rounded-lg group/player">
                            <span className="text-xs font-medium">{player.name}</span>
                            <button
                                onClick={() => deletePlayer(player.id)}
                                className="opacity-0 group-player/player:opacity-100 hover:text-red-500 transition-all"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                    {Object.keys(team.players || {}).length === 0 && (
                        <div className="text-center py-4 text-xs text-slate-600 italic">No players added</div>
                    )}
                </div>
            </div>
        </div>
    );
}
