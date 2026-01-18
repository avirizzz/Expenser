import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useCollection, useFirestore } from '../hooks/useFirestore';
import { Plus, CreditCard, Banknote, Landmark, Smartphone, Trash2, Pencil } from 'lucide-react'; // Added Pencil
import Modal from '../components/Modal';

export default function Wallets() {
    const { currentUser } = useAuth();
    const { documents: wallets, loading: walletsLoading } = useCollection('wallets', currentUser);
    const { addDocument, deleteDocument, updateDocument } = useFirestore('wallets'); // Import updateDocument

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null); // Track editing ID
    const [newWalletName, setNewWalletName] = useState('');
    const [newWalletType, setNewWalletType] = useState('Bank'); // Default key type
    const [initialBalance, setInitialBalance] = useState('');
    const [paymentModes, setPaymentModes] = useState(['Cash', 'UPI', 'Debit Card']); // Default selection
    const [submitting, setSubmitting] = useState(false);

    const availableModes = ['Cash', 'UPI', 'Debit Card', 'Credit Card', 'NetBanking'];

    const handleOpenModal = (wallet = null) => {
        if (wallet) {
            setEditingId(wallet.id);
            setNewWalletName(wallet.name);
            setNewWalletType(wallet.type);
            setInitialBalance(wallet.balance);
            setPaymentModes(wallet.paymentModes || []);
        } else {
            setEditingId(null);
            setNewWalletName('');
            setNewWalletType('Bank');
            setInitialBalance('');
            setPaymentModes(['Cash', 'UPI', 'Debit Card']);
        }
        setIsModalOpen(true);
    };

    const handleSaveWallet = async (e) => {
        e.preventDefault();
        if (!newWalletName) return;

        setSubmitting(true);
        try {
            const walletData = {
                name: newWalletName,
                type: newWalletType,
                paymentModes: paymentModes
            };

            // Only update balance if creating new (balance updates via transactions generally)
            // But for editing, let's allow "correcting" the balance if needed
            walletData.balance = parseFloat(initialBalance) || 0;

            if (editingId) {
                await updateDocument(currentUser, editingId, walletData);
            } else {
                await addDocument(currentUser, walletData);
            }

            setIsModalOpen(false);
            setEditingId(null);
            setNewWalletName('');
            setInitialBalance('');
            setPaymentModes(['Cash', 'UPI', 'Debit Card']);
        } catch (error) {
            console.error("Error saving account:", error);
        }
        setSubmitting(false);
    };

    const handleDelete = async (id) => {
        if (confirm('Are you sure you want to delete this account?')) {
            await deleteDocument(currentUser, id);
        }
    }

    const toggleMode = (mode) => {
        if (paymentModes.includes(mode)) {
            setPaymentModes(paymentModes.filter(m => m !== mode));
        } else {
            setPaymentModes([...paymentModes, mode]);
        }
    };

    return (
        <div className="container" style={{ paddingBottom: '80px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>Accounts</h2>
                <button className="btn btn-primary" onClick={() => handleOpenModal(null)}>
                    <Plus size={18} style={{ marginRight: '0.5rem' }} /> Add Account
                </button>
            </div>

            <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))' }}>
                {wallets.map(wallet => {
                    const saved = wallet.saved || 0;
                    const available = wallet.balance;
                    const total = available + saved;

                    return (
                        <div key={wallet.id} className="card" style={{ position: 'relative', padding: '1.5rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                                <div>
                                    <h3 style={{ fontSize: '1.25rem', fontWeight: 600 }}>{wallet.name}</h3>
                                    <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                                        {wallet.type}
                                    </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginBottom: '0.25rem' }}>
                                        <button
                                            onClick={() => handleOpenModal(wallet)}
                                            className="btn btn-ghost"
                                            style={{ padding: '0.25rem', color: 'var(--text-secondary)', height: 'auto' }}>
                                            <Pencil size={16} />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(wallet.id)}
                                            className="btn btn-ghost"
                                            style={{ padding: '0.25rem', color: 'var(--text-muted)', height: 'auto' }}>
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Total Balance</div>
                                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                                        ₹{total.toLocaleString('en-IN')}
                                    </div>
                                </div>
                            </div>

                            {/* Split Balance Visualization */}
                            <div style={{
                                display: 'flex',
                                gap: '1rem',
                                paddingTop: '1rem',
                                borderTop: '1px solid var(--bg-tertiary)'
                            }}>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Available</div>
                                    <div style={{ fontSize: '1.1rem', fontWeight: 500, color: 'var(--success)' }}>
                                        ₹{available.toLocaleString('en-IN')}
                                    </div>
                                </div>
                                <div style={{ width: '1px', background: 'var(--bg-tertiary)' }}></div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Saved</div>
                                    <div style={{ fontSize: '1.1rem', fontWeight: 500, color: '#f59e0b' }}>
                                        ₹{saved.toLocaleString('en-IN')}
                                    </div>
                                    {/* Breakdown of Savings */}
                                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
                                        <span style={{ fontSize: '0.65rem', padding: '2px 6px', background: 'rgba(245, 158, 11, 0.2)', borderRadius: '4px', color: '#f59e0b' }}>
                                            Free: ₹{(saved - (wallet.committed || 0)).toLocaleString()}
                                        </span>
                                        <span style={{ fontSize: '0.65rem', padding: '2px 6px', background: 'rgba(255, 255, 255, 0.1)', borderRadius: '4px', color: 'var(--text-secondary)' }}>
                                            Goal: ₹{(wallet.committed || 0).toLocaleString()}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Payment Modes Chips */}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '1rem' }}>
                                {wallet.paymentModes && wallet.paymentModes.map(mode => (
                                    <span key={mode} style={{
                                        fontSize: '0.75rem',
                                        padding: '0.25rem 0.5rem',
                                        borderRadius: '4px',
                                        backgroundColor: 'var(--bg-tertiary)',
                                        color: 'var(--text-secondary)'
                                    }}>
                                        {mode}
                                    </span>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Edit Account" : "Add New Account"}>
                <form onSubmit={handleSaveWallet} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                        <label className="label">Account Name</label>
                        <input
                            type="text"
                            className="input"
                            value={newWalletName}
                            onChange={e => setNewWalletName(e.target.value)}
                            placeholder="e.g. HDFC Bank, SBI"
                            required
                        />
                    </div>

                    <div>
                        <label className="label">Current Balance</label>
                        <input
                            type="number"
                            className="input"
                            value={initialBalance}
                            onChange={e => setInitialBalance(e.target.value)}
                            placeholder="0"
                        />
                    </div>

                    <div>
                        <label className="label">Payment Modes</label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                            {availableModes.map(mode => (
                                <button
                                    key={mode}
                                    type="button"
                                    onClick={() => toggleMode(mode)}
                                    style={{
                                        padding: '0.5rem 0.75rem',
                                        borderRadius: 'var(--radius-full)',
                                        border: '1px solid',
                                        borderColor: paymentModes.includes(mode) ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                                        backgroundColor: paymentModes.includes(mode) ? 'rgba(225, 29, 72, 0.1)' : 'transparent',
                                        color: paymentModes.includes(mode) ? 'var(--accent-primary)' : 'var(--text-secondary)',
                                        cursor: 'pointer',
                                        fontSize: '0.85rem'
                                    }}
                                >
                                    {mode}
                                </button>
                            ))}
                        </div>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Select all that apply to this account.</p>
                    </div>

                    <button type="submit" disabled={submitting} className="btn btn-primary" style={{ marginTop: '1rem' }}>
                        {submitting ? 'Saving...' : (editingId ? 'Update Account' : 'Create Account')}
                    </button>
                </form>
            </Modal>
        </div >
    );
}
