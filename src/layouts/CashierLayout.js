import { ClipboardList, LogOut, ShoppingCart } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function CashierLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="cashier-shell">
      <header className="cashier-topbar">
        <div className="brand compact">
          <span className="brand-mark">نقطه البيع</span>
          <div>
            <strong>مطعم الكاشير</strong>
            <small>{user.name}</small>
          </div>
        </div>
        <nav className="top-nav">
          <NavLink to="/cashier" end>
            <ShoppingCart size={18} />
            شاشة البيع
          </NavLink>
          <NavLink to="/cashier/orders">
            <ClipboardList size={18} />
            طلباتي
          </NavLink>
        </nav>
        <button type="button" className="ghost-button" onClick={logout}>
          <LogOut size={18} />
          خروج
        </button>
      </header>
      <main className="cashier-main">
        <Outlet />
      </main>
    </div>
  );
}
