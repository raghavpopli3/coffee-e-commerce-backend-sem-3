import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, XCircle } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';
import { PageBlockSkeleton } from '../components/Skeletons';
import { StoreLayout } from '../components/StoreLayout';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/api';
import type { Order, OrderStatus } from '../types/store';
import { formatCurrency } from '../utils/pricing';

const TRACKING_STEPS: OrderStatus[] = ['Placed', 'Confirmed', 'Shipped', 'Delivered'];

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!id) return;
    apiRequest<{ success: boolean; order: Order }>(`/orders/${id}`)
      .then((res) => setOrder(res.order))
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Unable to load order details.')
      )
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancelOrder = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      const res = await apiRequest<{ success: boolean; order: Order; message: string }>(
        `/orders/${order._id}/cancel`,
        { method: 'PUT' }
      );
      setOrder(res.order);
      showToast(res.message || 'Order cancelled.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not cancel order.', 'error');
    } finally {
      setCancelling(false);
      setConfirmCancel(false);
    }
  };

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
            title="Order Not Found"
            description={error || 'Unable to locate this order.'}
            actionLabel="Back to My Orders"
            actionTo="/orders"
          />
        </div>
      </StoreLayout>
    );
  }

  const isCancelled = order.orderStatus === 'Cancelled';
  const activeStepIndex = TRACKING_STEPS.indexOf(order.orderStatus);
  const canCancel = ['Placed', 'Confirmed'].includes(order.orderStatus);

  return (
    <StoreLayout>
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.13em] text-[#c2b3a6] hover:text-[#d4844a]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Orders
        </Link>

        <header className="mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-[rgba(246,238,230,0.14)] pb-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#d4844a]">
              {order.orderNumber}
            </p>
            <h1
              className="mt-1 text-4xl font-medium text-[#f6eee6]"
              style={{ fontFamily: 'var(--serif)' }}
            >
              Order Tracking &amp; Details
            </h1>
            <p className="mt-1 text-xs text-[#c2b3a6]">
              Placed on {new Date(order.createdAt).toLocaleString()}
            </p>
          </div>

          {canCancel && (
            <button
              type="button"
              onClick={() => setConfirmCancel(true)}
              className="cursor-pointer rounded-full border border-[#e06a5a]/50 px-5 py-2 text-xs font-medium uppercase tracking-[0.12em] text-[#f08b7d] transition hover:bg-[#3a1918]"
            >
              Cancel Order
            </button>
          )}
        </header>

        {/* Visual Status Stepper */}
        <section
          aria-label="Order fulfillment status"
          className="mt-8 rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-6"
        >
          {isCancelled ? (
            <div className="flex items-center gap-3 rounded-xl bg-[#3a1918] p-4 text-[#ffd9d4]">
              <XCircle className="h-6 w-6 shrink-0 text-[#f08b7d]" />
              <div>
                <p className="font-medium">Order Cancelled</p>
                <p className="text-xs text-[#ffd9d4]/80">
                  This order was cancelled and inventory has been restocked.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {TRACKING_STEPS.map((step, index) => {
                const completed = index <= activeStepIndex;
                const current = index === activeStepIndex;
                return (
                  <div key={step} className="relative flex flex-col items-center text-center">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-xs font-semibold transition ${
                        completed
                          ? 'border-[#d4844a] bg-[#d4844a] text-[#120d0c]'
                          : 'border-[rgba(246,238,230,0.2)] bg-[#1b1412] text-[#c2b3a6]'
                      }`}
                    >
                      {completed ? <Check className="h-4 w-4" /> : index + 1}
                    </div>
                    <p
                      className={`mt-2 text-xs font-medium uppercase tracking-[0.12em] ${
                        current
                          ? 'text-[#d4844a]'
                          : completed
                            ? 'text-[#f6eee6]'
                            : 'text-[#c2b3a6]/60'
                      }`}
                    >
                      {step}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {order.statusHistory?.length > 0 && (
            <div className="mt-6 border-t border-[rgba(246,238,230,0.1)] pt-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#c2b3a6]">
                Activity Timeline
              </p>
              <ul className="mt-3 space-y-2 text-xs text-[#c2b3a6]">
                {order.statusHistory.map((ev, idx) => (
                  <li key={idx} className="flex flex-wrap justify-between gap-2">
                    <span>
                      <strong className="text-[#f6eee6]">{ev.status}</strong> — {ev.note}
                    </span>
                    <span className="opacity-75">
                      {new Date(ev.timestamp).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Items & Shipping Info */}
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2
              className="text-2xl font-medium text-[#f6eee6]"
              style={{ fontFamily: 'var(--serif)' }}
            >
              Items in Order
            </h2>
            {order.itemsSnapshot.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-4 rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-4"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-16 w-16 rounded-xl object-cover bg-[#120d0c]"
                  />
                  <div>
                    <Link
                      to={`/product/${item.slug}`}
                      className="font-medium text-[#f6eee6] hover:text-[#d4844a]"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-[#c2b3a6]">
                      {item.variant.grindType} · {item.variant.bagSize} × {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-semibold text-[#f6eee6]">
                  {formatCurrency(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          <aside className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-5">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#d4844a]">
                Shipping Snapshot
              </h3>
              <p className="mt-2 text-sm font-medium text-[#f6eee6]">
                {order.addressSnapshot.fullName}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#c2b3a6]">
                {order.addressSnapshot.street}
                <br />
                {order.addressSnapshot.city}, {order.addressSnapshot.state}{' '}
                {order.addressSnapshot.postalCode}
                <br />
                {order.addressSnapshot.country} · {order.addressSnapshot.phone}
              </p>
            </div>

            <div className="rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-5">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#d4844a]">
                Payment Summary
              </h3>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between text-[#c2b3a6]">
                  <dt>Method</dt>
                  <dd className="text-[#f6eee6]">{order.paymentMethod}</dd>
                </div>
                <div className="flex justify-between text-[#c2b3a6]">
                  <dt>Subtotal</dt>
                  <dd className="text-[#f6eee6]">{formatCurrency(order.subtotal)}</dd>
                </div>
                <div className="flex justify-between text-[#c2b3a6]">
                  <dt>Tax</dt>
                  <dd className="text-[#f6eee6]">{formatCurrency(order.tax)}</dd>
                </div>
                <div className="flex justify-between text-[#c2b3a6]">
                  <dt>Shipping</dt>
                  <dd className="text-[#f6eee6]">
                    {order.shippingFee === 0
                      ? 'Complimentary'
                      : formatCurrency(order.shippingFee)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[rgba(246,238,230,0.12)] pt-2 font-semibold text-[#f6eee6]">
                  <dt>Total</dt>
                  <dd className="text-[#d4844a]">{formatCurrency(order.totalAmount)}</dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>

        <ConfirmModal
          open={confirmCancel}
          title="Cancel this order?"
          description={`Are you sure you want to cancel order ${order.orderNumber}? Reserved coffee stock will be released immediately.`}
          confirmLabel="Cancel Order"
          busy={cancelling}
          onConfirm={() => void handleCancelOrder()}
          onCancel={() => setConfirmCancel(false)}
        />
      </div>
    </StoreLayout>
  );
}
