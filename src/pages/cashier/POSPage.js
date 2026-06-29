import { Minus, Plus, Printer, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import posApi from '../../services/posApi';
import { formatCurrency, paymentMethods } from '../../utils/format';

export default function POSPage() {
  const { user } = useAuth();
  const [catalog, setCatalog] = useState({ categories: [], products: [] });
  const [activeCategory, setActiveCategory] = useState('all');
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [autoPrint, setAutoPrint] = useState(true);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    posApi.catalog.get().then(setCatalog);
  }, []);

  const products = useMemo(() => {
    if (activeCategory === 'all') return catalog.products;
    return catalog.products.filter((product) => product.category_id === Number(activeCategory));
  }, [activeCategory, catalog.products]);

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  function addToCart(product) {
    setMessage('');
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) {
        return current.map((item) => (item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item));
      }
      return [...current, { ...product, quantity: 1 }];
    });
  }

  function changeQuantity(productId, delta) {
    setCart((current) =>
      current
        .map((item) => (item.id === productId ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  }

  function removeItem(productId) {
    setCart((current) => current.filter((item) => item.id !== productId));
  }

  async function checkout() {
    if (!cart.length) return;
    setLoading(true);
    setMessage('');
    try {
      const result = await posApi.orders.create({
        cashierId: user.id,
        paymentMethod,
        autoPrint,
        items: cart.map((item) => ({ productId: item.id, quantity: item.quantity })),
      });
      setCart([]);
      setMessage(result.printError ? `تم حفظ الطلب #${result.order.id}، لكن الطباعة فشلت: ${result.printError}` : `تم حفظ الطلب #${result.order.id}`);
    } catch (error) {
      setMessage(error.message || 'تعذر إكمال الطلب');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="pos-layout">
      <section className="pos-products">
        <div className="category-strip">
          <button className={activeCategory === 'all' ? 'active' : ''} onClick={() => setActiveCategory('all')} type="button">
            الكل
          </button>
          {catalog.categories.map((category) => (
            <button
              key={category.id}
              className={activeCategory === String(category.id) ? 'active' : ''}
              onClick={() => setActiveCategory(String(category.id))}
              type="button"
            >
              {category.name}
            </button>
          ))}
        </div>

        <div className="product-grid">
          {products.map((product) => (
            <button key={product.id} className="product-tile" type="button" onClick={() => addToCart(product)}>
              <span>{product.name}</span>
              <strong>{formatCurrency(product.price)}</strong>
            </button>
          ))}
        </div>
      </section>

      <aside className="cart-panel">
        <div className="cart-header">
          <h2>السلة</h2>
          <span>{cart.length} أصناف</span>
        </div>
        <div className="cart-items">
          {cart.length === 0 ? (
            <div className="empty-cart">اختر المنتجات لبدء الطلب</div>
          ) : (
            cart.map((item) => (
              <div className="cart-item" key={item.id}>
                <div>
                  <strong>{item.name}</strong>
                  <span>{formatCurrency(item.price)}</span>
                </div>
                <div className="qty-controls">
                  <button type="button" onClick={() => changeQuantity(item.id, -1)} title="تقليل">
                    <Minus size={15} />
                  </button>
                  <span>{item.quantity}</span>
                  <button type="button" onClick={() => changeQuantity(item.id, 1)} title="زيادة">
                    <Plus size={15} />
                  </button>
                  <button type="button" className="danger" onClick={() => removeItem(item.id)} title="حذف">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="payment-box">
          <h3>طريقة الدفع</h3>
          <div className="payment-options">
            {paymentMethods.map((method) => (
              <button
                key={method.value}
                className={paymentMethod === method.value ? 'active' : ''}
                type="button"
                onClick={() => setPaymentMethod(method.value)}
              >
                {method.label}
              </button>
            ))}
          </div>
          <label className="check-row">
            <input type="checkbox" checked={autoPrint} onChange={(event) => setAutoPrint(event.target.checked)} />
            <Printer size={16} />
            طباعة تلقائية بعد الطلب
          </label>
        </div>

        <div className="checkout-box">
          <div className="total-row">
            <span>الإجمالي</span>
            <strong>{formatCurrency(total)}</strong>
          </div>
          {message ? <div className="pos-message">{message}</div> : null}
          <button className="checkout-button" type="button" onClick={checkout} disabled={!cart.length || loading}>
            {loading ? 'جاري الحفظ...' : 'إكمال الطلب'}
          </button>
        </div>
      </aside>
    </div>
  );
}
