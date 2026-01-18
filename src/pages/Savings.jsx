import React, { useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useCollection } from '../hooks/useFirestore';
import { IndianRupee, TrendingUp, PiggyBank } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function Savings() {
    const { currentUser } = useAuth();
    const { documents: goals } = useCollection('goals', currentUser);
    const { documents: wallets } = useCollection('wallets', currentUser); // Fetch Wallets
    const { documents: transactions, loading: txLoading } = useCollection('transactions', currentUser, ['date', 'desc']);

    // Calculate detailed savings stats
    const stats = useMemo(() => {
        // True Total Saved comes from Wallets (sum of 'saved' field)
        const totalSaved = wallets.reduce((acc, curr) => acc + (curr.saved || 0), 0);

        // Total Committed comes from Wallets (sum of 'committed' field)
        const totalCommitted = wallets.reduce((acc, curr) => acc + (curr.committed || 0), 0);

        const uncommitted = totalSaved - totalCommitted;
        const totalTarget = goals.reduce((acc, curr) => acc + curr.targetAmount, 0);

        // Filter savings transactions
        const savingTxs = transactions.filter(t => t.type === 'savings');

        // Monthly Savings Data for Chart
        const monthlyData = {};
        savingTxs.forEach(t => {
            const date = new Date(t.date);
            const key = `${date.toLocaleString('default', { month: 'short' })} ${date.getFullYear()}`;
            monthlyData[key] = (monthlyData[key] || 0) + parseFloat(t.amount);
        });

        const chartData = Object.entries(monthlyData).map(([name, amount]) => ({
            name,
            amount
        })).slice(-6); // Last 6 months

        return { totalSaved, totalCommitted, uncommitted, totalTarget, savingTxs, chartData };
    }, [goals, transactions, wallets]);

    if (txLoading) return <div className="container">Loading...</div>;

    return (
        <div className="container">
            <div style={{ marginBottom: '2rem' }}>
                <h2 style={{ color: 'var(--text-primary)' }}>Savings</h2>
                <p style={{ color: 'var(--text-secondary)' }}>Track your progress towards financial freedom</p>
            </div>

            {/* Overview Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                {/* Total Saved */}
                <div className="card" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', color: 'white', border: 'none' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                            <p style={{ rgba: 'rgba(255,255,255,0.8)', fontSize: '0.9rem', marginBottom: '0.25rem' }}>Total Saved</p>
                            <h3 style={{ fontSize: '1.75rem', fontWeight: 'bold' }}>₹{(stats.totalSaved || 0).toLocaleString()}</h3>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.2)', padding: '0.5rem', borderRadius: '50%' }}>
                            <PiggyBank size={20} color="white" />
                        </div>
                    </div>
                    <div style={{ marginTop: '1rem', fontSize: '0.9rem', opacity: 0.9 }}>
                        {stats.uncommitted > 0 ? `₹${stats.uncommitted.toLocaleString()} available to allocate` : 'All savings allocated!'}
                    </div>
                </div>

                {/* Uncommitted / Free */}
                <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.25rem' }}>Uncommitted</p>
                            <h3 style={{ fontSize: '1.75rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>₹{(stats.uncommitted || 0).toLocaleString()}</h3>
                        </div>
                        <div style={{ background: 'var(--bg-tertiary)', padding: '0.5rem', borderRadius: '50%' }}>
                            <IndianRupee size={20} color="var(--text-primary)" />
                        </div>
                    </div>
                    <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        Available for new goals
                    </div>
                </div>

                {/* Goal Committed */}
                <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.25rem' }}>Goal Committed</p>
                            <h3 style={{ fontSize: '1.75rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>₹{(stats.totalCommitted || 0).toLocaleString()}</h3>
                        </div>
                        <div style={{ background: 'var(--bg-tertiary)', padding: '0.5rem', borderRadius: '50%' }}>
                            <TrendingUp size={20} color="var(--success)" />
                        </div>
                    </div>
                    <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {stats.totalTarget > 0 ? `${((stats.totalCommitted / stats.totalTarget) * 100).toFixed(1)}% of total goal targets` : 'No active goals'}
                    </div>
                </div>
            </div>

            {/* Charts Section */}
            <div className="card" style={{ marginBottom: '2rem' }}>
                <h3 style={{ marginBottom: '1.5rem', fontWeight: 'bold' }}>Savings Trend</h3>
                <div style={{ height: '300px', width: '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats.chartData}>
                            <XAxis
                                dataKey="name"
                                stroke="var(--text-secondary)"
                                fontSize={12}
                                tickLine={false}
                                axisLine={false}
                            />
                            <YAxis
                                stroke="var(--text-secondary)"
                                fontSize={12}
                                tickLine={false}
                                axisLine={false}
                                tickFormatter={(value) => `₹${value}`}
                            />
                            <Tooltip
                                contentStyle={{ background: 'var(--bg-secondary)', border: 'none', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                itemStyle={{ color: 'var(--text-primary)' }}
                            />
                            <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                                {stats.chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill="#f59e0b" />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}
