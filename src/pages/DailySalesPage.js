import { Printer, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import posApi from '../services/posApi';
import { formatCurrency, paymentLabel, shiftOptions } from '../utils/format';

function rowKey(row) {
  return `${row.cashier_id}-${row.sale_date}-${row.shift}`;
}

export default function DailySalesPage({ mode = 'admin' }) {
  const { user } = useAuth();
  const [cashiers, setCashiers] = useState([]);
  const [sales, setSales] = useState([]);
  const [selectedKeys, setSelectedKeys] = useState([]);
  const [filters, setFilters] = useState({ date: '', cashierId: '', shift: '' });
  const [settings, setSettings] = useState({});
  const [message, setMessage] = useState('');

  const selectedRows = useMemo(() => sales.filter((row) => selectedKeys.includes(rowKey(row))), [sales, selectedKeys]);
  const allSelected = sales.length > 0 && selectedKeys.length === sales.length;

  useEffect(() => {
    if (mode === 'admin') posApi.users.cashiers().then(setCashiers);
    posApi.settings.get().then(setSettings).catch(() => {});
  }, [mode]);

  useEffect(() => {
    loadSales();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.date, filters.cashierId, filters.shift, mode]);

  function queryFor(row) {
    return {
      role: mode === 'admin' ? 'admin' : 'cashier',
      userId: user.id,
      cashierId: row.cashier_id,
      date: row.sale_date,
      shift: row.shift,
    };
  }

  function loadSales() {
    setMessage('');
    setSelectedKeys([]);
    posApi.dailySales
      .list({
        role: mode === 'admin' ? 'admin' : 'cashier',
        userId: user.id,
        ...filters,
      })
      .then(setSales)
      .catch((error) => setMessage(error.message || 'Could not load daily sales'));
  }

  function toggleRow(row) {
    const key = rowKey(row);
    setSelectedKeys((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
  }

  function toggleAll() {
    setSelectedKeys(allSelected ? [] : sales.map(rowKey));
  }

  async function printRows(rows) {
    setMessage('');
    try {
      for (const row of rows) {
        await posApi.dailySales.print(queryFor(row));
      }
      setMessage(`Printed ${rows.length} daily sales receipt(s).`);
    } catch (error) {
      setMessage(error.message || 'Could not print daily sales');
    }
  }

  async function deleteRows(rows) {
    const confirmed = window.confirm(`Delete ${rows.length} selected daily sales record(s)? This deletes the orders inside them.`);
    if (!confirmed) return;
    setMessage('');
    try {
      let deletedOrders = 0;
      for (const row of rows) {
        const result = await posApi.dailySales.delete(queryFor(row));
        deletedOrders += result.deletedOrders || 0;
      }
      setMessage(`Deleted ${deletedOrders} order(s).`);
      loadSales();
    } catch (error) {
      setMessage(error.message || 'Could not delete daily sales');
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">Daily Sales</span>
          <h1>{mode === 'admin' ? 'All Daily Sales' : 'My Daily Sales'}</h1>
        </div>
        <div className="report-restaurant-info">
          <strong>{settings.restaurantName || 'مطعم الكاشير'}</strong>
          <span>{settings.restaurantAddress || 'الخرطوم'}</span>
          <span>{settings.deliveryPhone || '0912300000'}</span>
        </div>
      </div>

      <section className="content-panel">
        <div className="filters-row">
          <label className="search-box compact-filter">
            <Search size={17} />
            <input
              type="date"
              value={filters.date}
              onChange={(event) => setFilters((current) => ({ ...current, date: event.target.value }))}
            />
          </label>
          {mode === 'admin' ? (
            <select
              value={filters.cashierId}
              onChange={(event) => setFilters((current) => ({ ...current, cashierId: event.target.value }))}
            >
              <option value="">All cashiers</option>
              {cashiers.map((cashier) => (
                <option key={cashier.id} value={cashier.id}>
                  {cashier.name}
                </option>
              ))}
            </select>
          ) : null}
          <select value={filters.shift} onChange={(event) => setFilters((current) => ({ ...current, shift: event.target.value }))}>
            <option value="">All shifts</option>
            {shiftOptions.map((shift) => (
              <option key={shift.value} value={shift.value}>
                {shift.label}
              </option>
            ))}
          </select>
          <button className="ghost-button" type="button" onClick={() => printRows(selectedRows)} disabled={!selectedRows.length}>
            <Printer size={17} />
            Print selected
          </button>
          <button className="ghost-button danger" type="button" onClick={() => deleteRows(selectedRows)} disabled={!selectedRows.length}>
            <Trash2 size={17} />
            Delete selected
          </button>
        </div>

        {message ? <div className="pos-message">{message}</div> : null}

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>
                  <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all daily sales" />
                </th>
                <th>Date</th>
                <th>Cashier</th>
                <th>Shift</th>
                <th>Orders</th>
                <th>{paymentLabel('cash')}</th>
                <th>{paymentLabel('bankk')}</th>
                <th>{paymentLabel('fwary')}</th>
                <th>Total</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sales.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan="10">
                    No daily sales found
                  </td>
                </tr>
              ) : (
                sales.map((row) => (
                  <tr key={rowKey(row)}>
                    <td>
                      <input type="checkbox" checked={selectedKeys.includes(rowKey(row))} onChange={() => toggleRow(row)} />
                    </td>
                    <td>{row.sale_date}</td>
                    <td>{row.cashier_name}</td>
                    <td>{row.shift_label}</td>
                    <td>{row.orders_count}</td>
                    <td>{formatCurrency(row.cash_total)}</td>
                    <td>{formatCurrency(row.bankk_total)}</td>
                    <td>{formatCurrency(row.fwary_total)}</td>
                    <td>{formatCurrency(row.total_amount)}</td>
                    <td className="actions-cell">
                      <button className="icon-button" type="button" onClick={() => printRows([row])} title="Print">
                        <Printer size={16} />
                      </button>
                      <button className="icon-button danger" type="button" onClick={() => deleteRows([row])} title="Delete">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
