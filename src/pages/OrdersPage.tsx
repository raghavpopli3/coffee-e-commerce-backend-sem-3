import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Package } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { PageBlockSkeleton } from '../components/Skeletons';
import { StoreLayout } from '../components/StoreLayout';
import { apiRequest } from '../services/api';
import type { Order } from '../types/store';
import { formatCurrency } from '../utils/pricing';

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ success: boolean; orders: Order[] }>('/orders')
      .then((res) => setOrders(res.orders || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <StoreLayout>
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="border-b border-[rgba(246,238,230,0.14)] pb-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d4844a]">
            Order History
          </p>
          <h1
            className="mt-1 text-4xl font-medium text-[#f6eee6]"
            style={{ fontFamily: 'var(--serif)' }}
          >
            My Orders
          </h1>
        </header>

        <div className="mt-8 space-y-4">
          {loading ? (
            <PageBlockSkeleton />
          ) : orders.length === 0 ? (
            <EmptyState
              icon={<Package className="h-6 w-6" />}
              title="No orders placed yet"
              description="Once you complete checkout, your roastery order receipts and live fulfillment status will appear here."
              actionLabel="Shop Coffee"
              actionTo="/shop"
            />
          ) : (
            orders.map((order) => (
              <article
                key={order._id}
                className="rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-5 transition hover:border-[#d4844a]/45"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[rgba(246,238,230,0.08)] pb-4">
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#f6eee6]">
                      {order.orderNumber}
                    </p>
                    <p className="mt-0.5 text-xs text-[#c2b3a6]">
                      Placed on {new Date(order.createdAt).toLocaleDateString()} ·{' '}
                      {order.itemsSnapshot.length} item(s)
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] ${
                        order.orderStatus === 'Cancelled'
                          ? 'bg-[#8f1f19]/30 text-[#f08b7d]'
                          : order.orderStatus === 'Delivered'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-[#d4844a]/20 text-[#d4844a]'
                      }`}
                    >
                      {order.orderStatus}
                    </span>
                    <span className="text-base font-semibold text-[#f6eee6]">
                      {formatCurrency(order.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex -space-x-2">
                    {order.itemsSnapshot.slice(0, 4).map((item, idx) => (
                      <img
                        key={idx}
                        src={item.image}
                        alt={item.name}
                        className="h-11 w-11 rounded-lg border border-[#231916] object-cover bg-[#120d0c]"
                      />
                    ))}
                  </div>

                  <Link
                    to={`/orders/${order._id}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(246,238,230,0.22)] px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-[#f6eee6] transition hover:border-[#d4844a] hover:text-[#d4844a]"
                  >
                    Track Order
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </StoreLayout>
  );
}
