import StatusBadge from './StatusBadge.jsx';
import { money, shortDate } from '../format.js';

// Shared by the supplier and admin dashboards. showSupplier adds the supplier column for admins.
export default function ApplicationsTable({ rows, showSupplier = false, onRowClick }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {showSupplier && <th>Supplier</th>}
            <th>PO number</th>
            <th>Buyer</th>
            <th className="num">PO value</th>
            <th className="num">Advance requested</th>
            <th>Status</th>
            <th>Submitted</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id} className={onRowClick ? 'clickable' : ''} onClick={() => onRowClick?.(a)}>
              {showSupplier && (
                <td>
                  <strong>{a.supplierCompany}</strong>
                  <div className="muted small">{a.supplierEmail}</div>
                </td>
              )}
              <td><strong>{a.poNumber}</strong></td>
              <td>{a.buyerName}</td>
              <td className="num">{money(a.poTotalValue, a.currency)}</td>
              <td className="num">{money(a.requestedAmount, a.currency)}</td>
              <td>
                <StatusBadge status={a.status} />
                {a.adminNotes && !showSupplier && <div className="muted small note">“{a.adminNotes}”</div>}
              </td>
              <td className="muted">{shortDate(a.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
