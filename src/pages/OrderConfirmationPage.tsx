import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Package } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { PageBlockSkeleton } from '../components/Skeletons';
import { StoreLayout } from '../components/StoreLayout';
import { apiRequest } from '../services/api';
import type { Order } from '../types/store';
import { formatCurrency } from '../utils/pricing';

export function OrderConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    apiRequest<{ success: boolean; order: Order }>(`/orders/${id}`)
      .then((res) => setOrder(res.order))
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Unable to load order receipt.')
      )
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <StoreLayout>
        <PageBlockSkeleton />
      </StoreLayout>
    );
  }

  if (error || !order) {
    return (
      <StoreLayout>
        <div className="mx-auto max-w-3xl px-4 py-16">
          <EmptyState
            title="Order Receipt Unavailable"
            description={error || 'Order could not be found.'}
            actionLabel="View My Orders"
            actionTo="/orders"
          />
        </div>
      </StoreLayout>
    );
  }

  return (
    <StoreLayout>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-[#d4844a]/35 bg-[#231916] p-7 sm:p-10">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#d4844a]">
              Roastery Order Confirmed
            </p>
            <h1
              className="mt-1 text-4xl font-medium text-[#f6eee6]"
              style={{ fontFamily: 'var(--serif)' }}
            >
              Thank you for your order
            </h1>
            <p className="mt-2 text-sm text-[#c2b3a6]">
              Order <strong className="font-mono text-[#f6eee6]">{order.orderNumber}</strong>{' '}
              has been placed and paid via {order.paymentMethod}.
            </p>
          </div>

          <div className="mt-8 grid gap-4 rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#1b1412] p-5 sm:grid-cols-2">
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#c2b3a6]">
                Delivery Destination
              </p>
              <p className="mt-1.5 text-sm font-medium text-[#f6eee6]">
                {order.addressSnapshot.fullName}
              </p>
              <p className="mt-0.5 text-xs text-[#c2b3a6]">
                {order.addressSnapshot.street}, {order.addressSnapshot.city},{' '}
                {order.addressSnapshot.state} {order.addressSnapshot.postalCode}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#c2b3a6]">
                Status &amp; Payment
              </p>
              <p className="mt-1.5 text-sm font-medium text-[#f6eee6]">
                Fulfillment: <span className="text-[#d4844a]">{order.orderStatus}</span>
              </p>
              <p className="mt-0.5 text-xs text-emerald-400">
                Payment: {order.paymentStatus} ({order.paymentMethod})
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-3 border-t border-[rgba(246,238,230,0.12)] pt-6">
            {order.itemsSnapshot.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-3">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-12 w-12 rounded-lg object-cover bg-[#120d0c]"
                  />
                  <div>
                    <p className="font-medium text-[#f6eee6]">{item.name}</p>
                    <p className="text-xs text-[#c2b3a6]">
                      {item.variant.grindType} · {item.variant.bagSize} × {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-medium text-[#f6eee6]">
                  {formatCurrency(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          <dl className="mt-6 space-y-2 border-t border-[rgba(246,238,230,0.12)] pt-4 text-sm">
            <div className="flex justify-between text-[#c2b3a6]">
              <dt>Subtotal</dt>
              <dd>{formatCurrency(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between text-[#c2b3a6]">
              <dt>Tax</dt>
              <dd>{formatCurrency(order.tax)}</dd>
            </div>
            <div className="flex justify-between text-[#c2b3a6]">
              <dt>Shipping</dt>
              <dd>{order.shippingFee === 0 ? 'Complimentary' : formatCurrency(order.shippingFee)}</dd>
            </div>
            <div className="flex justify-between pt-2 text-base font-semibold text-[#f6eee6]">
              <dt>Total Paid</dt>
              <dd className="text-[#d4844a]">{formatCurrency(order.totalAmount)}</dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to={`/orders/${order._id}`}
              className="inline-flex items-center gap-2 rounded-full bg-[#d4844a] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#120d0c] transition hover:bg-[#e1965d]"
            >
              <Package className="h-4 w-4" />
              Track Order Status
            </Link>
            <Link
              to="/shop"
              className="inline-flex items-center rounded-full border border-[rgba(246,238,230,0.28)] px-6 py-3 text-xs font-medium uppercase tracking-[0.14em] text-[#f6eee6] transition hover:border-[#d4844a] hover:text-[#d4844a]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </StoreLayout>
  );
}
