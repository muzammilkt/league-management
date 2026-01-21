import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { Trophy, Mail, Lock, Loader2 } from 'lucide-react';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();
    const { currentUser, isAdmin } = useAuth();

    useEffect(() => {
        // If already logged in as admin, redirect
        if (currentUser && isAdmin) {
            navigate('/admin');
        }
    }, [currentUser, isAdmin, navigate]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await signInWithEmailAndPassword(auth, email, password);
            // Redirection will happen via useEffect above once AuthContext updates
        } catch (err: any) {
            setError(err.message || 'Failed to login');
            setLoading(false);
        }
    };

    return (
        <div className="max-w-md mx-auto mt-10 p-6 bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl">
            <div className="flex flex-col items-center text-center mb-6">
                <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center mb-3 shadow-lg shadow-primary/30">
                    <Trophy className="text-white w-6 h-6" />
                </div>
                <h1 className="text-xl font-bold">Admin Portal</h1>
                <p className="text-slate-400 mt-1 text-sm">Sign in to manage the tournament</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
                <div>
                    <label className="block text-xs font-medium text-slate-400 mb-2">Email Address</label>
                    <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg py-2.5 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all text-sm"
                            placeholder="admin@league.com"
                            required
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-medium text-slate-400 mb-2">Password</label>
                    <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg py-2.5 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all text-sm"
                            placeholder="••••••••"
                            required
                        />
                    </div>
                </div>

                {error && (
                    <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-4 rounded-xl text-sm">
                        {error}
                    </div>
                )}

                {currentUser && !isAdmin && !loading && (
                    <div className="bg-amber-500/10 border border-amber-500/50 text-amber-500 p-4 rounded-xl text-sm flex flex-col gap-2">
                        <span>Account logged in but does not have admin privileges. Contact the system administrator.</span>
                    </div>
                )}

                <button
                    type="submit"
                    disabled={loading || (!!currentUser && !isAdmin)}
                    className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-3 rounded-lg shadow-lg shadow-primary/20 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
                >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (currentUser && !isAdmin ? 'Unauthorized' : 'Sign In')}
                </button>
            </form>
        </div>
    );
}
