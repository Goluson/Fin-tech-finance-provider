import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import { money, shortDate } from '../format.js';

// Button text and colour for each status the admin can move to.
const ACTIONS = {
  UNDER_REVIEW: { label: 'Start review', cls: 'secondary' },
  APPROVED: { label: 'Approve', cls: 'success' },
  REJECTED: { label: 'Reject', cls: 'danger' },
  PARTIALLY_FUNDED: { label: 'Release advance', cls: 'primary' },
  FUNDED: { label: 'Mark fully funded', cls: 'primary' },
};

const Row = ({ label, value }) => (
  <div className="kv"><dt>{label}</dt><dd>{value}</dd></div>
);

export default function AdminReview() {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [docUrl, setDocUrl] = useState(null);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let url;
    api.getApplication(id)
      .then(async (a) => {
        setApp(a);
        setNotes(a.adminNotes || '');
        url = await api.documentUrl(a.poId).catch(() => null);
        setDocUrl(url);
      })
      .catch((e) => setError(e.message));
    return () => url && URL.revokeObjectURL(url);
  }, [id]);

  async function decide(status) {
    setBusy(true);
    setError('');
    try {
      setApp(await api.updateStatus(id, { status, adminNotes: notes }));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (!app) return <div className="card"><div className={`empty ${error ? 'error-text' : 'muted'}`}>{error || 'Loading…'}</div></div>;

  const c = app.currency;
  return (
    <>
      <Link to="/admin" className="back">← All requests</Link>
      <div className="page-head">
        <div>
          <h1>PO {app.poNumber} · {app.buyerName}</h1>
          <p className="muted">From {app.supplierCompany} ({app.supplierEmail}) · {shortDate(app.createdAt)}</p>
        </div>
        <StatusBadge status={app.status} />
      </div>

      <div className="grid-2">
        <div className="stack-lg">
          <div className="card pad">
            <h3>Money</h3>
            <dl>
              <Row label="Total order value" value={money(app.poTotalValue, c)} />
              <Row label="Advance requested (max 60%)" value={`${money(app.requestedAmount, c)}  of  ${money(app.maxAdvance, c)}`} />
              <Row label="Remaining after order is placed" value={money(app.remainingAvailable, c)} />
              <Row label="Disbursed so far" value={money(app.disbursedAmount, c)} />
            </dl>
          </div>

          <div className="card pad">
            <h3>Your decision</h3>
            <label>Notes (visible to the supplier)
              <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Reason, conditions, reference numbers…" />
            </label>
            {error && <div className="alert error">{error}</div>}
            {app.allowedNext.length === 0 ? (
              <p className="muted small">This request is closed, so no further actions are available.</p>
            ) : (
              <div className="actions">
                {app.allowedNext.map((s) => (
                  <button key={s} className={`btn ${ACTIONS[s].cls}`} disabled={busy} onClick={() => decide(s)}>
                    {ACTIONS[s].label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card pad">
          <h3>Purchase order document</h3>
          {docUrl ? (
            <>
              <iframe src={docUrl} title="Purchase order PDF" className="pdf" />
              <a href={docUrl} target="_blank" rel="noreferrer" className="small">Open in new tab →</a>
            </>
          ) : <p className="muted">Document preview is not available.</p>}
        </div>
      </div>
    </>
  );
}
