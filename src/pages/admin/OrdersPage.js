import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import OrdersTable from '../../components/OrdersTable';
import posApi from '../../services/posApi';
import { useAuth } from '../../auth/AuthContext';

export default function OrdersPage({ mode = 'admin' }) {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [cashiers, setCashiers] = useState([]);
  const [filters, setFilters] = useState({ search: '', date: '', cashierId: '' });

  useEffect(() => {
    if (mode === 'admin') posApi.users.cashiers().then(setCashiers);
  }, [mode]);

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.search, filters.date, filters.cashierId, mode]);

  function loadOrders() {
    posApi.orders
      .list({
        role: mode === 'admin' ? 'admin' : 'cashier',
        userId: user.id,
        ...filters,
      })
      .then(setOrders);
  }

  async function printOrder(orderId) {
    await posApi.orders.print(orderId);
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">Orders</span>
          <h1>{mode === 'admin' ? 'كل الطلبات' : 'طلباتي'}</h1>
        </div>
      </div>

      <section className="content-panel">
        <div className="filters-row">
          <label className="search-box">
            <Search size={17} />
            <input
              placeholder="بحث برقم الطلب أو الكاشير"
              value={filters.search}
              onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
            />
          </label>
          <input
            type="date"
            value={filters.date}
            onChange={(event) => setFilters((current) => ({ ...current, date: event.target.value }))}
          />
          {mode === 'admin' ? (
            <select
              value={filters.cashierId}
              onChange={(event) => setFilters((current) => ({ ...current, cashierId: event.target.value }))}
            >
              <option value="">كل الكاشيرين</option>
              {cashiers.map((cashier) => (
                <option key={cashier.id} value={cashier.id}>
                  {cashier.name}
                </option>
              ))}
            </select>
          ) : null}
        </div>
        <OrdersTable orders={orders} onPrint={printOrder} />
      </section>
    </div>
  );
}
