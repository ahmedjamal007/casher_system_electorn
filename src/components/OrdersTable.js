import { Printer } from 'lucide-react';
import { formatCurrency, formatDateTime, paymentLabel } from '../utils/format';

export default function OrdersTable({ orders, onPrint, emptyText = 'لا توجد طلبات' }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>رقم</th>
            <th>التاريخ</th>
            <th>الكاشير</th>
            <th>الدفع</th>
            <th>الإجمالي</th>
            <th>إجراء</th>
          </tr>
        </thead>
        <tbody>
          {orders.length === 0 ? (
            <tr>
              <td colSpan="6" className="empty-cell">
                {emptyText}
              </td>
            </tr>
          ) : (
            orders.map((order) => (
              <tr key={order.id}>
                <td>#{order.id}</td>
                <td>{formatDateTime(order.created_at)}</td>
                <td>{order.cashier_name}</td>
                <td>{paymentLabel(order.payment_method)}</td>
                <td>{formatCurrency(order.total_amount)}</td>
                <td>
                  <button className="icon-button" type="button" onClick={() => onPrint(order.id)} title="إعادة الطباعة">
                    <Printer size={17} />
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
