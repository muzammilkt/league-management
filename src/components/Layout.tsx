import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { Trophy, Calendar, BarChart3, Users, Settings, LogOut, Menu, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';

export default function Layout({ children }: { children: React.ReactNode }) {
    const { currentUser, isAdmin } = useAuth();
    const location = useLocation();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
    const scrollPositions = React.useRef<Record<string, number>>({});
    const pathnameRef = React.useRef(location.pathname);
    pathnameRef.current = location.pathname;

    // Restore scroll position when route changes
    React.useLayoutEffect(() => {
        const savedPosition = scrollPositions.current[location.pathname] || 0;
        window.scrollTo(0, savedPosition);
    }, [location.pathname]);

    // Save scroll position on scroll
    React.useEffect(() => {
        const currentPath = location.pathname;
        const handleScroll = () => {
            // Ignore scroll events if the path has changed (prevents overwriting with 0 on unmount)
            if (pathnameRef.current !== currentPath) return;
            scrollPositions.current[currentPath] = window.scrollY;
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, [location.pathname]);

    const navigation = [
        { name: 'Home', href: '/', icon: Trophy },
        { name: 'Fixtures', href: '/fixtures', icon: Calendar },
        { name: 'Stats', href: '/stats', icon: BarChart3 },
        { name: 'Teams', href: '/teams', icon: Users },
    ];

    const adminNavigation = isAdmin ? [
        { name: 'Dashboard', href: '/admin', icon: Settings },
    ] : [];

    const handleLogout = () => signOut(auth);

    return (
        <div className="min-h-screen bg-background text-slate-100 pb-20 md:pb-0 md:pl-64">
            {/* Desktop Sidebar */}
            <aside className="hidden md:flex flex-col w-60 fixed inset-y-0 left-0 bg-slate-900 border-r border-slate-800">
                <div className="p-5 flex items-center gap-2.5">
                    <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                        <Trophy className="text-white w-5 h-5" />
                    </div>
                    <span className="font-bold text-lg tracking-tight">Puthur Football League</span>
                </div>

                <nav className="flex-1 px-3 space-y-1 mt-3">
                    {[...navigation, ...adminNavigation].map((item) => (
                        <Link
                            key={item.name}
                            to={item.href}
                            className={cn(
                                "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 text-sm",
                                location.pathname === item.href
                                    ? "bg-primary text-white shadow-lg shadow-primary/20"
                                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                            )}
                        >
                            <item.icon className="w-4 h-4" />
                            <span className="font-medium">{item.name}</span>
                        </Link>
                    ))}
                </nav>

                {currentUser && (
                    <div className="p-3 mt-auto border-t border-slate-800">
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-3 px-3 py-2.5 w-full text-slate-400 hover:bg-slate-800 hover:text-slate-100 rounded-lg transition-colors text-sm"
                        >
                            <LogOut className="w-4 h-4" />
                            <span className="font-medium">Logout</span>
                        </button>
                    </div>
                )}
            </aside>

            {/* Mobile Top Header */}
            <header className="md:hidden sticky top-0 z-50 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Trophy className="text-primary w-5 h-5" />
                    <span className="font-bold text-base">Puthur Football League</span>
                </div>
                <button
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    className="p-1.5 text-slate-400 hover:text-white transition-colors"
                >
                    {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
            </header>

            {/* Mobile Navigation (Menu) */}
            {isMobileMenuOpen && (
                <div className="md:hidden fixed inset-0 z-40 bg-slate-900 pt-16">
                    <nav className="px-5 space-y-3">
                        {[...navigation, ...adminNavigation].map((item) => (
                            <Link
                                key={item.name}
                                to={item.href}
                                onClick={() => setIsMobileMenuOpen(false)}
                                className={cn(
                                    "flex items-center gap-4 px-4 py-3 rounded-xl text-base font-medium",
                                    location.pathname === item.href
                                        ? "bg-primary text-white"
                                        : "text-slate-400"
                                )}
                            >
                                <item.icon className="w-5 h-5" />
                                {item.name}
                            </Link>
                        ))}
                        {currentUser && (
                            <button
                                onClick={() => {
                                    handleLogout();
                                    setIsMobileMenuOpen(false);
                                }}
                                className="flex items-center gap-4 px-4 py-3 w-full text-slate-400 text-base font-medium"
                            >
                                <LogOut className="w-5 h-5" />
                                Logout
                            </button>
                        )}
                    </nav>
                </div>
            )}

            {/* Main Content Area */}
            <main className="p-4 md:p-8 max-w-7xl mx-auto">
                {children}
            </main>

            {/* Mobile Bottom Nav (Persistent) */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-900/90 backdrop-blur-lg border-t border-slate-800 px-2 py-3 flex justify-around items-center z-30">
                {navigation.map((item) => (
                    <Link
                        key={item.name}
                        to={item.href}
                        className={cn(
                            "flex flex-col items-center gap-1 transition-colors",
                            location.pathname === item.href ? "text-primary" : "text-slate-500"
                        )}
                    >
                        <item.icon className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">{item.name}</span>
                    </Link>
                ))}
            </nav>
        </div>
    );
}
