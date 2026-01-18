import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useCollection, useFirestore } from '../hooks/useFirestore';
import { db } from '../firebase';
import { runTransaction, doc, collection } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, TrendingUp, TrendingDown, IndianRupee, Camera, X, Star, Bookmark, LineChart } from 'lucide-react';
import Modal from './Modal'; // Import Modal

export default function TransactionForm() {
    const { currentUser } = useAuth();
    const navigate = useNavigate();

    // Data
    const { documents: wallets } = useCollection('wallets', currentUser);
    const { documents: categories } = useCollection('categories', currentUser);
    const { documents: rules } = useCollection('rules', currentUser);
    const { documents: presets } = useCollection('presets', currentUser); // Fetch Presets
    const { addDocument: addPreset } = useFirestore('presets'); // To Save Preset

    // Form State
    const [type, setType] = useState('expense'); // expense, income, transfer
    const [amount, setAmount] = useState(''); // Store as string for input
    const [note, setNote] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [walletId, setWalletId] = useState('');
    const [toWalletId, setToWalletId] = useState(''); // For transfer
    const [paymentMode, setPaymentMode] = useState('');
    const [assetType, setAssetType] = useState('Stock'); // Investment Type
    const [image, setImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Preset Modal State
    const [isPresetModalOpen, setIsPresetModalOpen] = useState(false);
    const [newPresetName, setNewPresetName] = useState('');
    const [savingPreset, setSavingPreset] = useState(false);

    // Default to last used
    useEffect(() => {
        if (wallets.length > 0 && !walletId) {
            setWalletId(wallets[0].id);
        }
    }, [wallets, walletId]);

    // Update Payment Mode when Wallet Changes
    useEffect(() => {
        const wallet = wallets.find(w => w.id === walletId);
        if (wallet && wallet.paymentModes && wallet.paymentModes.length > 0) {
            // Only auto-select if not already set or if current selection is invalid for this wallet
            if (!paymentMode || !wallet.paymentModes.includes(paymentMode)) {
                setPaymentMode(wallet.paymentModes[0]);
            }
        } else {
            setPaymentMode('');
        }
    }, [walletId, wallets]);

    // Auto-category Rule Logic
    useEffect(() => {
        if (!note) return;
        const lowerNote = note.toLowerCase();
        const matchedRule = rules.find(r => lowerNote.includes(r.keyword));
        if (matchedRule) {
            setCategoryId(matchedRule.categoryId);
        }
    }, [note, rules]);

    // Handle Image Selection
    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImage(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleRemoveImage = () => {
        setImage(null);
        setImagePreview(null);
    };

    const uploadImage = async (file) => {
        const formData = new FormData();
        formData.append('image', file);

        // Note: In production, use a proxy to hide the key, but for this client-side app:
        const apiKey = import.meta.env.VITE_IMGBB_API_KEY;
        if (!apiKey) return null;

        try {
            const res = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
                method: 'POST',
                body: formData
            });
            const data = await res.json();
            if (data.success) {
                return data.data.url;
            } else {
                console.error("Image upload failed", data);
                return null;
            }
        } catch (error) {
            console.error("Upload error", error);
            return null;
        }
    };

    // Load Preset
    const loadPreset = (preset) => {
        setType(preset.type || 'expense');
        setAmount(preset.amount ? preset.amount.toString() : '');
        setNote(preset.note || '');
        if (preset.categoryId) setCategoryId(preset.categoryId);
        if (preset.walletId) setWalletId(preset.walletId);
        if (preset.paymentMode) setPaymentMode(preset.paymentMode);
        // We don't load images for simplicity
    };

    // Save Preset
    const handleSavePreset = async (e) => {
        e.preventDefault();
        if (!newPresetName) return;
        setSavingPreset(true);
        try {
            await addPreset(currentUser, {
                name: newPresetName,
                type,
                amount: parseFloat(amount) || 0,
                note,
                categoryId: (type === 'expense' || type === 'income') ? categoryId : null,
                walletId,
                paymentMode: paymentMode || null,
            });
            setIsPresetModalOpen(false);
            setNewPresetName('');
        } catch (err) {
            console.error(err);
        }
        setSavingPreset(false);
    };

    // Submit Handler
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!amount || parseFloat(amount) <= 0) return setError('Invalid amount');
        if (type !== 'transfer' && type !== 'savings' && type !== 'investment' && !categoryId) return setError('Category is required');
        if (type === 'investment' && !note) return setError('Asset Name is required (use Note field)');
        if (!walletId) return setError('Account is required');
        if (type === 'transfer' && !toWalletId) return setError('Destination account required');
        if (type === 'transfer' && walletId === toWalletId) return setError('Cannot transfer to same account');

        setLoading(true);
        setError('');

        try {
            // Upload Image first if exists
            let imageUrl = null;
            if (image) {
                imageUrl = await uploadImage(image);
            }

            await runTransaction(db, async (transaction) => {
                const numAmount = parseFloat(amount);
                const userRef = `users/${currentUser.uid}`;

                // 1. Create Transaction Document Ref
                const newTxRef = doc(collection(db, `${userRef}/transactions`));

                // 2. Wallet Refs
                const walletRef = doc(db, `${userRef}/wallets`, walletId);
                const walletDoc = await transaction.get(walletRef);
                if (!walletDoc.exists()) throw "Account does not exist!";

                let newBalance = walletDoc.data().balance;
                let currentSaved = walletDoc.data().saved || 0; // Default to 0 if not exists

                // Logic based on Type
                if (type === 'expense') {
                    newBalance -= numAmount;
                    transaction.update(walletRef, { balance: newBalance });
                } else if (type === 'income') {
                    newBalance += numAmount;
                    transaction.update(walletRef, { balance: newBalance });
                } else if (type === 'transfer') {
                    const toWalletRef = doc(db, `${userRef}/wallets`, toWalletId);
                    const toWalletDoc = await transaction.get(toWalletRef);
                    if (!toWalletDoc.exists()) throw "To Account does not exist!";

                    // Deduct from Source
                    transaction.update(walletRef, { balance: walletDoc.data().balance - numAmount });
                    // Add to Dest
                    transaction.update(toWalletRef, { balance: toWalletDoc.data().balance + numAmount });
                } else if (type === 'savings') {
                    // Logic: Move from Available (balance) to Saved (saved)
                    transaction.update(walletRef, {
                        balance: newBalance - numAmount,
                        saved: currentSaved + numAmount
                    });
                } else if (type === 'investment') {
                    // Logic: Move from Available (balance) to Invested (invested)
                    // AND Create Investment Asset
                    const currentInvested = walletDoc.data().invested || 0;
                    transaction.update(walletRef, {
                        balance: newBalance - numAmount,
                        invested: currentInvested + numAmount
                    });

                    // Create Investment Document
                    const assetRef = doc(collection(db, `${userRef}/investments`));
                    transaction.set(assetRef, {
                        name: note, // Use Note as Asset Name
                        type: assetType,
                        invested: numAmount,
                        current: numAmount, // Initial value = cost
                        walletId: walletId,
                        date: new Date().toISOString()
                    });
                }

                // 3. Set Transaction Data
                transaction.set(newTxRef, {
                    type,
                    amount: numAmount,
                    note,
                    categoryId: (type === 'expense' || type === 'income') ? categoryId : null,
                    walletId,
                    toWalletId: type === 'transfer' ? toWalletId : null,
                    goalId: null,
                    paymentMode: paymentMode || null, // SAVE PAYMENT MODE
                    date: new Date().toISOString(),
                    imageUrl // Add the URL
                });
            });

            navigate('/');
        } catch (err) {
            console.error(err);
            setError('Transaction failed: ' + err.message);
        }
        setLoading(false);
    };

    const quickAmounts = [50, 100, 200, 500];

    // Helper to get modes for current wallet
    const currentWalletModes = wallets.find(w => w.id === walletId)?.paymentModes || [];

    return (
        <div className="card" style={{ maxWidth: '600px', margin: '0 auto' }}>
            {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem', padding: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }}>{error}</div>}

            {/* Presets List */}
            {presets && presets.length > 0 && (
                <div style={{
                    display: 'flex',
                    gap: '0.5rem',
                    marginBottom: '1rem',
                    overflowX: 'auto',
                    paddingBottom: '0.5rem',
                    borderBottom: '1px solid var(--bg-tertiary)'
                }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', alignSelf: 'center', whiteSpace: 'nowrap' }}>Presets:</span>
                    {presets.map(p => (
                        <button
                            key={p.id}
                            type="button"
                            onClick={() => loadPreset(p)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '0.25rem',
                                padding: '0.25rem 0.75rem',
                                borderRadius: 'var(--radius-full)',
                                background: 'var(--bg-tertiary)',
                                border: 'none',
                                color: 'var(--text-primary)',
                                fontSize: '0.75rem',
                                whiteSpace: 'nowrap',
                                cursor: 'pointer'
                            }}
                        >
                            <Star size={10} fill="var(--accent-primary)" color="var(--accent-primary)" />
                            {p.name}
                        </button>
                    ))}
                </div>
            )}

            {/* Type Toggle */}
            <div style={{
                display: 'flex',
                gap: '0.5rem',
                marginBottom: '1.5rem',
                background: 'var(--bg-primary)',
                padding: '0.25rem',
                borderRadius: 'var(--radius-md)',
                overflowX: 'auto'
            }}>
                {[
                    { id: 'expense', label: 'Expense', icon: <TrendingDown size={16} />, color: 'var(--danger)', bg: 'rgba(239, 68, 68, 0.1)' },
                    { id: 'income', label: 'Income', icon: <TrendingUp size={16} />, color: 'var(--success)', bg: 'rgba(34, 197, 94, 0.1)' },
                    { id: 'transfer', label: 'Transfer', icon: <ArrowLeftRight size={16} />, color: 'var(--accent-primary)', bg: 'rgba(99, 102, 241, 0.1)' },
                    { id: 'savings', label: 'Savings', icon: <IndianRupee size={16} />, color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)' },
                    { id: 'investment', label: 'Invest', icon: <LineChart size={16} />, color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.1)' }
                ].map(t => (
                    <button
                        key={t.id}
                        type="button"
                        onClick={() => setType(t.id)}
                        style={{
                            flex: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.25rem',
                            padding: '0.75rem 0.25rem',
                            fontSize: '0.85rem',
                            borderRadius: 'var(--radius-sm)',
                            border: type === t.id ? `1px solid ${t.color}` : '1px solid transparent',
                            background: type === t.id ? t.bg : 'var(--bg-secondary)',
                            color: type === t.id ? t.color : 'var(--text-secondary)',
                            fontWeight: 600,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                            minWidth: '70px',
                            transition: 'all 0.2s'
                        }}
                    >
                        {t.icon}
                        <span className="hide-on-very-small">{t.label}</span>
                    </button>
                ))}
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

                {/* Amount Input */}
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <label style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Amount</label>
                        <button
                            type="button"
                            onClick={() => setIsPresetModalOpen(true)}
                            className="btn btn-ghost"
                            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--accent-primary)' }}
                        >
                            <Bookmark size={14} /> Save as Preset
                        </button>
                    </div>
                    <div style={{ position: 'relative' }}>
                        <IndianRupee size={20} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                        <input
                            type="number"
                            value={amount}
                            onChange={e => setAmount(e.target.value)}
                            placeholder="0.00"
                            autoFocus
                            required
                            style={{
                                width: '100%',
                                padding: '1rem 1rem 1rem 3rem',
                                fontSize: '1.5rem',
                                fontWeight: 'bold',
                                borderRadius: 'var(--radius-md)',
                                border: '1px solid var(--bg-tertiary)',
                                background: 'var(--bg-primary)',
                                color: 'white',
                                outline: 'none'
                            }}
                        />
                    </div>
                    {/* Quick Buttons */}
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
                        {quickAmounts.map(amt => (
                            <button
                                key={amt}
                                type="button"
                                onClick={() => setAmount(amt.toString())}
                                style={{
                                    padding: '0.5rem 1rem',
                                    borderRadius: 'var(--radius-full)',
                                    border: '1px solid var(--bg-tertiary)',
                                    background: 'transparent',
                                    color: 'var(--text-secondary)',
                                    cursor: 'pointer',
                                    whiteSpace: 'nowrap'
                                }}
                            >
                                +₹{amt}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Note & Image */}
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <div style={{ flex: 1 }}>
                        <label style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                            {type === 'investment' ? 'Asset Name' : 'Note'}
                        </label>
                        <input
                            type="text"
                            value={note}
                            onChange={e => setNote(e.target.value)}
                            placeholder={type === 'investment' ? 'e.g. Nifty 50 ETF, Gold' : "What was this for?"}
                            style={{
                                width: '100%',
                                padding: '0.75rem',
                                borderRadius: 'var(--radius-sm)',
                                border: '1px solid var(--bg-tertiary)',
                                background: 'var(--bg-primary)',
                                color: 'white'
                            }}
                        />
                    </div>

                    {/* Asset Type Selector */}
                    {type === 'investment' && (
                        <div style={{ width: '120px' }}>
                            <label style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Type</label>
                            <select
                                value={assetType}
                                onChange={e => setAssetType(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '0.75rem',
                                    borderRadius: 'var(--radius-sm)',
                                    border: '1px solid var(--bg-tertiary)',
                                    background: 'var(--bg-primary)',
                                    color: 'white'
                                }}
                            >
                                <option>Stock</option>
                                <option>Mutual Fund</option>
                                <option>Gold</option>
                                <option>Crypto</option>
                                <option>Real Estate</option>
                                <option>Bond</option>
                            </select>
                        </div>
                    )}

                    <div>
                        <label style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Bill</label>
                        <input
                            type="file"
                            accept="image/*"
                            id="file-upload"
                            style={{ display: 'none' }}
                            onChange={handleImageChange}
                        />
                        {imagePreview ? (
                            <div style={{ position: 'relative', width: '46px', height: '46px' }}>
                                <img src={imagePreview} alt="Preview" style={{ width: '100%', height: '100%', borderRadius: '4px', objectFit: 'cover' }} />
                                <button
                                    type="button"
                                    onClick={handleRemoveImage}
                                    style={{
                                        position: 'absolute', top: -5, right: -5,
                                        background: 'var(--danger)', borderRadius: '50%', border: 'none',
                                        width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        cursor: 'pointer', color: 'white'
                                    }}>
                                    <X size={12} />
                                </button>
                            </div>
                        ) : (
                            <label htmlFor="file-upload" style={{
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                width: '46px', height: '46px',
                                borderRadius: 'var(--radius-sm)',
                                border: '1px dashed var(--bg-tertiary)',
                                background: 'var(--bg-primary)',
                                cursor: 'pointer',
                                color: 'var(--text-muted)'
                            }}>
                                <Camera size={20} />
                            </label>
                        )}
                    </div>
                </div>

                {/* Category Select (Hidden for Transfer/Savings) */}
                {(type === 'expense' || type === 'income') && (
                    <div>
                        <label style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Category</label>
                        <select
                            value={categoryId}
                            onChange={e => setCategoryId(e.target.value)}
                            required
                            style={{
                                width: '100%',
                                padding: '0.75rem',
                                borderRadius: 'var(--radius-sm)',
                                border: '1px solid var(--bg-tertiary)',
                                background: 'var(--bg-primary)',
                                color: 'white'
                            }}
                        >
                            <option value="">Select Category</option>
                            {categories.map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                    </div>
                )}

                {/* Wallet Select & Payment Mode */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>

                    {/* Account Selection */}
                    <div>
                        <label style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                            {type === 'transfer' ? 'From Account' : 'Account'}
                        </label>
                        <select
                            value={walletId}
                            onChange={e => setWalletId(e.target.value)}
                            required
                            style={{
                                width: '100%',
                                padding: '0.75rem',
                                borderRadius: 'var(--radius-sm)',
                                border: '1px solid var(--bg-tertiary)',
                                background: 'var(--bg-primary)',
                                color: 'white'
                            }}
                        >
                            <option value="">Select Account</option>
                            {wallets.map(w => (
                                <option key={w.id} value={w.id}>{w.name} (₹{w.balance})</option>
                            ))}
                        </select>
                    </div>

                    {/* Payment Mode Selection */}
                    {walletId && currentWalletModes.length > 0 && (type === 'expense' || type === 'income') && (
                        <div>
                            <label style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                                Payment Mode
                            </label>
                            <select
                                value={paymentMode}
                                onChange={e => setPaymentMode(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '0.75rem',
                                    borderRadius: 'var(--radius-sm)',
                                    border: '1px solid var(--bg-tertiary)',
                                    background: 'var(--bg-primary)',
                                    color: 'white'
                                }}
                            >
                                <option value="">Select Logic</option>
                                {currentWalletModes.map(mode => (
                                    <option key={mode} value={mode}>{mode}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {type === 'transfer' && (
                        <div>
                            <label style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '0.5rem', fontSize: '0.875rem' }}>To Account</label>
                            <select
                                value={toWalletId}
                                onChange={e => setToWalletId(e.target.value)}
                                required
                                style={{
                                    width: '100%',
                                    padding: '0.75rem',
                                    borderRadius: 'var(--radius-sm)',
                                    border: '1px solid var(--bg-tertiary)',
                                    background: 'var(--bg-primary)',
                                    color: 'white'
                                }}
                            >
                                <option value="">Select Account</option>
                                {wallets.map(w => (
                                    <option key={w.id} value={w.id} disabled={w.id === walletId}>{w.name} (₹{w.balance})</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {type === 'savings' && (
                        <div style={{ padding: '0.75rem', background: 'rgba(245, 158, 11, 0.1)', borderRadius: 'var(--radius-sm)', color: '#f59e0b', fontSize: '0.85rem' }}>
                            Money will be moved from <b>Available</b> to <b>Saved</b> partition.
                        </div>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="btn btn-primary"
                    style={{
                        padding: '1rem',
                        fontSize: '1rem',
                        marginTop: '1rem',
                        background: type === 'income' ? 'var(--success)' : (type === 'transfer' ? '#3b82f6' : (type === 'savings' ? '#f59e0b' : 'var(--accent-primary)'))
                    }}
                >
                    {loading ? 'Saving...' : `Save ${type.charAt(0).toUpperCase() + type.slice(1)}`}
                </button>
            </form>

            {/* Save Preset Modal */}
            <Modal isOpen={isPresetModalOpen} onClose={() => setIsPresetModalOpen(false)} title="Save as Preset">
                <form onSubmit={handleSavePreset} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                        <label className="label">Preset Name</label>
                        <input
                            type="text"
                            className="input"
                            value={newPresetName}
                            onChange={e => setNewPresetName(e.target.value)}
                            placeholder="e.g. Morning Coffee, Rent"
                            required
                            autoFocus
                        />
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        This will save the current Amount, Category, Account, and Note as a quick shortcut.
                    </div>
                    <button type="submit" disabled={savingPreset} className="btn btn-primary">
                        {savingPreset ? 'Saving...' : 'Save Preset'}
                    </button>
                </form>
            </Modal>
        </div >
    );
}
