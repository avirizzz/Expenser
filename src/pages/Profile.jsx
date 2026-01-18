import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { auth } from '../firebase';
import { User, LogOut, Mail, Calendar } from 'lucide-react';

export default function Profile() {
    const { currentUser } = useAuth();

    return (
        <div className="container" style={{ maxWidth: '600px' }}>
            <h2 style={{ marginBottom: '2rem', textAlign: 'center' }}>My Profile</h2>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem', padding: '3rem 1.5rem' }}>

                <div style={{
                    width: '100px',
                    height: '100px',
                    borderRadius: '50%',
                    background: 'var(--bg-tertiary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }}>
                    <User size={48} color="var(--accent-primary)" />
                </div>

                <div style={{ textAlign: 'center' }}>
                    <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Member</h3>
                    <p style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}>
                        <Mail size={16} />
                        {currentUser?.email}
                    </p>
                </div>

                <div style={{ width: '100%', height: '1px', background: 'var(--bg-tertiary)' }} />

                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '1rem', background: 'var(--bg-primary)', borderRadius: 'var(--radius-sm)' }}>
                        <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Calendar size={18} /> Joined
                        </span>
                        <span>{new Date(currentUser?.metadata.creationTime).toLocaleDateString()}</span>
                    </div>
                </div>

                <button
                    onClick={() => auth.signOut()}
                    className="btn"
                    style={{
                        width: '100%',
                        border: '1px solid var(--danger)',
                        color: 'var(--danger)',
                        background: 'rgba(239, 68, 68, 0.05)',
                        marginTop: '1rem'
                    }}
                >
                    <LogOut size={18} style={{ marginRight: '0.5rem' }} />
                    Sign Out
                </button>
            </div>
        </div>
    );
}
