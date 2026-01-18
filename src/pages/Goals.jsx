import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useCollection, useFirestore } from '../hooks/useFirestore';
import { db } from '../firebase';
import { runTransaction, doc, collection } from 'firebase/firestore';
import { Plus, Target, Trash2 } from 'lucide-react';
import Modal from '../components/Modal';

export default function Goals() {
    const { currentUser } = useAuth();
    const { documents: goals, loading: goalsLoading } = useCollection('goals', currentUser);
    const { documents: wallets } = useCollection('wallets', currentUser);
    const { addDocument, deleteDocument } = useFirestore('goals');

    // Goals Modal
    const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
    const [goalName, setGoalName] = useState('');
    const [targetAmount, setTargetAmount] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Add Money Modal
    const [isAddMoneyOpen, setIsAddMoneyOpen] = useState(false);
    const [selectedGoal, setSelectedGoal] = useState(null);
    const [contributionAmount, setContributionAmount] = useState('');
    const [sourceWalletId, setSourceWalletId] = useState('');

    const handleCreateGoal = async (e) => {
        e.preventDefault();
        if (!goalName || !targetAmount) return;

        setSubmitting(true);
        await addDocument(currentUser, {
            name: goalName,
            targetAmount: parseFloat(targetAmount),
            currentAmount: 0
        });
        setSubmitting(false);
        setIsGoalModalOpen(false);
        setGoalName('');
        setTargetAmount('');
    };

    const handleDeleteGoal = async (id) => {
        if (confirm('Delete this goal?')) {
            await deleteDocument(currentUser, id);
        }
    };

    const openAddMoney = (goal) => {
        setSelectedGoal(goal);
        setIsAddMoneyOpen(true);
        if (wallets.length > 0) setSourceWalletId(wallets[0].id);
    };

    const handleAddMoney = async (e) => {
        e.preventDefault();
        if (!selectedGoal || !contributionAmount || !sourceWalletId) return;

        setSubmitting(true);
        try {
            await runTransaction(db, async (transaction) => {
                const amount = parseFloat(contributionAmount);
                const userRef = `users/${currentUser.uid}`;

                // Refs
                const goalRef = doc(db, `${userRef}/goals`, selectedGoal.id);
                const walletRef = doc(db, `${userRef}/wallets`, sourceWalletId);
                const txRef = doc(collection(db, `${userRef}/transactions`)); // Optional: Record the move

                const goalDoc = await transaction.get(goalRef);
                const walletDoc = await transaction.get(walletRef);

                if (!goalDoc.exists() || !walletDoc.exists()) throw "Document not found";

                const walletData = walletDoc.data();
                const totalSaved = walletData.saved || 0;
                const committed = walletData.committed || 0;
                const uncommitted = totalSaved - committed;

                if (uncommitted < amount) {
                    throw new Error(`Insufficient uncommitted savings! Available: ₹${uncommitted}`);
                }

                // Updates
                // 1. Increase Goal Amount
                transaction.update(goalRef, { currentAmount: goalDoc.data().currentAmount + amount });

                // 2. Increase Committed Amount in Wallet (Money stays in "saved" partition, but gets tagged as committed)
                transaction.update(walletRef, { committed: committed + amount });
            });
            setIsAddMoneyOpen(false);
            setContributionAmount('');
        } catch (err) {
            alert('Failed to add money: ' + err.message);
        }
        setSubmitting(false);
    };

    return (
        <div className="container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ color: 'var(--text-primary)' }}>Goals</h2>
                <button className="btn btn-primary" onClick={() => setIsGoalModalOpen(true)}>
                    <Plus size={18} style={{ marginRight: '0.5rem' }} /> New Goal
                </button>
            </div>

            <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
                {goals.map(goal => {
                    const percent = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
                    return (
                        <div key={goal.id} className="card">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                                <div>
                                    <h3 style={{ fontSize: '1.25rem', fontWeight: 600 }}>{goal.name}</h3>
                                    <p style={{ color: 'var(--text-secondary)' }}>Target: ₹{goal.targetAmount.toLocaleString()}</p>
                                </div>
                                <div style={{
                                    background: 'var(--bg-tertiary)',
                                    borderRadius: '50%',
                                    padding: '0.5rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}>
                                    <Target size={20} color="var(--accent-primary)" />
                                </div>
                            </div>

                            <div style={{ marginBottom: '1rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                                    <span>Current: ₹{goal.currentAmount.toLocaleString()}</span>
                                    <span>{percent.toFixed(0)}%</span>
                                </div>
                                <div style={{ height: '10px', background: 'var(--bg-tertiary)', borderRadius: '5px', overflow: 'hidden' }}>
                                    <div style={{ height: '100%', width: `${percent}%`, background: 'var(--accent-primary)', borderRadius: '5px' }} />
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button
                                    onClick={() => openAddMoney(goal)}
                                    className="btn btn-primary"
                                    style={{ fontSize: '0.9rem', flex: 1, padding: '0.5rem' }}
                                >
                                    Add Money
                                </button>
                                <button
                                    onClick={() => handleDeleteGoal(goal.id)}
                                    className="btn btn-ghost"
                                    style={{ color: 'var(--text-muted)' }}
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                    );
                })}
                {goals.length === 0 && !goalsLoading && (
                    <p style={{ color: 'var(--text-muted)', gridColumn: '1/-1', textAlign: 'center', padding: '2rem' }}>
                        No goals set. Start saving today!
                    </p>
                )}
            </div>

            {/* New Goal Modal */}
            <Modal isOpen={isGoalModalOpen} onClose={() => setIsGoalModalOpen(false)} title="Create Saving Goal">
                <form onSubmit={handleCreateGoal} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem' }}>Goal Name</label>
                        <input
                            type="text" value={goalName} onChange={e => setGoalName(e.target.value)} required
                            placeholder="e.g. New iPhone"
                            style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--bg-tertiary)', background: 'var(--bg-primary)', color: 'white' }}
                        />
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem' }}>Target Amount</label>
                        <input
                            type="number" value={targetAmount} onChange={e => setTargetAmount(e.target.value)} required
                            placeholder="0"
                            style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--bg-tertiary)', background: 'var(--bg-primary)', color: 'white' }}
                        />
                    </div>
                    <button disabled={submitting} className="btn btn-primary">Create Goal</button>
                </form>
            </Modal>

            {/* Add Money Modal */}
            <Modal isOpen={isAddMoneyOpen} onClose={() => setIsAddMoneyOpen(false)} title={`Add to ${selectedGoal?.name}`}>
                <form onSubmit={handleAddMoney} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem' }}>Amount to Save</label>
                        <input
                            type="number" value={contributionAmount} onChange={e => setContributionAmount(e.target.value)} required
                            autoFocus
                            placeholder="0"
                            style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--bg-tertiary)', background: 'var(--bg-primary)', color: 'white' }}
                        />
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem' }}>From Account (Savings)</label>
                        <select
                            value={sourceWalletId} onChange={e => setSourceWalletId(e.target.value)} required
                            style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--bg-tertiary)', background: 'var(--bg-primary)', color: 'white' }}
                        >
                            {wallets.map(w => {
                                const saved = w.saved || 0;
                                const committed = w.committed || 0;
                                const availableForGoal = saved - committed;
                                return (
                                    <option key={w.id} value={w.id}>
                                        {w.name} (Free Savings: ₹{availableForGoal.toLocaleString()})
                                    </option>
                                );
                            })}
                        </select>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                            Allocating money from your "Uncommitted" savings partition.
                        </p>
                    </div>
                    <button disabled={submitting} className="btn btn-primary">Confirm Transfer</button>
                </form>
            </Modal>
        </div>
    );
}
