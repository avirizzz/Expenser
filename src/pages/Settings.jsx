import React from 'react';
import CategoryManager from '../components/CategoryManager';
import RuleManager from '../components/RuleManager';
import BudgetManager from '../components/BudgetManager';
import PresetManager from '../components/PresetManager';
import { useAuth } from '../contexts/AuthContext';

export default function Settings() {
    const { currentUser } = useAuth();

    return (
        <div className="container">
            <h2 style={{ marginBottom: '1.5rem', color: 'var(--text-primary)' }}>Settings</h2>

            <div style={{ marginBottom: '2rem' }}>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>Account: {currentUser?.email}</p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                <BudgetManager />
                <PresetManager />
                <CategoryManager />
                <RuleManager />
            </div>
        </div>
    );
}
