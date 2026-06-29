import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartPanel from '../../components/ChartPanel';
import posApi from '../../services/posApi';
import { formatCurrency } from '../../utils/format';

const COLORS = ['#0f766e', '#b45309', '#be123c', '#2563eb'];

export default function ReportsPage() {
  const [reports, setReports] = useState(null);

  useEffect(() => {
    posApi.reports.all().then(setReports);
  }, []);

  if (!reports) return <div className="page-loading">جاري تحميل التقارير...</div>;
  const settings = reports.settings || {};

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">Reports</span>
          <h1>تقارير المبيعات</h1>
        </div>
        <div className="report-restaurant-info">
          <strong>{settings.restaurantName || 'مطعم الكاشير'}</strong>
          <span>{settings.restaurantAddress || 'الخرطوم'}</span>
          <span>{settings.deliveryPhone || '0912300000'}</span>
        </div>
      </div>

      <div className="charts-grid three">
        <ChartPanel title="طرق الدفع">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={reports.paymentBreakdown} dataKey="total" nameKey="label" outerRadius={92} label>
                {reports.paymentBreakdown.map((entry, index) => (
                  <Cell key={entry.method} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => formatCurrency(value)} />
            </PieChart>
          </ResponsiveContainer>
        </ChartPanel>
        <ChartPanel title="أداء الكاشيرين">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={reports.cashierPerformance}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Bar dataKey="total" fill="#0f766e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartPanel>
        <ChartPanel title="أفضل المنتجات">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={reports.topProducts}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="quantity" fill="#b45309" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartPanel>
      </div>
    </div>
  );
}
