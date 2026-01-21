import { Trophy } from 'lucide-react';

export default function Loading() {
    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] animate-in fade-in duration-300">
            <div className="relative">
                <div className="w-16 h-16 border-4 border-slate-800 border-t-primary rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                    <Trophy className="w-6 h-6 text-slate-700" />
                </div>
            </div>
            <p className="mt-4 text-slate-400 font-medium animate-pulse tracking-wide text-sm uppercase">Loading Data...</p>
        </div>
    );
}
