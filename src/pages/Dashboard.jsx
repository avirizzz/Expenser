import React, { useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useCollection } from '../hooks/useFirestore';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { TrendingUp, TrendingDown, AlertCircle } from 'lucide-react';

export default function Dashboard() {
    const { currentUser } = useAuth();
    // Fetch all transactions (optimized query would be better, but fetching all ok for MVP)
    const { documents: transactions, loading: txLoading } = useCollection('transactions', currentUser, ['date', 'desc']);
    const { documents: budgets } = useCollection('budgets', currentUser);
    const { documents: categories } = useCollection('categories', currentUser);
    const { documents: wallets } = useCollection('wallets', currentUser);

    const stats = useMemo(() => {
        const today = new Date().toDateString();
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonth = lastMonthDate.getMonth();
        const lastMonthYear = lastMonthDate.getFullYear();

        let spentToday = 0;
        let spentMonth = 0;
        let spentLastMonth = 0;
        let categorySpend = {};

        transactions.forEach(t => {
            const d = new Date(t.date);
            const amount = parseFloat(t.amount);

            if (t.type === 'expense') {
                // Today
                if (d.toDateString() === today) {
                    spentToday += amount;
                }

                // This Month
                if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
                    spentMonth += amount;

                    // Category Breakdown
                    if (t.categoryId) {
                        categorySpend[t.categoryId] = (categorySpend[t.categoryId] || 0) + amount;
                    }
                }

                // Last Month
                if (d.getMonth() === lastMonth && d.getFullYear() === lastMonthYear) {
                    spentLastMonth += amount;
                }
            }
        });

        return { spentToday, spentMonth, spentLastMonth, categorySpend };
    }, [transactions]);

    const chartData = useMemo(() => {
        return Object.keys(stats.categorySpend).map(catId => {
            const cat = categories.find(c => c.id === catId);
            return {
                name: cat ? cat.name : 'Uncategorized',
                amount: stats.categorySpend[catId],
                color: 'var(--accent-primary)' // Could be dynamic
            };
        }).sort((a, b) => b.amount - a.amount).slice(0, 5); // Top 5
    }, [stats.categorySpend, categories]);

    // Budget Progress
    const budgetProgress = useMemo(() => {
        return budgets.map(b => {
            const spent = b.categoryId
                ? (stats.categorySpend[b.categoryId] || 0)
                : stats.spentMonth; // If categoryId is null, it's total budget

            const catName = b.categoryId
                ? (categories.find(c => c.id === b.categoryId)?.name || 'Unknown')
                : 'Total Budget';

            return {
                ...b,
                catName,
                spent,
                percent: Math.min((spent / b.amount) * 100, 100)
            };
        });
    }, [budgets, stats, categories]);

    if (txLoading) {
        return <div className="container"><p>Loading dashboard...</p></div>
    }

    return (
        <div className="container">
            {/* Header */}
            <div style={{ marginBottom: '2rem' }}>
                <h2 style={{ color: 'var(--text-primary)' }}>Dashboard</h2>
                <p style={{ color: 'var(--text-secondary)' }}>Overview for {new Date().toLocaleString('default', { month: 'long' })}</p>
            </div>

            {/* Stats Grid */}
            <div style={{
                display: 'grid',
                gap: '1rem',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                marginBottom: '2rem'
            }}>
                <div className="card" style={{ background: 'var(--bg-secondary)' }}>
                    <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Today's Spend</h3>
                    <p style={{ fontSize: '1.75rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>₹{stats.spentToday.toLocaleString()}</p>
                </div>
                <div className="card">
                    <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>This Month</h3>
                    <p style={{ fontSize: '1.75rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>₹{stats.spentMonth.toLocaleString()}</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem', fontSize: '0.8rem' }}>
                        {stats.spentMonth > stats.spentLastMonth ? (
                            <span style={{ color: 'var(--danger)', display: 'flex', alignItems: 'center' }}>
                                <TrendingUp size={14} style={{ marginRight: '2px' }} />
                                {stats.spentLastMonth > 0 ? (((stats.spentMonth - stats.spentLastMonth) / stats.spentLastMonth) * 100).toFixed(0) : '100'}% more than last month
                            </span>
                        ) : (
                            <span style={{ color: 'var(--success)', display: 'flex', alignItems: 'center' }}>
                                <TrendingDown size={14} style={{ marginRight: '2px' }} />
                                Less than last month
                            </span>
                        )}
                    </div>
                </div>
            </div>
            {/* Accounts Overview */}
            <div style={{ marginBottom: '2rem' }}>
                <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>Accounts Overview</h3>
                <div style={{
                    display: 'grid',
                    gap: '1rem',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                }}>
                    {wallets.map(w => {
                        const saved = w.saved || 0;
                        const available = w.balance;
                        const total = available + saved;
                        return (
                            <div key={w.id} className="card" style={{ padding: '1rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                                    <span style={{ fontWeight: 600 }}>{w.name}</span>
                                    <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 'bold' }}>₹{total.toLocaleString()}</span>
                                </div>
                                <div style={{ display: 'flex', fontSize: '0.8rem', gap: '0.5rem' }}>
                                    <div style={{ flex: 1, padding: '0.5rem', background: 'rgba(34, 197, 94, 0.1)', borderRadius: '4px', color: 'var(--success)' }}>
                                        <div style={{ fontSize: '0.7rem', opacity: 0.8 }}>Available</div>
                                        <div>₹{available.toLocaleString()}</div>
                                    </div>
                                    <div style={{ flex: 1, padding: '0.5rem', background: 'rgba(245, 158, 11, 0.1)', borderRadius: '4px', color: '#f59e0b' }}>
                                        <div style={{ fontSize: '0.7rem', opacity: 0.8 }}>Saved</div>
                                        <div>₹{saved.toLocaleString()}</div>
                                        <div style={{ fontSize: '0.65rem', marginTop: '2px', opacity: 0.8 }}>
                                            (Free: ₹{(saved - (w.committed || 0)).toLocaleString()})
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Chart & Budgets Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>

                {/* Spending Chart */}
                <div className="card">
                    <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Top Spending Categories</h3>
                    <div style={{ height: '250px', width: '100%' }}>
                        {chartData.length > 0 ? (
                            <ResponsiveContainer>
                                <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 30, left: 10, bottom: 0 }}>
                                    <XAxis type="number" hide />
                                    <YAxis type="category" dataKey="name" width={100} tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: 'var(--bg-tertiary)', border: 'none', borderRadius: '8px' }}
                                        itemStyle={{ color: 'var(--text-primary)' }}
                                        cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                                    />
                                    <Bar dataKey="amount" radius={[0, 4, 4, 0]} barSize={20}>
                                        {chartData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={index === 0 ? 'var(--accent-primary)' : '#52525b'} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                                No data yet
                            </div>
                        )}
                    </div>
                </div>

                {/* Budgets */}
                <div className="card">
                    <h3 style={{ marginBottom: '1.5rem', fontSize: '1rem' }}>Budgets</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        {budgetProgress.map(b => (
                            <div key={b.id}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.9rem' }}>
                                    <span>{b.catName}</span>
                                    <span>₹{b.spent} / ₹{b.amount}</span>
                                </div>
                                <div style={{
                                    height: '8px',
                                    backgroundColor: 'var(--bg-tertiary)',
                                    borderRadius: '4px',
                                    overflow: 'hidden'
                                }}>
                                    <div style={{
                                        height: '100%',
                                        width: `${b.percent}%`,
                                        backgroundColor: b.percent > 90 ? 'var(--danger)' : (b.percent > 70 ? 'var(--warning)' : 'var(--success)'),
                                        borderRadius: '4px',
                                        transition: 'width 0.5s ease'
                                    }} />
                                </div>
                            </div>
                        ))}
                        {budgetProgress.length === 0 && (
                            <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>No budgets set. Go to Settings.</p>
                        )}
                    </div>
                </div>
            </div>

            {/* Recent Transactions List (Mini) */}
            <div style={{ marginTop: '2rem' }}>
                <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>Recent Activity</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {transactions.slice(0, 5).map(t => (
                        <div key={t.id} className="card" style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <p style={{ fontWeight: 600 }}>{t.note || (t.categoryId ? categories.find(c => c.id === t.categoryId)?.name : 'Untitled')}</p>
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{new Date(t.date).toLocaleDateString()}</p>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <p style={{
                                    fontWeight: 'bold',
                                    color: t.type === 'income' ? 'var(--success)' : (t.type === 'transfer' ? 'var(--text-primary)' : 'var(--text-primary)')
                                }}>
                                    {t.type === 'expense' ? '-' : '+'}{t.type === 'transfer' ? '' : '₹'}{t.amount}
                                </p>
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t.type}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
