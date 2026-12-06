import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { money } from '../format.js';

const STEPS = ['Upload PO', 'PO details', 'Advance amount'];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR'];
const QUICK = [60, 50, 40, 25];
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export default function NewRequest() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [file, setFile] = useState(null);
  const [po, setPo] = useState({ poNumber: '', buyerName: '', totalValue: '', currency: 'USD' });
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const total = parseFloat(po.totalValue) || 0;
  const maxAdvance = round2(total * 0.6);
  const requested = parseFloat(amount) || 0;
  const setField = (k) => (e) => setPo({ ...po, [k]: e.target.value });

  function pickFile(e) {
    const f = e.target.files?.[0];
    setError('');
    if (f && f.type !== 'application/pdf') {
      setFile(null);
      return setError('Please choose a PDF file.');
    }
    setFile(f || null);
  }

  function goToAmount(e) {
    e.preventDefault();
    if (!(total > 0)) return setError('Total value must be greater than zero.');
    setError('');
    setAmount(String(maxAdvance)); // start at the maximum; the supplier can lower it
    setStep(3);
  }

  async function submit(e) {
    e.preventDefault();
    if (!(requested > 0)) return setError('Enter the advance amount you need.');
    if (requested > maxAdvance) return setError(`The advance cannot be more than 60% of the order (${money(maxAdvance, po.currency)}).`);
    setError('');
    setBusy(true);
    try {
      const form = new FormData();
      form.append('poNumber', po.poNumber);
      form.append('buyerName', po.buyerName);
      form.append('totalValue', po.totalValue);
      form.append('currency', po.currency);
      form.append('requestedAmount', amount);
      form.append('document', file); // append the file last
      await api.createPO(form); // one call: saves the PDF + PO + financing request
      navigate('/supplier');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="narrow">
      <Link to="/supplier" className="back">← Back</Link>
      <h1>New financing request</h1>
      <p className="muted">Three quick steps. Our team reviews every request manually.</p>

      <ol className="stepper">
        {STEPS.map((label, i) => (
          <li key={label} className={step === i + 1 ? 'active' : step > i + 1 ? 'done' : ''}>
            <span className="dot">{step > i + 1 ? '✓' : i + 1}</span> {label}
          </li>
        ))}
      </ol>

      {error && <div className="alert error">{error}</div>}

      {step === 1 && (
        <div className="card pad stack">
          <h3>Upload your purchase order</h3>
          <p className="muted small">PDF only, up to 25 MB. It is stored privately and only you and our review team can open it.</p>
          <input type="file" accept="application/pdf" onChange={pickFile} />
          {file && <div className="alert ok">Selected: {file.name}</div>}
          <div className="actions end">
            <button className="btn primary" disabled={!file} onClick={() => setStep(2)}>Continue</button>
          </div>
        </div>
      )}

      {step === 2 && (
        <form className="card pad stack" onSubmit={goToAmount}>
          <h3>Purchase order details</h3>
          <label>PO number<input value={po.poNumber} onChange={setField('poNumber')} required /></label>
          <label>Buyer name<input value={po.buyerName} onChange={setField('buyerName')} required /></label>
          <div className="row">
            <label className="grow">Total PO value
              <input type="number" min="0.01" step="0.01" value={po.totalValue} onChange={setField('totalValue')} required />
            </label>
            <label>Currency
              <select value={po.currency} onChange={setField('currency')}>
                {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          </div>
          <div className="actions between">
            <button type="button" className="btn secondary" onClick={() => setStep(1)}>Back</button>
            <button className="btn primary">Continue</button>
          </div>
        </form>
      )}

      {step === 3 && (
        <form className="card pad stack" onSubmit={submit}>
          <h3>How much do you need now?</h3>
          <p className="muted small">
            Your order is worth <strong>{money(total, po.currency)}</strong>. You can take up to 60%
            (<strong>{money(maxAdvance, po.currency)}</strong>) upfront. The rest can be drawn once the order is placed.
          </p>

          <label>Advance amount ({po.currency})
            <input className="big-input" type="number" min="0.01" step="0.01" max={maxAdvance} value={amount}
              onChange={(e) => setAmount(e.target.value)} required />
          </label>

          <div className="chips">
            {QUICK.map((p) => {
              const v = String(round2((total * p) / 100));
              return (
                <button type="button" key={p} className={`chip ${amount === v ? 'active' : ''}`} onClick={() => setAmount(v)}>
                  {p}%{p === 60 ? ' (max)' : ''}
                </button>
              );
            })}
          </div>

          {requested > 0 && (
            <div className="split">
              <div className="split-box green">
                <div className="small">Advance now · {Math.round((requested / total) * 100)}%</div>
                <strong>{money(requested, po.currency)}</strong>
              </div>
              <div className="split-box blue">
                <div className="small">Available after order is placed</div>
                <strong>{money(Math.max(0, round2(total - requested)), po.currency)}</strong>
              </div>
            </div>
          )}

          <div className="actions between">
            <button type="button" className="btn secondary" onClick={() => setStep(2)}>Back</button>
            <button className="btn primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit request'}</button>
          </div>
        </form>
      )}
    </div>
  );
}
