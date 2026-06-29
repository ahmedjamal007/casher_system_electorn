import { BarChart3, Boxes, CalendarDays, ClipboardList, LayoutDashboard, LogOut, Settings, Tags, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import posApi from '../services/posApi';

const links = [
  { to: '/admin', label: 'لوحه التحكم', icon: LayoutDashboard, end: true },
  { to: '/admin/cashiers', label: 'الكاشير', icon: Users },
  { to: '/admin/products', label: 'المنتجات', icon: Boxes },
  { to: '/admin/categories', label: 'التصنيفات', icon: Tags },
  { to: '/admin/orders', label: 'الطلبات', icon: ClipboardList },
  { to: '/admin/daily-sales', label: 'المبيعات اليوميه', icon: CalendarDays },
  { to: '/admin/reports', label: 'التقارير', icon: BarChart3 },
  { to: '/admin/settings', label: 'الاعدادات', icon: Settings },
];

function logoSrc(path) {
  if (!path) return '';
  return `file:///${path.replace(/\\/g, '/')}`;
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const [settings, setSettings] = useState({ restaurantName: 'Restaurant POS', restaurantLogo: '' });

  useEffect(() => {
    posApi.settings.get().then((loaded) => setSettings((current) => ({ ...current, ...loaded }))).catch(() => {});
  }, []);

  const logo = logoSrc(settings.restaurantLogo);

  return (
    <div className="app-shell admin-shell">
      <aside className="sidebar">
        <div className="brand">
          {logo ? <img className="brand-logo" src={logo} alt="Restaurant logo" /> : <span className="brand-mark">POS</span>}
          <div>
            <strong>{settings.restaurantName || 'Restaurant POS'}</strong>
            <small>Admin Dashboard</small>
          </div>
        </div>
        <nav>
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <div>
            <strong>{user.name}</strong>
            <small>Admin</small>
          </div>
          <button type="button" className="icon-button" onClick={logout} title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </aside>
      <main className="main-area">
        <Outlet />
      </main>
    </div>
  );
}
