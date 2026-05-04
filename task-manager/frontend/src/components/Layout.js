import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Avatar = ({ user, size = 32 }) => {
  const initials = user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className="user-avatar" style={{ width: size, height: size, fontSize: size * 0.35 }}>
      {initials}
    </div>
  );
};

export { Avatar };

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">⚡</div>
          <span className="sidebar-brand-name">TaskFlow</span>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-label">Navigation</div>
          <NavLink to="/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <span className="icon">🏠</span> Dashboard
          </NavLink>
          <NavLink to="/projects" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <span className="icon">📁</span> Projects
          </NavLink>
        </div>

        <div className="sidebar-bottom">
          <div className="dropdown" style={{ width: '100%' }}>
            <div className="sidebar-user" onClick={() => setShowUserMenu(!showUserMenu)}>
              <Avatar user={user} />
              <div className="user-info">
                <div className="user-name">{user?.name}</div>
                <div className="user-email">{user?.email}</div>
              </div>
              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>⋯</span>
            </div>
            {showUserMenu && (
              <div className="dropdown-menu" style={{ bottom: '100%', top: 'auto', left: 0, right: 'auto', width: '100%' }}>
                <button className="dropdown-item danger" onClick={handleLogout}>
                  🚪 Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      <main className="main-content" onClick={() => setShowUserMenu(false)}>
        <Outlet />
      </main>
    </div>
  );
}
