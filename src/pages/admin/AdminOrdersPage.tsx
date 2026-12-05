import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { PageBlockSkeleton } from '../../components/Skeletons';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../services/api';
import type { Order, OrderStatus } from '../../types/store';
import { formatCurrency } from '../../utils/pricing';

const STATUS_OPTIONS: OrderStatus[] = [
  'Placed',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export function AdminOrdersPage() {
  const { showToast } = useToast();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ success: boolean; orders: Order[] }>(
        '/admin/orders',
        {
          params: {
            status: statusFilter !== 'all' ? statusFilter : undefined,
            search: search.trim() || undefined,
            limit: 50,
          },
        }
      );
      setOrders(res.orders || []);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load orders.', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, showToast]);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      const res = await apiRequest<{
        success: boolean;
        order: Order;
        message: string;
      }>(`/admin/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ orderStatus: nextStatus }),
      });
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? res.order : o))
      );
      showToast(res.message || `Order updated to ${nextStatus}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update status.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AdminLayout
      title="Order Fulfillment"
      subtitle="Review all customer orders and advance fulfillment stages."
    >
      <div className="flex flex-col gap-3 rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#c2b3a6]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order number (TB-2026-...) or recipient…"
            className="w-full rounded-xl border border-[rgba(246,238,230,0.16)] bg-[#1b1412] py-2.5 pr-4 pl-10 text-sm text-[#f6eee6]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[rgba(246,238,230,0.16)] bg-[#1b1412] px-4 py-2.5 text-sm text-[#f6eee6]"
        >
          <option value="all">All Statuses</option>
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <PageBlockSkeleton />
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[rgba(246,238,230,0.18)] p-10 text-center text-sm text-[#c2b3a6]">
          No customer orders match that filter.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[rgba(246,238,230,0.12)] text-[10px] uppercase tracking-[0.14em] text-[#c2b3a6]">
                  <th className="px-4 py-3.5">Order #</th>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Items</th>
                  <th className="px-4 py-3.5">Total</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-4 py-3.5">Fulfillment Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(246,238,230,0.08)]">
                {orders.map((order) => {
                  const customerName =
                    typeof order.userId === 'object' && order.userId !== null
                      ? order.userId.name
                      : order.addressSnapshot.fullName;
                  const customerEmail =
                    typeof order.userId === 'object' && order.userId !== null
                      ? order.userId.email
                      : '';
                  return (
                    <tr key={order._id} className="hover:bg-[#1b1412]/40">
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/orders/${order._id}`}
                          className="font-mono text-xs font-semibold text-[#d4844a] hover:underline"
                        >
                          {order.orderNumber}
                        </Link>
                        <p className="mt-0.5 text-[11px] text-[#c2b3a6]">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#f6eee6]">{customerName}</p>
                        {customerEmail && (
                          <p className="text-xs text-[#c2b3a6]">{customerEmail}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#c2b3a6]">
                        {order.itemsSnapshot.map((i) => `${i.name} (×${i.quantity})`).join(', ')}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#f6eee6]">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                          {order.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          aria-label={`Order status for ${order.orderNumber}`}
                          disabled={updatingId === order._id}
                          value={order.orderStatus}
                          onChange={(e) =>
                            void handleStatusChange(
                              order._id,
                              e.target.value as OrderStatus
                            )
                          }
                          className="rounded-xl border border-[rgba(246,238,230,0.2)] bg-[#1b1412] px-3 py-1.5 text-xs font-medium text-[#f6eee6] focus:border-[#d4844a] focus:outline-none disabled:opacity-50"
                        >
                          {STATUS_OPTIONS.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
