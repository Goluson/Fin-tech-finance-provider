import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import Stat from '../components/Stat.jsx';
import ApplicationsTable from '../components/ApplicationsTable.jsx';
import { statusLabel } from '../format.js';

const FILTERS = ['ALL', 'PENDING', 'UNDER_REVIEW', 'APPROVED', 'PARTIALLY_FUNDED', 'FUNDED', 'REJECTED'];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [apps, setApps] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [q, setQ] = useState('');

  useEffect(() => {
    api.listApplications().then(setApps).catch((e) => setError(e.message));
  }, []);

  const rows = useMemo(() => {
    const text = q.trim().toLowerCase();
    return (apps || []).filter(
      (a) =>
        (filter === 'ALL' || a.status === filter) &&
        (!text || [a.supplierCompany, a.supplierEmail, a.poNumber, a.buyerName].some((v) => v?.toLowerCase().includes(text)))
    );
  }, [apps, filter, q]);

  const count = (...s) => (apps || []).filter((a) => s.includes(a.status)).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Financing requests</h1>
          <p className="muted">Review supplier applications and record your decisions.</p>
        </div>
      </div>

      {apps && (
        <div className="stats">
          <Stat label="Needs review" value={count('PENDING')} tone="amber" />
          <Stat label="In review" value={count('UNDER_REVIEW')} tone="blue" />
          <Stat label="Approved, awaiting funds" value={count('APPROVED')} tone="blue" />
          <Stat label="Funded" value={count('PARTIALLY_FUNDED', 'FUNDED')} tone="green" />
        </div>
      )}

      <div className="toolbar">
        <div className="chips">
          {FILTERS.map((f) => (
            <button key={f} className={`chip ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
              {f === 'ALL' ? 'All' : statusLabel(f)}
            </button>
          ))}
        </div>
        <input className="search" placeholder="Search supplier, PO or buyer…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="card">
        {error ? <div className="empty error-text">{error}</div>
          : !apps ? <div className="empty muted">Loading…</div>
          : rows.length === 0 ? <div className="empty muted">No requests match.</div>
          : <ApplicationsTable rows={rows} showSupplier onRowClick={(a) => navigate(`/admin/review/${a.id}`)} />}
      </div>
    </>
  );
}
