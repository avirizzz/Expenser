import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useCollection, useFirestore } from '../hooks/useFirestore';
import { Plus, Trash2, PieChart } from 'lucide-react';
import Modal from './Modal';

export default function BudgetManager() {
    const { currentUser } = useAuth();
    const { documents: budgets } = useCollection('budgets', currentUser);
    const { documents: categories } = useCollection('categories', currentUser);
    const { addDocument, deleteDocument } = useFirestore('budgets');

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [amount, setAmount] = useState('');
    const [categoryId, setCategoryId] = useState('TOTAL'); // 'TOTAL' for overall monthly
    const [submitting, setSubmitting] = useState(false);

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!amount) return;

        setSubmitting(true);
        // Determine if it's total or category specific
        const catId = categoryId === 'TOTAL' ? null : categoryId;

        // Check if budget exists for this category? (Ideally update it, but simplistic add for now)

        await addDocument(currentUser, {
            amount: parseFloat(amount),
            categoryId: catId,
            month: null // Null means "Default/Recurring" for now, or we can specify month
        });
        setSubmitting(false);
        setIsModalOpen(false);
        setAmount('');
        setCategoryId('TOTAL');
    };

    const getCategoryName = (id) => {
        if (!id) return 'Total Monthly Budget';
        const cat = categories.find(c => c.id === id);
        return cat ? cat.name : 'Unknown';
    }

    return (
        <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Budgets</h3>
                <button className="btn btn-ghost" onClick={() => setIsModalOpen(true)} style={{ color: 'var(--accent-primary)' }}>
                    <Plus size={18} /> Add
                </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {budgets.map(b => (
                    <div key={b.id} style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.75rem',
                        backgroundColor: 'var(--bg-primary)',
                        borderRadius: 'var(--radius-sm)'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <PieChart size={16} color="var(--accent-primary)" />
                            <span style={{ fontWeight: 500 }}>{getCategoryName(b.categoryId)}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <span style={{ fontWeight: 'bold' }}>₹{b.amount}</span>
                            <button onClick={() => deleteDocument(currentUser, b.id)} className="btn btn-ghost" style={{ padding: '0.25rem', color: 'var(--text-muted)' }}>
                                <Trash2 size={14} />
                            </button>
                        </div>
                    </div>
                ))}
                {budgets.length === 0 && <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>No budgets set.</p>}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Set Budget">
                <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem' }}>Budget Type</label>
                        <select
                            value={categoryId}
                            onChange={e => setCategoryId(e.target.value)}
                            style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--bg-tertiary)', background: 'var(--bg-primary)', color: 'white' }}
                        >
                            <option value="TOTAL">Total Monthly Spending</option>
                            {categories.map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem' }}>Limit Amount</label>
                        <input
                            type="number"
                            value={amount}
                            onChange={e => setAmount(e.target.value)}
                            placeholder="e.g. 5000"
                            required
                            style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--bg-tertiary)', background: 'var(--bg-primary)', color: 'white' }}
                        />
                    </div>
                    <button disabled={submitting} className="btn btn-primary">Save Budget</button>
                </form>
            </Modal>
        </div>
    );
}
