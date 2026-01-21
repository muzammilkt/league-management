import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { DataProvider } from './lib/DataContext';
import Layout from './components/Layout';

// Pages (to be created)
import Home from './pages/Home.tsx';
import Fixtures from './pages/Fixtures.tsx';
import Stats from './pages/Stats.tsx';
import TeamDetails from './pages/TeamDetails.tsx';
import Teams from './pages/Teams.tsx';
import Login from './pages/Login.tsx';
import AdminDashboard from './pages/Admin/Dashboard.tsx';
import TeamManager from './pages/Admin/TeamManager.tsx';
import MatchControl from './pages/Admin/MatchControl.tsx';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { currentUser, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-slate-400 animate-pulse font-medium">Verifying access...</p>
      </div>
    );
  }

  if (!currentUser || !isAdmin) return <Navigate to="/login" />;

  return <>{children}</>;
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <DataProvider>
          <Layout>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/fixtures" element={<Fixtures />} />
              <Route path="/stats" element={<Stats />} />
              <Route path="/teams" element={<Teams />} />
              <Route path="/teams/:id" element={<TeamDetails />} />
              <Route path="/login" element={<Login />} />

              {/* Admin Routes */}
              <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
              <Route path="/admin/teams" element={<ProtectedRoute><TeamManager /></ProtectedRoute>} />
              <Route path="/admin/match-control/:id" element={<ProtectedRoute><MatchControl /></ProtectedRoute>} />

              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </Layout>
        </DataProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
