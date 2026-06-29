import { Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import posApi from '../../services/posApi';
import { formatCurrency } from '../../utils/format';

const emptyProduct = { id: null, name: '', price: '', categoryId: '' };
const emptyCategory = { id: null, name: '' };

export default function CatalogPage({ type }) {
  const [catalog, setCatalog] = useState({ categories: [], products: [] });
  const [productForm, setProductForm] = useState(emptyProduct);
  const [categoryForm, setCategoryForm] = useState(emptyCategory);
  const [message, setMessage] = useState('');
  const isProducts = type === 'products';

  const form = isProducts ? productForm : categoryForm;
  const resetForm = () => (isProducts ? setProductForm(emptyProduct) : setCategoryForm(emptyCategory));

  useEffect(() => {
    loadCatalog();
  }, []);

  useEffect(() => {
    setMessage('');
    resetForm();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  const productCounts = useMemo(() => {
    return catalog.products.reduce((counts, product) => {
      counts[product.category_id] = (counts[product.category_id] || 0) + 1;
      return counts;
    }, {});
  }, [catalog.products]);

  function loadCatalog() {
    posApi.catalog.get().then((nextCatalog) => {
      setCatalog(nextCatalog);
      setProductForm((current) => ({
        ...current,
        categoryId: current.categoryId || nextCatalog.categories[0]?.id || '',
      }));
    });
  }

  async function saveItem(event) {
    event.preventDefault();
    setMessage('');
    try {
      if (isProducts) {
        const payload = { ...productForm, price: Number(productForm.price), categoryId: Number(productForm.categoryId) };
        if (productForm.id) await posApi.products.update(payload);
        else await posApi.products.create(payload);
      } else if (categoryForm.id) {
        await posApi.categories.update(categoryForm);
      } else {
        await posApi.categories.create(categoryForm);
      }
      setMessage(isProducts ? 'تم حفظ المنتج.' : 'تم حفظ التصنيف.');
      resetForm();
      loadCatalog();
    } catch (error) {
      setMessage(error.message || 'تعذر الحفظ');
    }
  }

  function editProduct(product) {
    setMessage('');
    setProductForm({ id: product.id, name: product.name, price: product.price, categoryId: product.category_id });
  }

  function editCategory(category) {
    setMessage('');
    setCategoryForm({ id: category.id, name: category.name });
  }

  async function deleteProduct(product) {
    if (!window.confirm(`حذف المنتج ${product.name}؟ لا يمكن حذف منتج مستخدم في طلبات محفوظة.`)) return;
    try {
      await posApi.products.delete(product.id);
      setMessage('تم حذف المنتج.');
      loadCatalog();
    } catch (error) {
      setMessage(error.message || 'تعذر حذف المنتج');
    }
  }

  async function deleteCategory(category) {
    if (!window.confirm(`حذف التصنيف ${category.name}؟ يجب أن يكون التصنيف فارغاً.`)) return;
    try {
      await posApi.categories.delete(category.id);
      setMessage('تم حذف التصنيف.');
      loadCatalog();
    } catch (error) {
      setMessage(error.message || 'تعذر حذف التصنيف');
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">{isProducts ? 'Products' : 'Categories'}</span>
          <h1>{isProducts ? 'إدارة المنتجات' : 'إدارة التصنيفات'}</h1>
        </div>
      </div>

      <section className="content-panel">
        <form className="crud-form" onSubmit={saveItem}>
          {isProducts ? (
            <div className="form-grid product-form-grid">
              <label>
                <span>اسم المنتج</span>
                <input
                  value={productForm.name}
                  onChange={(event) => setProductForm((current) => ({ ...current, name: event.target.value }))}
                  required
                />
              </label>
              <label>
                <span>السعر</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={productForm.price}
                  onChange={(event) => setProductForm((current) => ({ ...current, price: event.target.value }))}
                  required
                />
              </label>
              <label>
                <span>التصنيف</span>
                <select
                  value={productForm.categoryId}
                  onChange={(event) => setProductForm((current) => ({ ...current, categoryId: event.target.value }))}
                  required
                >
                  <option value="">اختر التصنيف</option>
                  {catalog.categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : (
            <div className="form-grid category-form-grid">
              <label>
                <span>اسم التصنيف</span>
                <input
                  value={categoryForm.name}
                  onChange={(event) => setCategoryForm((current) => ({ ...current, name: event.target.value }))}
                  required
                />
              </label>
            </div>
          )}
          <div className="form-actions">
            <button className="primary-button small" type="submit">
              {form.id ? <Save size={17} /> : <Plus size={17} />}
              {form.id ? 'حفظ التعديل' : isProducts ? 'إضافة منتج' : 'إضافة تصنيف'}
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
              {isProducts ? (
                <tr>
                  <th>المنتج</th>
                  <th>التصنيف</th>
                  <th>السعر</th>
                  <th>إجراءات</th>
                </tr>
              ) : (
                <tr>
                  <th>التصنيف</th>
                  <th>عدد المنتجات</th>
                  <th>إجراءات</th>
                </tr>
              )}
            </thead>
            <tbody>
              {isProducts
                ? catalog.products.map((product) => (
                    <tr key={product.id}>
                      <td>{product.name}</td>
                      <td>{product.category_name}</td>
                      <td>{formatCurrency(product.price)}</td>
                      <td className="actions-cell">
                        <button className="icon-button" type="button" onClick={() => editProduct(product)} title="تعديل">
                          <Edit3 size={16} />
                        </button>
                        <button className="icon-button danger" type="button" onClick={() => deleteProduct(product)} title="حذف">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                : catalog.categories.map((category) => (
                    <tr key={category.id}>
                      <td>{category.name}</td>
                      <td>{productCounts[category.id] || 0}</td>
                      <td className="actions-cell">
                        <button className="icon-button" type="button" onClick={() => editCategory(category)} title="تعديل">
                          <Edit3 size={16} />
                        </button>
                        <button className="icon-button danger" type="button" onClick={() => deleteCategory(category)} title="حذف">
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
