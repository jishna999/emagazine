import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav style={{ display: 'flex', justifyContent: 'space-between', padding: '1.5rem 2rem', borderBottom: '1px solid var(--border)', background: 'var(--surface)', backdropFilter: 'blur(12px)' }}>
      <Link to="/" style={{ textDecoration: 'none', color: 'var(--text-main)', fontSize: '1.25rem', fontWeight: 800 }}>
        E-Mag<span style={{ color: 'var(--accent-primary)' }}>2026</span>
      </Link>
      
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
        {user ? (
          <>
            {user.role === 'admin' && (
              <>
                <Link to="/admin" style={{ color: 'white', textDecoration: 'none', marginRight: '1rem' }}>Dashboard</Link>
                <Link to="/admin/submissions" style={{ color: 'white', textDecoration: 'none', marginRight: '1rem' }}>Submissions</Link>
              </>
            )}
            {user.role === 'staff' && (
              <Link to="/staff" style={{ color: 'white', textDecoration: 'none', marginRight: '1rem' }}>Prize Panel</Link>
            )}
            {(user.role === 'admin' || user.role === 'staff') && (
              <Link to="/review" style={{ color: 'white', textDecoration: 'none', marginRight: '1rem' }}>Editorial</Link>
            )}
            {user.role === 'student' && (
              <Link to="/student" style={{ color: 'white', textDecoration: 'none', marginRight: '1rem' }}>Dashboard</Link>
            )}
            
            <Link to="/competitions" style={{ color: '#fbbf24', textDecoration: 'none', marginRight: '1.5rem', fontWeight: 'bold' }}>Competitions</Link>

            <span className="category-badge" style={{ marginRight: '1rem', background: 'rgba(255,255,255,0.2)' }}>
              {user.role.toUpperCase()}
            </span>
            <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.9rem' }}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" style={{ textDecoration: 'none', color: 'var(--text-main)', padding: '0.5rem 1rem' }}>Login</Link>
            <Link to="/register" style={{ textDecoration: 'none', background: 'var(--gradient-text)', color: '#000', padding: '0.5rem 1.25rem', borderRadius: '8px', fontWeight: 600 }}>Sign Up</Link>
          </>
        )}
      </div>
    </nav>
  );
}
