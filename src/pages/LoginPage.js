import { LockKeyhole, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import posApi from '../services/posApi';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: 'admin', password: 'admin123' });
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    posApi.users
      .list()
      .then((loadedUsers) => {
        setUsers(loadedUsers);
        if (loadedUsers.length && !loadedUsers.some((loadedUser) => loadedUser.username === form.username)) {
          setForm((current) => ({ ...current, username: loadedUsers[0].username }));
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/cashier'} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const authenticatedUser = await login(form.username, form.password);
      const destination = location.state?.from?.pathname || (authenticatedUser.role === 'admin' ? '/admin' : '/cashier');
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || 'تعذر تسجيل الدخول');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-panel">
        <div className="login-copy">
          <span className="eyebrow">Restaurant POS</span>
          <h1>نظام كاشير المطعم</h1>
          <p>واجهة عربية لإدارة المبيعات، الطلبات، التقارير، وطباعة الإيصالات من تطبيق سطح مكتب واحد.</p>
        </div>
        <form className="login-form" onSubmit={handleSubmit}>
          <h2>تسجيل الدخول</h2>
          <label>
            <span>اسم المستخدم</span>
            <div className="input-with-icon">
              <UserRound size={18} />
              {users.length ? (
                <select
                  value={form.username}
                  onChange={(event) => setForm((current) => ({ ...current, username: event.target.value }))}
                  autoFocus
                >
                  {users.map((loginUser) => (
                    <option key={loginUser.id} value={loginUser.username}>
                      {loginUser.name} - {loginUser.username}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={form.username}
                  onChange={(event) => setForm((current) => ({ ...current, username: event.target.value }))}
                  autoFocus
                />
              )}
            </div>
          </label>
          <label>
            <span>كلمة المرور</span>
            <div className="input-with-icon">
              <LockKeyhole size={18} />
              <input
                type="password"
                value={form.password}
                onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
              />
            </div>
          </label>
          {error ? <div className="form-error">{error}</div> : null}
          <button className="primary-button" type="submit" disabled={loading}>
            {loading ? 'جاري الدخول...' : 'دخول'}
          </button>
          <div className="login-hints">
            <span>admin / admin123</span>
            <span>cashier / cashier123</span>
          </div>
        </form>
      </section>
    </main>
  );
}
