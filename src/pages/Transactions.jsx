import React, { useState, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useCollection } from '../hooks/useFirestore';
import { format } from 'date-fns';
import { Search, Filter, Calendar, ArrowUpRight, ArrowDownLeft, ArrowRight, Wallet, List, X, IndianRupee } from 'lucide-react';
import Modal from '../components/Modal'; // Import Modal

export default function Transactions() {
    const { currentUser } = useAuth();
    const { documents: transactions } = useCollection('transactions', currentUser, ['date', 'desc']);
    const { documents: categories } = useCollection('categories', currentUser);
    const { documents: wallets } = useCollection('wallets', currentUser);

    // Filters State
    const [typeFilter, setTypeFilter] = useState('all'); // all, expense, income, transfer, savings
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [dateMode, setDateMode] = useState('month'); // all, today, specific, month, year
    const [dateValue, setDateValue] = useState(new Date().toISOString().slice(0, 7)); // Default to current month YYYY-MM
    const [accountFilter, setAccountFilter] = useState('all'); // NEW: Account Filter
    const [paymentModeFilter, setPaymentModeFilter] = useState('all'); // NEW: Payment Mode Filter

    // Modal State
    const [selectedTransaction, setSelectedTransaction] = useState(null); // For Details Modal

    // Derived Logic
    const filteredTransactions = useMemo(() => {
        if (!transactions) return [];

        return transactions.filter(t => {
            // 1. Type Filter
            if (typeFilter !== 'all' && t.type !== typeFilter) return false;

            // 2. Category Filter
            if (categoryFilter !== 'all' && t.categoryId !== categoryFilter) return false;

            // 3. Account Filter
            if (accountFilter !== 'all') {
                if (t.walletId !== accountFilter && t.toWalletId !== accountFilter) return false;
            }

            // 4. Payment Mode Filter
            if (paymentModeFilter !== 'all' && t.paymentMode !== paymentModeFilter) return false;

            // 5. Date Filter
            const tDate = new Date(t.date);
            const tDateStr = tDate.toISOString().slice(0, 10);
            const tMonthStr = tDate.toISOString().slice(0, 7);
            const tYearStr = tDate.getFullYear().toString();

            if (dateMode === 'today') {
                const today = new Date().toISOString().slice(0, 10);
                if (tDateStr !== today) return false;
            } else if (dateMode === 'specific') {
                if (tDateStr !== dateValue) return false;
            } else if (dateMode === 'month') {
                if (tMonthStr !== dateValue) return false;
            } else if (dateMode === 'year') {
                if (tYearStr !== dateValue) return false;
            }

            return true;
        });
    }, [transactions, typeFilter, categoryFilter, dateMode, dateValue, accountFilter, paymentModeFilter]);

    // Helpers
    const formatAmount = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR'
        }).format(amount);
    };

    const getCategory = (id) => categories?.find(c => c.id === id);
    const getWallet = (id) => wallets?.find(w => w.id === id);

    // Collect all available payment modes from wallets for the filter dropdown
    const availablePaymentModes = useMemo(() => {
        if (!wallets) return [];
        const modes = new Set();
        wallets.forEach(w => {
            if (w.paymentModes) {
                w.paymentModes.forEach(m => modes.add(m));
            }
        });
        return Array.from(modes);
    }, [wallets]);

    return (
        <div className="container" style={{ paddingBottom: '80px' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <List size={24} color="var(--accent-primary)" />
                Transactions
            </h1>

            {/* Filters Section */}
            <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>

                    {/* Type Filter */}
                    <div>
                        <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Type</label>
                        <select
                            value={typeFilter}
                            onChange={(e) => setTypeFilter(e.target.value)}
                            style={{ width: '100%', padding: '0.5rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-primary)', color: 'white', border: '1px solid var(--bg-tertiary)' }}
                        >
                            <option value="all">All Types</option>
                            <option value="expense">Expense</option>
                            <option value="income">Income</option>
                            <option value="transfer">Transfer</option>
                            <option value="savings">Savings</option>
                        </select>
                    </div>

                    {/* Category Filter */}
                    <div>
                        <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Category</label>
                        <select
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value)}
                            disabled={typeFilter === 'transfer'}
                            style={{ width: '100%', padding: '0.5rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-primary)', color: 'white', border: '1px solid var(--bg-tertiary)', opacity: typeFilter === 'transfer' ? 0.5 : 1 }}
                        >
                            <option value="all">All Categories</option>
                            {categories && categories.map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Account Filter */}
                    <div>
                        <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Account</label>
                        <select
                            value={accountFilter}
                            onChange={(e) => setAccountFilter(e.target.value)}
                            style={{ width: '100%', padding: '0.5rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-primary)', color: 'white', border: '1px solid var(--bg-tertiary)' }}
                        >
                            <option value="all">All Accounts</option>
                            {wallets && wallets.map(w => (
                                <option key={w.id} value={w.id}>{w.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Payment Mode Filter */}
                    <div>
                        <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Payment Mode</label>
                        <select
                            value={paymentModeFilter}
                            onChange={(e) => setPaymentModeFilter(e.target.value)}
                            style={{ width: '100%', padding: '0.5rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-primary)', color: 'white', border: '1px solid var(--bg-tertiary)' }}
                        >
                            <option value="all">All Modes</option>
                            {availablePaymentModes.map(mode => (
                                <option key={mode} value={mode}>{mode}</option>
                            ))}
                        </select>
                    </div>

                    {/* Date Mode */}
                    <div>
                        <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Time Period</label>
                        <select
                            value={dateMode}
                            onChange={(e) => {
                                setDateMode(e.target.value);
                                if (e.target.value === 'specific') setDateValue(new Date().toISOString().slice(0, 10));
                                if (e.target.value === 'month') setDateValue(new Date().toISOString().slice(0, 7));
                                if (e.target.value === 'year') setDateValue(new Date().getFullYear().toString());
                            }}
                            style={{ width: '100%', padding: '0.5rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-primary)', color: 'white', border: '1px solid var(--bg-tertiary)' }}
                        >
                            <option value="all">All Time</option>
                            <option value="today">Today</option>
                            <option value="specific">Specific Date</option>
                            <option value="month">Month</option>
                            <option value="year">Year</option>
                        </select>
                    </div>

                    {/* Conditional Date Input */}
                    {(dateMode === 'specific' || dateMode === 'month' || dateMode === 'year') && (
                        <div>
                            <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                                {dateMode === 'specific' ? 'Select Date' : (dateMode === 'month' ? 'Select Month' : 'Select Year')}
                            </label>
                            {dateMode === 'year' ? (
                                <select
                                    value={dateValue}
                                    onChange={(e) => setDateValue(e.target.value)}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-primary)', color: 'white', border: '1px solid var(--bg-tertiary)' }}
                                >
                                    {[2023, 2024, 2025, 2026, 2027].map(y => (
                                        <option key={y} value={y}>{y}</option>
                                    ))}
                                </select>
                            ) : (
                                <input
                                    type={dateMode === 'specific' ? 'date' : 'month'}
                                    value={dateValue}
                                    onChange={(e) => setDateValue(e.target.value)}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-primary)', color: 'white', border: '1px solid var(--bg-tertiary)' }}
                                />
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Results List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {filteredTransactions.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                        <p>No transactions found matching filters.</p>
                    </div>
                ) : (
                    filteredTransactions.map(t => {
                        const cat = getCategory(t.categoryId);
                        const wallet = getWallet(t.walletId);
                        const toWallet = t.toWalletId ? getWallet(t.toWalletId) : null;

                        // Icon Logic
                        let Icon = ArrowUpRight;
                        let color = 'var(--text-primary)';
                        let sign = '';

                        if (t.type === 'expense') {
                            Icon = ArrowUpRight;
                            color = 'var(--text-primary)';
                            sign = '-';
                        } else if (t.type === 'income') {
                            Icon = ArrowDownLeft;
                            color = 'var(--success)';
                            sign = '+';
                        } else if (t.type === 'transfer') {
                            Icon = ArrowRight;
                            color = '#3b82f6';
                            sign = '';
                        } else if (t.type === 'savings') {
                            Icon = Wallet;
                            color = '#f59e0b';
                            sign = '';
                        }

                        return (
                            <div
                                key={t.id}
                                className="card"
                                onClick={() => setSelectedTransaction(t)} // OPEN MODAL
                                style={{
                                    padding: '1rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    cursor: 'pointer',
                                    transition: 'background-color 0.2s',
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-secondary)'}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <div style={{
                                        width: '40px', height: '40px', borderRadius: '50%',
                                        background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: '1.2rem'
                                    }}>
                                        {cat ? cat.icon : <Icon size={20} color={color} />}
                                    </div>
                                    <div>
                                        <div style={{ fontWeight: '500', color: 'var(--text-primary)' }}>
                                            {t.note || (t.type.charAt(0).toUpperCase() + t.type.slice(1))}
                                        </div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                            {format(new Date(t.date), 'dd MMM yyyy')} • {wallet?.name}
                                            {t.paymentMode && ` • ${t.paymentMode}`}
                                            {toWallet && ` -> ${toWallet.name}`}
                                        </div>
                                    </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontWeight: '600', color: t.type === 'income' ? 'var(--success)' : 'var(--text-primary)' }}>
                                        {sign}{formatAmount(t.amount)}
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                                        {t.type}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Transaction Details Modal */}
            {selectedTransaction && (
                <Modal isOpen={!!selectedTransaction} onClose={() => setSelectedTransaction(null)} title="Transaction Details">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'center', textAlign: 'center' }}>

                        {/* Amount & Type */}
                        <div>
                            <div style={{
                                fontSize: '2.5rem',
                                fontWeight: 'bold',
                                color: selectedTransaction.type === 'income' ? 'var(--success)' :
                                    (selectedTransaction.type === 'expense' ? 'var(--text-primary)' :
                                        (selectedTransaction.type === 'savings' ? '#f59e0b' : '#3b82f6'))
                            }}>
                                {formatAmount(selectedTransaction.amount)}
                            </div>
                            <div style={{
                                textTransform: 'uppercase',
                                fontSize: '0.85rem',
                                letterSpacing: '1px',
                                color: 'var(--text-secondary)',
                                marginTop: '0.25rem'
                            }}>
                                {selectedTransaction.type}
                            </div>
                        </div>

                        {/* Image Preview */}
                        {selectedTransaction.imageUrl && (
                            <div style={{ width: '100%', maxWidth: '300px', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--bg-tertiary)' }}>
                                <img src={selectedTransaction.imageUrl} alt="Receipt" style={{ width: '100%', display: 'block' }} />
                                <div style={{ padding: '0.5rem', background: 'var(--bg-primary)', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                    Shared Image / Receipt
                                </div>
                            </div>
                        )}

                        {/* Details Grid */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', width: '100%', textAlign: 'left' }}>
                            <div className="card" style={{ padding: '1rem', background: 'var(--bg-primary)' }}>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Date</div>
                                <div style={{ fontWeight: '500' }}>
                                    {format(new Date(selectedTransaction.date), 'dd MMM yyyy, h:mm a')}
                                </div>
                            </div>

                            <div className="card" style={{ padding: '1rem', background: 'var(--bg-primary)' }}>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Category</div>
                                <div style={{ fontWeight: '500' }}>
                                    {getCategory(selectedTransaction.categoryId)?.name || 'Uncategorized'}
                                </div>
                            </div>

                            <div className="card" style={{ padding: '1rem', background: 'var(--bg-primary)' }}>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Account</div>
                                <div style={{ fontWeight: '500' }}>
                                    {getWallet(selectedTransaction.walletId)?.name || 'Unknown Account'}
                                </div>
                                {selectedTransaction.paymentMode && (
                                    <div style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', marginTop: '0.25rem' }}>
                                        Via {selectedTransaction.paymentMode}
                                    </div>
                                )}
                            </div>

                            {selectedTransaction.type === 'transfer' && (
                                <div className="card" style={{ padding: '1rem', background: 'var(--bg-primary)' }}>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>To Account</div>
                                    <div style={{ fontWeight: '500' }}>
                                        {getWallet(selectedTransaction.toWalletId)?.name || 'Unknown'}
                                    </div>
                                </div>
                            )}

                            <div className="card" style={{ padding: '1rem', background: 'var(--bg-primary)', gridColumn: 'span 2' }}>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Note</div>
                                <div style={{ fontWeight: '500' }}>
                                    {selectedTransaction.note || 'No notes added.'}
                                </div>
                            </div>
                        </div>

                    </div>
                </Modal>
            )}
        </div>
    );
}
