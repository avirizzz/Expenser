import React, { useState, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useCollection } from '../hooks/useFirestore';
import { Plus, Info, AlertTriangle, CheckCircle } from 'lucide-react';
import Modal from '../components/Modal';
import BudgetManager from '../components/BudgetManager';

export default function Budgets() {
    const { currentUser } = useAuth();
    const { documents: categories } = useCollection('categories', currentUser);
    const { documents: budgets } = useCollection('budgets', currentUser);
    const { documents: transactions } = useCollection('transactions', currentUser);

    const [showManageModal, setShowManageModal] = useState(false);

    // Helper to get spending for a category in the current month
    const getCategorySpend = (categoryId) => {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        return transactions
            .filter(t =>
                t.categoryId === categoryId &&
                t.type === 'expense' &&
                new Date(t.date) >= startOfMonth
            )
            .reduce((sum, t) => sum + parseFloat(t.amount), 0);
    };

    const budgetAnalysis = useMemo(() => {
        const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
        const currentDay = new Date().getDate();

        return budgets.map(budget => {
            const category = categories.find(c => c.id === budget.categoryId);
            const spent = getCategorySpend(budget.categoryId);
            const remaining = budget.amount - spent;
            const progress = Math.min((spent / budget.amount) * 100, 100);

            // Projection
            const dailyAvg = currentDay > 0 ? spent / currentDay : 0;
            const projected = dailyAvg * daysInMonth;
            const status = projected > budget.amount ? 'danger' : (progress > 80 ? 'warning' : 'success');

            return {
                ...budget,
                categoryName: category?.name || 'Unknown',
                spent,
                remaining,
                progress,
                projected,
                status
            };
        });
    }, [budgets, categories, transactions]);

    const totalBudget = useMemo(() => budgets.reduce((acc, b) => acc + parseFloat(b.amount), 0), [budgets]);
    const totalSpent = useMemo(() => budgetAnalysis.reduce((acc, b) => acc + b.spent, 0), [budgetAnalysis]);

    return (
        <div className="container" style={{ paddingBottom: '80px' }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>Monthly Budgets</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Plan and track your expenses</p>
                </div>
                <button
                    className="btn btn-primary"
                    onClick={() => setShowManageModal(true)}
                    style={{ padding: '0.5rem 1rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}
                >
                    <Plus size={18} /> Manage
                </button>
            </div>

            {/* Summary Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                <div className="card">
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Total Budget</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>₹{totalBudget.toLocaleString()}</div>
                </div>
                <div className="card">
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Total Spent</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: totalSpent > totalBudget ? 'var(--danger)' : 'white' }}>
                        ₹{totalSpent.toLocaleString()}
                    </div>
                </div>
                <div className="card">
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Remaining</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--success)' }}>
                        ₹{Math.max(0, totalBudget - totalSpent).toLocaleString()}
                    </div>
                </div>
            </div>

            {/* Budget List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {budgetAnalysis.length === 0 ? (
                    <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                        <p style={{ color: 'var(--text-secondary)' }}>No budgets set.</p>
                        <button onClick={() => setShowManageModal(true)} style={{ marginTop: '1rem', color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer' }}>
                            Set your first budget
                        </button>
                    </div>
                ) : (
                    budgetAnalysis.map(item => (
                        <div key={item.id} className="card">
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                                <h4 style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{item.categoryName}</h4>
                                <div style={{ textAlign: 'right' }}>
                                    <span style={{ fontWeight: 'bold' }}>₹{item.spent.toLocaleString()}</span>
                                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}> / ₹{item.amount.toLocaleString()}</span>
                                </div>
                            </div>

                            {/* Progress Bar */}
                            <div style={{ width: '100%', height: '8px', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden', marginBottom: '1rem' }}>
                                <div style={{
                                    width: `${item.progress}%`,
                                    height: '100%',
                                    background: item.status === 'danger' ? 'var(--danger)' : (item.status === 'warning' ? '#f59e0b' : 'var(--success)'),
                                    transition: 'width 0.5s ease'
                                }} />
                            </div>

                            {/* Insights / Projection */}
                            <div style={{
                                display: 'flex',
                                gap: '0.75rem',
                                fontSize: '0.85rem',
                                padding: '0.75rem',
                                background: 'var(--bg-primary)',
                                borderRadius: 'var(--radius-sm)',
                                alignItems: 'start'
                            }}>
                                {item.status === 'danger' ? (
                                    <AlertTriangle size={16} color="var(--danger)" style={{ marginTop: '2px', flexShrink: 0 }} />
                                ) : item.status === 'warning' ? (
                                    <Info size={16} color="#f59e0b" style={{ marginTop: '2px', flexShrink: 0 }} />
                                ) : (
                                    <CheckCircle size={16} color="var(--success)" style={{ marginTop: '2px', flexShrink: 0 }} />
                                )}

                                <div>
                                    {item.status === 'danger'
                                        ? <span style={{ color: 'var(--danger)' }}>Projected to overspend by ₹{(item.projected - item.amount).toFixed(0)}.</span>
                                        : item.status === 'warning'
                                            ? <span style={{ color: '#f59e0b' }}>You're using 80% of this budget. Careful!</span>
                                            : <span style={{ color: 'var(--success)' }}>On track. Projected spend: ₹{item.projected.toFixed(0)}.</span>
                                    }
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <Modal isOpen={showManageModal} onClose={() => setShowManageModal(false)} title="Manage Budgets">
                <BudgetManager onClose={() => setShowManageModal(false)} />
            </Modal>
        </div>
    );
}
