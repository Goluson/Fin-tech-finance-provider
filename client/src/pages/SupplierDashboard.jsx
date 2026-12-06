import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import Stat from '../components/Stat.jsx';
import ApplicationsTable from '../components/ApplicationsTable.jsx';

export default function SupplierDashboard() {
  const { user } = useAuth();
  const [apps, setApps] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.listApplications().then(setApps).catch((e) => setError(e.message));
  }, []);

  const count = (...s) => (apps || []).filter((a) => s.includes(a.status)).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Hello, {user.companyName}</h1>
          <p className="muted">Track every financing request you have submitted.</p>
        </div>
        <Link to="/supplier/new" className="btn primary">+ New financing request</Link>
      </div>

      {apps && (
        <div className="stats">
          <Stat label="Total requests" value={apps.length} />
          <Stat label="Waiting for decision" value={count('PENDING', 'UNDER_REVIEW')} tone="amber" />
          <Stat label="Approved" value={count('APPROVED')} tone="blue" />
          <Stat label="Funded" value={count('PARTIALLY_FUNDED', 'FUNDED')} tone="green" />
        </div>
      )}

      <div className="card">
        {error ? <div className="empty error-text">{error}</div>
          : !apps ? <div className="empty muted">Loading…</div>
          : apps.length === 0 ? (
            <div className="empty">
              <p className="muted">You have no financing requests yet.</p>
              <Link to="/supplier/new" className="btn primary">Create your first request</Link>
            </div>
          ) : <ApplicationsTable rows={apps} />}
      </div>
    </>
  );
}
