import { Link, useNavigate } from 'react-router-dom';
import { useAuth, homePath } from '../AuthContext.jsx';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <Link to={homePath(user)} className="brand">
            <span className="logo">PF</span> PO Finance
          </Link>
          <div className="topbar-right">
            <span className="who">
              {user.companyName} <span className="pill">{user.role === 'ADMIN' ? 'Admin' : 'Supplier'}</span>
            </span>
            <button className="btn ghost" onClick={() => { logout(); navigate('/login'); }}>Sign out</button>
          </div>
        </div>
      </header>
      <main className="container page">{children}</main>
    </>
  );
}
