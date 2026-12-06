import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth, homePath } from './AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import SupplierDashboard from './pages/SupplierDashboard.jsx';
import NewRequest from './pages/NewRequest.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AdminReview from './pages/AdminReview.jsx';

// Route guard: UX only. The real access control is enforced by the Express API.
function Guard({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="center muted">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={homePath(user)} replace />;
  return <Layout>{children}</Layout>;
}

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <div className="center muted">Loading…</div>;
  return <Navigate to={user ? homePath(user) : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/supplier" element={<Guard role="SUPPLIER"><SupplierDashboard /></Guard>} />
      <Route path="/supplier/new" element={<Guard role="SUPPLIER"><NewRequest /></Guard>} />
      <Route path="/admin" element={<Guard role="ADMIN"><AdminDashboard /></Guard>} />
      <Route path="/admin/review/:id" element={<Guard role="ADMIN"><AdminReview /></Guard>} />
      <Route path="*" element={<Home />} />
    </Routes>
  );
}
