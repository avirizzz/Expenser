import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useCollection, useFirestore } from '../hooks/useFirestore';
import { Plus, Trash2, Zap } from 'lucide-react';
import Modal from './Modal';

export default function RuleManager() {
    const { currentUser } = useAuth();
    const { documents: rules } = useCollection('rules', currentUser);
    const { documents: categories } = useCollection('categories', currentUser);
    const { addDocument, deleteDocument } = useFirestore('rules');

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [keyword, setKeyword] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!keyword || !categoryId) return;

        setSubmitting(true);
        await addDocument(currentUser, {
            keyword: keyword.toLowerCase(),
            categoryId
        });
        setSubmitting(false);
        setIsModalOpen(false);
        setKeyword('');
        setCategoryId('');
    };

    const getCategoryName = (id) => {
        const cat = categories.find(c => c.id === id);
        return cat ? cat.name : 'Unknown';
    }

    return (
        <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Auto-Categorization Rules</h3>
                <button className="btn btn-ghost" onClick={() => setIsModalOpen(true)} style={{ color: 'var(--accent-primary)' }}>
                    <Plus size={18} /> Add
                </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {rules.map(rule => (
                    <div key={rule.id} style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.75rem',
                        backgroundColor: 'var(--bg-primary)',
                        borderRadius: 'var(--radius-sm)'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
                            <Zap size={14} color="var(--warning)" />
                            <span style={{ color: 'var(--text-secondary)' }}>If contains</span>
                            <strong style={{ color: 'var(--text-primary)' }}>"{rule.keyword}"</strong>
                            <span style={{ color: 'var(--text-secondary)' }}>→</span>
                            <strong style={{ color: 'var(--accent-primary)' }}>{getCategoryName(rule.categoryId)}</strong>
                        </div>
                        <button onClick={() => deleteDocument(currentUser, rule.id)} className="btn btn-ghost" style={{ padding: '0.25rem', color: 'var(--text-muted)' }}>
                            <Trash2 size={14} />
                        </button>
                    </div>
                ))}
                {rules.length === 0 && <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>No rules set.</p>}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Rule">
                <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem' }}>Keyword (in Note)</label>
                        <input
                            type="text"
                            value={keyword}
                            onChange={e => setKeyword(e.target.value)}
                            placeholder="e.g. uber, swiggy"
                            required
                            style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--bg-tertiary)', background: 'var(--bg-primary)', color: 'white' }}
                        />
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem' }}>Assign Category</label>
                        <select
                            value={categoryId}
                            onChange={e => setCategoryId(e.target.value)}
                            required
                            style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--bg-tertiary)', background: 'var(--bg-primary)', color: 'white' }}
                        >
                            <option value="">Select Category</option>
                            {categories.map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                    </div>
                    <button disabled={submitting} className="btn btn-primary">Save Rule</button>
                </form>
            </Modal>
        </div>
    );
}
