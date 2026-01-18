import React, { useState, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useCollection, useFirestore } from '../hooks/useFirestore';
import { Plus, TrendingUp, TrendingDown, Trash2 } from 'lucide-react';
import Modal from '../components/Modal';

export default function Investments() {
    const { currentUser } = useAuth();
    const { documents: investments } = useCollection('investments', currentUser);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isUpdateOpen, setIsUpdateOpen] = useState(false);
    const [selectedAsset, setSelectedAsset] = useState(null);
    const [newValue, setNewValue] = useState('');

    const [newAsset, setNewAsset] = useState({ name: '', type: 'Stock', invested: '', current: '' });
    const { addDocument, deleteDocument, updateDocument } = useFirestore('investments'); // Add updateDocument
    const [loading, setLoading] = useState(false);

    // Stats
    const stats = useMemo(() => {
        const totalInvested = investments.reduce((acc, i) => acc + parseFloat(i.invested || 0), 0);
        const totalCurrent = investments.reduce((acc, i) => acc + parseFloat(i.current || 0), 0);
        const totalReturn = totalCurrent - totalInvested;
        const returnPercentage = totalInvested > 0 ? (totalReturn / totalInvested) * 100 : 0;

        return { totalInvested, totalCurrent, totalReturn, returnPercentage };
    }, [investments]);

    const handleAdd = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await addDocument(currentUser, {
                name: newAsset.name,
                type: newAsset.type,
                invested: parseFloat(newAsset.invested),
                current: parseFloat(newAsset.current),
                date: new Date().toISOString()
            });
            setIsModalOpen(false);
            setNewAsset({ name: '', type: 'Stock', invested: '', current: '' });
        } catch (err) {
            console.error(err);
        }
        setLoading(false);
    };

    const [isUpdateMode, setIsUpdateMode] = useState(false);

    const handleUpdateValue = async (e) => {
        e.preventDefault();
        if (!selectedAsset || !newValue) return;
        setLoading(true);
        try {
            await updateDocument(currentUser, selectedAsset.id, {
                current: parseFloat(newValue)
            });
            setIsUpdateMode(false);
            setSelectedAsset(prev => ({ ...prev, current: parseFloat(newValue) }));
            setNewValue('');
        } catch (err) {
            console.error(err);
        }
        setLoading(false);
    };

    const openDetails = (asset) => {
        setSelectedAsset(asset);
        setIsUpdateMode(false);
    };

    const handleDelete = async (id) => {
        if (window.confirm("Delete this investment?")) {
            await deleteDocument(currentUser, id);
        }
    };

    return (
        <div className="container" style={{ paddingBottom: '80px' }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>Investments</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Track your portfolio performance</p>
                </div>
                <button
                    className="btn btn-primary"
                    onClick={() => setIsModalOpen(true)}
                    style={{ padding: '0.5rem 1rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}
                >
                    <Plus size={18} /> Add Asset
                </button>
            </div>

            {/* Portfolio Card */}
            <div className="card" style={{ marginBottom: '2rem', background: 'linear-gradient(135deg, var(--bg-secondary) 0%, rgba(225, 29, 72, 0.1) 100%)' }}>
                <div style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Total Portfolio Value</div>
                <div style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '1rem' }}>
                    ₹{stats.totalCurrent.toLocaleString()}
                </div>

                <div style={{ display: 'flex', gap: '2rem' }}>
                    <div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Invested</div>
                        <div style={{ fontWeight: '600' }}>₹{stats.totalInvested.toLocaleString()}</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Returns</div>
                        <div style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px', color: stats.totalReturn >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                            {stats.totalReturn >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                            ₹{Math.abs(stats.totalReturn).toLocaleString()} ({stats.returnPercentage.toFixed(1)}%)
                        </div>
                    </div>
                </div>
            </div>

            {/* Asset List */}
            <div style={{ display: 'grid', gap: '1rem' }}>
                {investments.map(asset => {
                    const ret = parseFloat(asset.current) - parseFloat(asset.invested);
                    const retPerc = (ret / parseFloat(asset.invested)) * 100;

                    return (
                        <div key={asset.id}
                            className="card"
                            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', transition: 'transform 0.1s' }}
                            onClick={() => openDetails(asset)}
                        >
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{asset.name}</div>
                                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '2px' }}>{asset.type}</div>
                            </div>

                            <div style={{ textAlign: 'right', marginRight: '1rem' }}>
                                <div style={{ fontWeight: 'bold' }}>
                                    ₹{asset.current.toLocaleString()}
                                </div>
                                <div style={{ fontSize: '0.85rem', color: ret >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                                    {ret >= 0 ? '+' : ''}{retPerc.toFixed(1)}% (₹{ret.toLocaleString()})
                                </div>
                            </div>

                            <button onClick={(e) => { e.stopPropagation(); handleDelete(asset.id); }} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                                <Trash2 size={18} />
                            </button>
                        </div>
                    );
                })}
            </div>

            {/* Add Modal */}
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Asset">
                <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                        <label className="label">Asset Name</label>
                        <input required className="input" placeholder="e.g. Apple Stock" value={newAsset.name} onChange={e => setNewAsset({ ...newAsset, name: e.target.value })} />
                    </div>
                    <div>
                        <label className="label">Type</label>
                        <select className="input" value={newAsset.type} onChange={e => setNewAsset({ ...newAsset, type: e.target.value })}>
                            <option>Stock</option>
                            <option>Mutual Fund</option>
                            <option>Crypto</option>
                            <option>Gold</option>
                            <option>Real Estate</option>
                            <option>Bond</option>
                        </select>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div>
                            <label className="label">Invested Amount</label>
                            <input required type="number" className="input" placeholder="0" value={newAsset.invested} onChange={e => setNewAsset({ ...newAsset, invested: e.target.value })} />
                        </div>
                        <div>
                            <label className="label">Current Value</label>
                            <input required type="number" className="input" placeholder="0" value={newAsset.current} onChange={e => setNewAsset({ ...newAsset, current: e.target.value })} />
                            <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Initial value usually equals invested amount.</p>
                        </div>
                    </div>
                    <button disabled={loading} className="btn btn-primary" style={{ marginTop: '1rem' }}>
                        {loading ? 'Adding...' : 'Add Investment'}
                    </button>
                </form>
            </Modal>

            {/* Asset Details Modal */}
            <Modal isOpen={!!selectedAsset} onClose={() => { setSelectedAsset(null); setIsUpdateMode(false); }} title={selectedAsset?.name || 'Asset Details'}>
                {selectedAsset && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        {/* Header Stats */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div style={{ padding: '1rem', background: 'var(--bg-tertiary)', borderRadius: '8px' }}>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Invested Amount</div>
                                <div style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>₹{selectedAsset.invested.toLocaleString()}</div>
                            </div>
                            <div style={{ padding: '1rem', background: 'var(--bg-tertiary)', borderRadius: '8px' }}>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Current Value</div>
                                <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>₹{selectedAsset.current.toLocaleString()}</div>
                            </div>
                        </div>

                        {/* P/L Highlight */}
                        <div style={{ padding: '1.5rem', background: (selectedAsset.current - selectedAsset.invested) >= 0 ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)', borderRadius: '12px', textAlign: 'center' }}>
                            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Total Profit / Loss</div>
                            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: (selectedAsset.current - selectedAsset.invested) >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                                {selectedAsset.current - selectedAsset.invested >= 0 ? '+' : ''}
                                ₹{(selectedAsset.current - selectedAsset.invested).toLocaleString()}
                            </div>
                            <div style={{ fontSize: '1rem', marginTop: '0.25rem', opacity: 0.9, color: (selectedAsset.current - selectedAsset.invested) >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                                {(((selectedAsset.current - selectedAsset.invested) / selectedAsset.invested) * 100).toFixed(2)}% Return
                            </div>
                        </div>

                        {/* Update Value Section */}
                        {isUpdateMode ? (
                            <form onSubmit={handleUpdateValue} style={{ marginTop: '1rem', padding: '1rem', border: '1px solid var(--bg-tertiary)', borderRadius: '8px' }}>
                                <label className="label">New Market Value</label>
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <input
                                        required
                                        type="number"
                                        className="input"
                                        placeholder="0"
                                        value={newValue}
                                        onChange={e => setNewValue(e.target.value)}
                                        autoFocus
                                    />
                                    <button disabled={loading} className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}>
                                        {loading ? 'Saving...' : 'Save'}
                                    </button>
                                </div>
                                <button type="button" onClick={() => setIsUpdateMode(false)} style={{ marginTop: '0.5rem', background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.8rem', cursor: 'pointer', textDecoration: 'underline' }}>Cancel</button>
                            </form>
                        ) : (
                            <button className="btn btn-primary" onClick={() => { setNewValue(selectedAsset.current); setIsUpdateMode(true); }}>
                                Update Current Value
                            </button>
                        )}

                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '0.5rem' }}>
                            {selectedAsset.type} • Added on {new Date(selectedAsset.date).toLocaleDateString()}
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}
