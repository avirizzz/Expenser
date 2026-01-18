import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Wallets from './pages/Wallets';
import Goals from './pages/Goals';
import AddTransaction from './pages/AddTransaction';
import Settings from './pages/Settings';

import Budgets from './pages/Budgets';
import Investments from './pages/Investments';
import Savings from './pages/Savings';
import Transactions from './pages/Transactions';
import Profile from './pages/Profile';

function PrivateRoute({ children }) {
    const { currentUser } = useAuth();
    return currentUser ? <Layout>{children}</Layout> : <Navigate to="/login" />;
}

function App() {
    return (
        <Router>
            <AuthProvider>
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />

                    <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
                    <Route path="/wallets" element={<PrivateRoute><Wallets /></PrivateRoute>} />

                    {/* New Routes */}
                    <Route path="/budgets" element={<PrivateRoute><Budgets /></PrivateRoute>} />
                    <Route path="/investments" element={<PrivateRoute><Investments /></PrivateRoute>} />
                    <Route path="/savings" element={<PrivateRoute><Savings /></PrivateRoute>} />
                    <Route path="/transactions" element={<PrivateRoute><Transactions /></PrivateRoute>} />
                    <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />

                    <Route path="/goals" element={<PrivateRoute><Goals /></PrivateRoute>} />
                    <Route path="/add" element={<PrivateRoute><AddTransaction /></PrivateRoute>} />
                    <Route path="/settings" element={<PrivateRoute><Settings /></PrivateRoute>} />
                </Routes>
            </AuthProvider>
        </Router>
    );
}

export default App;
