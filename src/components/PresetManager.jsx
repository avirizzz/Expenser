import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useCollection, useFirestore } from '../hooks/useFirestore';
import { Trash2, Bookmark, Star, Plus, Pencil, ArrowLeftRight, TrendingUp, TrendingDown, IndianRupee } from 'lucide-react';
import Modal from './Modal';

export default function PresetManager() {
    const { currentUser } = useAuth();
    const { documents: presets, loading } = useCollection('presets', currentUser);
    const { documents: categories } = useCollection('categories', currentUser);
    const { documents: wallets } = useCollection('wallets', currentUser);
    const { addDocument, deleteDocument, updateDocument } = useFirestore('presets');

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        type: 'expense',
        amount: '',
        categoryId: '',
        walletId: '',
        toWalletId: '', // For Transfer
        paymentMode: '',
        note: ''
    });
    const [submitting, setSubmitting] = useState(false);

    // Helpers
    const resetForm = () => {
        setFormData({
            name: '',
            type: 'expense',
            amount: '',
            categoryId: '',
            walletId: '',
            toWalletId: '',
            goalId: '',
            paymentMode: '',
            note: ''
        });
        setEditingId(null);
    };

    const handleOpenModal = (preset = null) => {
        if (preset) {
            setEditingId(preset.id);
            setFormData({
                name: preset.name || '',
                type: preset.type || 'expense',
                amount: preset.amount || '',
                categoryId: preset.categoryId || '',
                walletId: preset.walletId || '',
                toWalletId: preset.toWalletId || '',
                paymentMode: preset.paymentMode || '',
                note: preset.note || ''
            });
        } else {
            resetForm();
        }
        setIsModalOpen(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const dataToSave = {
                ...formData,
                amount: parseFloat(formData.amount) || 0,
                categoryId: (formData.type === 'expense' || formData.type === 'income') ? formData.categoryId : null,
                paymentMode: formData.paymentMode || null,
                toWalletId: formData.type === 'transfer' ? formData.toWalletId : null,
            };

            if (editingId) {
                await updateDocument(currentUser, editingId, dataToSave);
            } else {
                await addDocument(currentUser, dataToSave);
            }
            setIsModalOpen(false);
            resetForm();
        } catch (error) {
            console.error("Error saving preset:", error);
        }
        setSubmitting(false);
    };

    const handleDelete = async (id) => {
        if (confirm('Delete this preset?')) {
            await deleteDocument(currentUser, id);
        }
    };

    // Derived Payment Modes
    const currentWalletModes = wallets?.find(w => w.id === formData.walletId)?.paymentModes || [];

    return (
        <section className="card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ padding: '0.5rem', background: 'rgba(245, 158, 11, 0.1)', borderRadius: '8px', color: '#f59e0b' }}>
                        <Bookmark size={20} />
                    </div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Transaction Presets</h3>
                </div>
                <button onClick={() => handleOpenModal()} className="btn btn-ghost" style={{ color: 'var(--accent-primary)', fontSize: '0.9rem' }}>
                    <Plus size={18} /> Add
                </button>
            </div>

            {loading ? (
                <div style={{ color: 'var(--text-secondary)' }}>Loading...</div>
            ) : (!presets || presets.length === 0) ? (
                <div style={{ padding: '1rem', textAlign: 'center', border: '1px dashed var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', color: 'var(--text-secondary)' }}>
                    No presets saved yet. Save one from the "Add Transaction" page or add here!
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {presets.map(preset => (
                        <div key={preset.id} style={{
                            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                            padding: '1rem', background: 'var(--bg-primary)', borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--bg-tertiary)'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <Star size={16} fill="var(--accent-primary)" color="var(--accent-primary)" />
                                <div>
                                    <div style={{ fontWeight: '500' }}>{preset.name}</div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                        {preset.type.charAt(0).toUpperCase() + preset.type.slice(1)} • ₹{preset.amount}
                                    </div>
                                </div>
                            </div>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button
                                    onClick={() => handleOpenModal(preset)}
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        color: 'var(--text-secondary)',
                                        cursor: 'pointer',
                                        padding: '0.5rem',
                                    }}
                                >
                                    <Pencil size={16} />
                                </button>
                                <button
                                    onClick={() => handleDelete(preset.id)}
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        color: 'var(--text-muted)',
                                        cursor: 'pointer',
                                        padding: '0.5rem',
                                    }}
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add/Edit Modal */}
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Edit Preset" : "Add New Preset"}>
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

                    {/* Name */}
                    <div>
                        <label className="label">Preset Name</label>
                        <input
                            type="text"
                            className="input"
                            value={formData.name}
                            onChange={e => setFormData({ ...formData, name: e.target.value })}
                            placeholder="e.g. Lunch, Rent"
                            required
                        />
                    </div>

                    {/* Type Toggle */}
                    <div style={{ display: 'flex', gap: '0.5rem', background: 'var(--bg-primary)', padding: '0.25rem', borderRadius: 'var(--radius-sm)', overflowX: 'auto' }}>
                        {[
                            { id: 'expense', label: 'Expense', icon: <TrendingDown size={14} /> },
                            { id: 'income', label: 'Income', icon: <TrendingUp size={14} /> },
                            { id: 'transfer', label: 'Transfer', icon: <ArrowLeftRight size={14} /> },
                            { id: 'savings', label: 'Savings', icon: <IndianRupee size={14} /> }
                        ].map(t => (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => setFormData({ ...formData, type: t.id })}
                                style={{
                                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem',
                                    padding: '0.5rem', fontSize: '0.8rem', borderRadius: 'var(--radius-sm)', border: 'none',
                                    background: formData.type === t.id ? 'var(--bg-secondary)' : 'transparent',
                                    color: formData.type === t.id ? 'white' : 'var(--text-secondary)',
                                    cursor: 'pointer',
                                    whiteSpace: 'nowrap'
                                }}
                            >
                                {t.icon} {t.label}
                            </button>
                        ))}
                    </div>

                    {/* Amount */}
                    <div>
                        <label className="label">Amount</label>
                        <input
                            type="number"
                            className="input"
                            value={formData.amount}
                            onChange={e => setFormData({ ...formData, amount: e.target.value })}
                            placeholder="0.00"
                        />
                    </div>

                    {/* Category (Expense/Income only) */}
                    {(formData.type === 'expense' || formData.type === 'income') && (
                        <div>
                            <label className="label">Category</label>
                            <select
                                className="input"
                                value={formData.categoryId}
                                onChange={e => setFormData({ ...formData, categoryId: e.target.value })}
                            >
                                <option value="">Select Category</option>
                                {categories && categories.map(c => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Wallet */}
                    <div>
                        <label className="label">{formData.type === 'transfer' ? 'From Account' : 'Account'}</label>
                        <select
                            className="input"
                            value={formData.walletId}
                            onChange={e => setFormData({ ...formData, walletId: e.target.value, paymentMode: '' })} // Reset mode on wallet change
                        >
                            <option value="">Select Account</option>
                            {wallets && wallets.map(w => (
                                <option key={w.id} value={w.id}>{w.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* To Wallet (Transfer) */}
                    {formData.type === 'transfer' && (
                        <div>
                            <label className="label">To Account</label>
                            <select
                                className="input"
                                value={formData.toWalletId}
                                onChange={e => setFormData({ ...formData, toWalletId: e.target.value })}
                            >
                                <option value="">Select Account</option>
                                {wallets && wallets.map(w => (
                                    <option key={w.id} value={w.id} disabled={w.id === formData.walletId}>{w.name}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Goal (Savings) - Removed */}


                    {/* Payment Mode */}
                    {formData.walletId && currentWalletModes.length > 0 && (formData.type === 'expense' || formData.type === 'income') && (
                        <div>
                            <label className="label">Payment Mode</label>
                            <select
                                className="input"
                                value={formData.paymentMode}
                                onChange={e => setFormData({ ...formData, paymentMode: e.target.value })}
                            >
                                <option value="">Select Mode</option>
                                {currentWalletModes.map(mode => (
                                    <option key={mode} value={mode}>{mode}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Note */}
                    <div>
                        <label className="label">Note</label>
                        <input
                            type="text"
                            className="input"
                            value={formData.note}
                            onChange={e => setFormData({ ...formData, note: e.target.value })}
                            placeholder="Optional note"
                        />
                    </div>

                    <button type="submit" disabled={submitting} className="btn btn-primary" style={{ marginTop: '0.5rem' }}>
                        {submitting ? 'Saving...' : (editingId ? 'Update Preset' : 'Create Preset')}
                    </button>
                </form>
            </Modal>
        </section>
    );
}
