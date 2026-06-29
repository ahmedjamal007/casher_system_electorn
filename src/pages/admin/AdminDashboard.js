import { Banknote, ClipboardList, TrendingUp, WalletCards } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartPanel from '../../components/ChartPanel';
import OrdersTable from '../../components/OrdersTable';
import StatCard from '../../components/StatCard';
import posApi from '../../services/posApi';
import { formatCurrency } from '../../utils/format';

export default function AdminDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    posApi.reports.dashboard().then(setData);
  }, []);

  async function printOrder(orderId) {
    await posApi.orders.print(orderId);
  }

  if (!data) return <div className="page-loading">جاري تحميل لوحة التحكم...</div>;
  const settings = data.settings || {};

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">Admin Dashboard</span>
          <h1>نظرة عامة على المطعم</h1>
        </div>
        <div className="report-restaurant-info">
          <strong>{settings.restaurantName || 'مطعم الكاشير'}</strong>
          <span>{settings.restaurantAddress || 'الخرطوم'}</span>
          <span>{settings.deliveryPhone || '0912300000'}</span>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard title="مبيعات اليوم" value={formatCurrency(data.cards.dailySales)} icon={Banknote} tone="green" />
        <StatCard title="مبيعات الشهر" value={formatCurrency(data.cards.monthlySales)} icon={TrendingUp} tone="blue" />
        <StatCard title="مبيعات السنة" value={formatCurrency(data.cards.yearlySales)} icon={WalletCards} tone="gold" />
        <StatCard title="عدد الطلبات" value={data.cards.totalOrders.toLocaleString('ar-SD')} icon={ClipboardList} tone="rose" />
      </div>

      <div className="charts-grid">
        <ChartPanel title="المبيعات عبر الوقت">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={data.salesOverTime}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Line type="monotone" dataKey="total" stroke="#0f766e" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartPanel>
        <ChartPanel title="أفضل المنتجات">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.topProducts}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip formatter={(value) => Number(value).toLocaleString('ar-SD')} />
              <Bar dataKey="quantity" fill="#b45309" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartPanel>
      </div>

      <section className="content-panel">
        <div className="section-title">
          <h2>آخر الطلبات</h2>
        </div>
        <OrdersTable orders={data.recentOrders} onPrint={printOrder} />
      </section>
    </div>
  );
}
