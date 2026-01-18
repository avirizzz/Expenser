import React from 'react';
import TransactionForm from '../components/TransactionForm';

export default function AddTransaction() {
    return (
        <div className="container" style={{ maxWidth: '600px' }}>
            <h2 style={{ marginBottom: '1.5rem', textAlign: 'center' }}>Add Transaction</h2>
            <TransactionForm />
        </div>
    );
}
