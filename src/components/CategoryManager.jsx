import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useCollection, useFirestore } from '../hooks/useFirestore';
import { Plus, Trash2, Tag, ArrowRight } from 'lucide-react';
import Modal from './Modal';

export default function CategoryManager() {
    const { currentUser } = useAuth();
    const { documents: categories } = useCollection('categories', currentUser);
    const { addDocument, deleteDocument } = useFirestore('categories');

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [name, setName] = useState('');
    const [parentId, setParentId] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!name) return;

        setSubmitting(true);
        await addDocument(currentUser, {
            name,
            parentId: parentId || null
        });
        setSubmitting(false);
        setIsModalOpen(false);
        setName('');
        setParentId('');
    };

    const handleDelete = async (id) => {
        // Logic to prevent deleting if used? For now just simple delete.
        if (confirm('Delete this category?')) {
            await deleteDocument(currentUser, id);
        }
    };

    const rootCategories = categories.filter(c => !c.parentId);
    const subCategories = categories.filter(c => c.parentId);

    return (
        <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Categories</h3>
                <button className="btn btn-ghost" onClick={() => setIsModalOpen(true)} style={{ color: 'var(--accent-primary)' }}>
                    <Plus size={18} /> Add
                </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {rootCategories.map(cat => (
                    <div key={cat.id}>
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '0.75rem',
                            backgroundColor: 'var(--bg-primary)',
                            borderRadius: 'var(--radius-sm)'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Tag size={16} color="var(--accent-primary)" />
                                <span>{cat.name}</span>
                            </div>
                            <button onClick={() => handleDelete(cat.id)} className="btn btn-ghost" style={{ padding: '0.25rem', color: 'var(--text-muted)' }}>
                                <Trash2 size={14} />
                            </button>
                        </div>
                        {/* Subcategories */}
                        {subCategories.filter(sub => sub.parentId === cat.id).map(sub => (
                            <div key={sub.id} style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '0.5rem 0.75rem 0.5rem 2.5rem',
                                borderLeft: '1px solid var(--bg-tertiary)',
                                marginLeft: '1rem'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                                    <ArrowRight size={12} />
                                    <span>{sub.name}</span>
                                </div>
                                <button onClick={() => handleDelete(sub.id)} className="btn btn-ghost" style={{ padding: '0.25rem', color: 'var(--text-muted)' }}>
                                    <Trash2 size={12} />
                                </button>
                            </div>
                        ))}
                    </div>
                ))}
                {categories.length === 0 && <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>No categories.</p>}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Category">
                <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem' }}>Category Name</label>
                        <input
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            required
                            style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--bg-tertiary)', background: 'var(--bg-primary)', color: 'white' }}
                        />
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem' }}>Parent Category (Optional)</label>
                        <select
                            value={parentId}
                            onChange={e => setParentId(e.target.value)}
                            style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--bg-tertiary)', background: 'var(--bg-primary)', color: 'white' }}
                        >
                            <option value="">None (Root Category)</option>
                            {rootCategories.map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                    </div>
                    <button disabled={submitting} className="btn btn-primary">Save</button>
                </form>
            </Modal>
        </div>
    );
}
