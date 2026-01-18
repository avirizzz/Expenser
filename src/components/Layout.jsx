import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Wallet, Target, Settings, PlusCircle, PieChart, TrendingUp, User, Menu, IndianRupee, X, LogOut, List, Landmark } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { auth } from '../firebase';

export default function Layout({ children }) {
    const { pathname } = useLocation();
    const { currentUser } = useAuth();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    // Navigation Items (Used for both Desktop and Mobile Sidebar)
    const navItems = [
        { name: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} /> },
        { name: 'Add Transaction', path: '/add', icon: <PlusCircle size={20} /> },
        { name: 'Transactions', path: '/transactions', icon: <List size={20} /> }, // New
        { name: 'Budgets', path: '/budgets', icon: <PieChart size={20} /> },
        { name: 'Accounts', path: '/wallets', icon: <Landmark size={20} /> }, // Renamed from Wallets
        { name: 'Investments', path: '/investments', icon: <TrendingUp size={20} /> },
        { name: 'Savings', path: '/savings', icon: <IndianRupee size={20} /> },
        { name: 'Goals', path: '/goals', icon: <Target size={20} /> },
        { name: 'Profile', path: '/profile', icon: <User size={20} /> },
        { name: 'Settings', path: '/settings', icon: <Settings size={20} /> },
    ];

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

            {/* Mobile Header (Menu Trigger) */}
            <header className="mobile-header">
                <button onClick={toggleSidebar} style={{ background: 'none', border: 'none', color: 'var(--text-primary)', padding: '0.5rem', cursor: 'pointer' }}>
                    <Menu size={24} />
                </button>
            </header>

            {/* Mobile Sidebar (Drawer) */}
            <div className={`mobile-sidebar-overlay ${isSidebarOpen ? 'open' : ''}`} onClick={() => setIsSidebarOpen(false)} />
            <aside className={`mobile-sidebar ${isSidebarOpen ? 'open' : ''}`}>
                <div style={{ padding: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h1 style={{ color: 'var(--accent-primary)', fontSize: '1.5rem', fontWeight: 'bold', margin: 0 }}>Expenser</h1>
                    <button onClick={() => setIsSidebarOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                        <X size={24} />
                    </button>
                </div>
                <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '0 1rem' }}>
                    {navItems.map((item) => (
                        <Link
                            key={item.path}
                            to={item.path}
                            onClick={() => setIsSidebarOpen(false)}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '1rem',
                                padding: '0.75rem',
                                color: pathname === item.path ? 'var(--accent-primary)' : 'var(--text-secondary)',
                                textDecoration: 'none',
                                borderRadius: 'var(--radius-sm)',
                                backgroundColor: pathname === item.path ? 'rgba(225, 29, 72, 0.1)' : 'transparent',
                                fontWeight: pathname === item.path ? 600 : 400
                            }}
                        >
                            {item.icon}
                            <span>{item.name}</span>
                        </Link>
                    ))}
                    <button
                        onClick={() => auth.signOut()}
                        style={{
                            display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem',
                            color: 'var(--text-secondary)', background: 'none', border: 'none',
                            width: '100%', cursor: 'pointer', textAlign: 'left', font: 'inherit'
                        }}
                    >
                        <LogOut size={20} />
                        <span>Sign Out</span>
                    </button>
                </nav>
            </aside>


            {/* Desktop Sidebar (Persistent) */}
            <aside className="desktop-sidebar" style={{
                position: 'fixed',
                left: 0,
                top: 0,
                bottom: 0,
                width: '240px',
                backgroundColor: 'var(--bg-secondary)',
                padding: '2rem',
                display: 'none', // Default hidden, show via media query
                borderRight: '1px solid var(--bg-tertiary)'
            }}>
                <Link to="/" style={{ textDecoration: 'none' }}>
                    <h1 style={{ color: 'var(--accent-primary)', marginBottom: '3rem', fontSize: '1.5rem', fontWeight: 'bold' }}>
                        Expenser
                    </h1>
                </Link>
                <nav style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {navItems.map((item) => (
                        <Link key={item.path} to={item.path} style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '1rem',
                            padding: '0.75rem',
                            color: pathname === item.path ? 'var(--accent-primary)' : 'var(--text-secondary)',
                            textDecoration: 'none',
                            borderRadius: 'var(--radius-sm)',
                            backgroundColor: pathname === item.path ? 'rgba(225, 29, 72, 0.1)' : 'transparent',
                            fontWeight: pathname === item.path ? 600 : 400
                        }}>
                            {item.icon}
                            <span>{item.name}</span>
                        </Link>
                    ))}
                </nav>
            </aside>

            {/* Main Content */}
            <main className='main-content' style={{ flex: 1, paddingBottom: '80px' }}>
                {children}
            </main>

            {/* Mobile Bottom Nav (Add Button Only) */}
            <nav className="mobile-nav" style={{
                position: 'fixed',
                bottom: 0,
                left: 0,
                right: 0,
                height: '60px',
                backgroundColor: 'var(--bg-secondary)', // Or transparent if desired, but bg ensures visibility
                borderTop: '1px solid var(--bg-tertiary)',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                zIndex: 100
            }}>
                <Link to="/add" style={{
                    position: 'relative',
                    top: '-20px', // Float above
                }}>
                    <div style={{
                        background: 'var(--accent-primary)',
                        borderRadius: '50%',
                        padding: '16px',
                        boxShadow: '0 0 20px var(--accent-glow)',
                        color: 'white',
                        border: '4px solid var(--bg-secondary)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        <PlusCircle size={32} />
                    </div>
                </Link>
            </nav>

        </div>
    );
}
