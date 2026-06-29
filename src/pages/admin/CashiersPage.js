import { Edit3, Save, Trash2, UserPlus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import posApi from '../../services/posApi';
import { shiftLabel, shiftOptions } from '../../utils/format';

const emptyForm = { id: null, name: '', username: '', password: '', role: 'cashier', shift: 'full' };

export default function CashiersPage() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadUsers();
  }, []);

  function loadUsers() {
    posApi.users.list().then(setUsers);
  }

  function editUser(user) {
    setMessage('');
    setForm({ id: user.id, name: user.name, username: user.username, password: '', role: user.role, shift: user.shift || 'full' });
  }

  function resetForm() {
    setForm(emptyForm);
    setMessage('');
  }

  async function saveUser(event) {
    event.preventDefault();
    setMessage('');
    try {
      if (form.id) {
        await posApi.users.update(form);
        setMessage('تم تحديث المستخدم. اترك كلمة المرور فارغة إذا لا تريد تغييرها.');
      } else {
        await posApi.users.create(form);
        setMessage('تم إنشاء المستخدم بنجاح.');
      }
      resetForm();
      loadUsers();
    } catch (error) {
      setMessage(error.message || 'تعذر حفظ المستخدم');
    }
  }

  async function deleteUser(user) {
    const confirmed = window.confirm(`حذف المستخدم ${user.name}؟ لا يمكن حذف كاشير لديه طلبات محفوظة.`);
    if (!confirmed) return;
    setMessage('');
    try {
      await posApi.users.delete(user.id);
      setMessage('تم حذف المستخدم.');
      loadUsers();
    } catch (error) {
      setMessage(error.message || 'تعذر حذف المستخدم');
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">Users</span>
          <h1>إدارة الكاشيرين والمديرين</h1>
        </div>
      </div>

      <section className="content-panel">
        <form className="crud-form" onSubmit={saveUser}>
          <div className="form-grid">
            <label>
              <span>الاسم</span>
              <input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} required />
            </label>
            <label>
              <span>اسم المستخدم</span>
              <input
                value={form.username}
                onChange={(event) => setForm((current) => ({ ...current, username: event.target.value }))}
                required
              />
            </label>
            <label>
              <span>{form.id ? 'كلمة مرور جديدة' : 'كلمة المرور'}</span>
              <input
                type="password"
                value={form.password}
                onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                required={!form.id}
                placeholder={form.id ? 'اتركها فارغة بدون تغيير' : ''}
              />
            </label>
            <label>
              <span>الدور</span>
              <select value={form.role} onChange={(event) => setForm((current) => ({ ...current, role: event.target.value }))}>
                <option value="cashier">cashier</option>
                <option value="admin">admin</option>
              </select>
            </label>
            <label>
              <span>Shift</span>
              <select
                value={form.shift}
                onChange={(event) => setForm((current) => ({ ...current, shift: event.target.value }))}
                disabled={form.role !== 'cashier'}
              >
                {shiftOptions.map((shift) => (
                  <option key={shift.value} value={shift.value}>
                    {shift.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="form-actions">
            <button className="primary-button small" type="submit">
              {form.id ? <Save size={17} /> : <UserPlus size={17} />}
              {form.id ? 'حفظ التعديل' : 'إضافة مستخدم'}
            </button>
            {form.id ? (
              <button className="ghost-button" type="button" onClick={resetForm}>
                <X size={17} />
                إلغاء
              </button>
            ) : null}
          </div>
          {message ? <div className="pos-message">{message}</div> : null}
        </form>
      </section>

      <section className="content-panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>الاسم</th>
                <th>اسم المستخدم</th>
                <th>الدور</th>
                <th>إجراءات</th>
                <th>Shift</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.username}</td>
                  <td>{user.role}</td>
                  <td>{user.role === 'cashier' ? shiftLabel(user.shift) : '-'}</td>
                  <td className="actions-cell">
                    <button className="icon-button" type="button" onClick={() => editUser(user)} title="تعديل / تغيير كلمة المرور">
                      <Edit3 size={16} />
                    </button>
                    <button className="icon-button danger" type="button" onClick={() => deleteUser(user)} title="حذف">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
