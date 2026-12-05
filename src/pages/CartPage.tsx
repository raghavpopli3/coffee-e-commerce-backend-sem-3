import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { PageBlockSkeleton } from '../components/Skeletons';
import { StoreLayout } from '../components/StoreLayout';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, FREE_SHIPPING_THRESHOLD } from '../utils/pricing';

export function CartPage() {
  const { cart, loading, updateQuantity, removeItem, clearCart } = useCart();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleCheckout = () => {
    if (cart.items.length === 0) return;
    if (!isAuthenticated) {
      showToast('Please sign in to proceed to checkout.', 'info');
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }
    navigate('/checkout');
  };

  const handleQtyChange = async (itemId: string, nextQty: number) => {
    try {
      await updateQuantity(itemId, nextQty);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update quantity.', 'error');
    }
  };

  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - cart.totals.subtotal
  );

  return (
    <StoreLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[rgba(246,238,230,0.14)] pb-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d4844a]">
              Shopping Bag
            </p>
            <h1
              className="mt-1 text-4xl font-medium text-[#f6eee6]"
              style={{ fontFamily: 'var(--serif)' }}
            >
              Your Coffee Selection
            </h1>
          </div>

          {cart.items.length > 0 && (
            <button
              type="button"
              onClick={() => void clearCart()}
              className="cursor-pointer text-xs uppercase tracking-[0.13em] text-[#c2b3a6] underline underline-offset-4 hover:text-[#f08b7d]"
            >
              Clear bag
            </button>
          )}
        </header>

        {loading ? (
          <PageBlockSkeleton />
        ) : cart.items.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              icon={<ShoppingBag className="h-6 w-6" />}
              title="Your coffee bag is empty"
              description="Explore our roasted single origins, espresso blends, or studio brewing vessels to begin an order."
              actionLabel="Browse Coffee Shop"
              actionTo="/shop"
            />
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            {/* Items Column */}
            <div className="space-y-4 lg:col-span-8">
              {!isAuthenticated && (
                <div className="rounded-2xl border border-[#d4844a]/35 bg-[#231916] px-4 py-3 text-xs text-[#f6eee6]">
                  Shopping as guest.{' '}
                  <Link to="/login" state={{ from: '/cart' }} className="font-semibold text-[#d4844a] underline">
                    Sign in
                  </Link>{' '}
                  to sync this bag with your account permanently.
                </div>
              )}

              {cart.items.map((item) => (
                <article
                  key={item._id}
                  className="flex flex-col gap-4 rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-4">
                    <Link
                      to={`/product/${item.slug}`}
                      className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#120d0c]"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div>
                      <Link
                        to={`/product/${item.slug}`}
                        className="text-xl font-medium text-[#f6eee6] hover:text-[#d4844a]"
                        style={{ fontFamily: 'var(--serif)' }}
                      >
                        {item.name}
                      </Link>
                      <p className="mt-1 text-xs text-[#c2b3a6]">
                        {item.variant.grindType} · {item.variant.bagSize}
                      </p>
                      <p className="mt-1 text-xs text-[#d4844a]">
                        {formatCurrency(item.unitPrice)} each · {item.stock} in stock
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="inline-flex items-center rounded-full border border-[rgba(246,238,230,0.2)] bg-[#1b1412] p-1">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.name}`}
                        onClick={() => void handleQtyChange(item._id, item.quantity - 1)}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#f6eee6] hover:bg-[#231916]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-medium text-[#f6eee6]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${item.name}`}
                        disabled={item.quantity >= item.stock}
                        onClick={() => void handleQtyChange(item._id, item.quantity + 1)}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#f6eee6] hover:bg-[#231916] disabled:opacity-35"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="min-w-[76px] text-right">
                      <span className="text-base font-semibold text-[#f6eee6]">
                        {formatCurrency(item.lineTotal)}
                      </span>
                    </div>

                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => void removeItem(item._id)}
                      className="cursor-pointer rounded-lg p-2 text-[#c2b3a6] transition hover:bg-[#1b1412] hover:text-[#f08b7d]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {/* Summary Column */}
            <aside className="lg:col-span-4">
              <div className="sticky top-24 rounded-2xl border border-[rgba(246,238,230,0.14)] bg-[#231916] p-6">
                <h2
                  className="text-2xl font-medium text-[#f6eee6]"
                  style={{ fontFamily: 'var(--serif)' }}
                >
                  Order Summary
                </h2>

                {remainingForFreeShipping > 0 ? (
                  <p className="mt-2 text-xs text-[#c2b3a6]">
                    Add{' '}
                    <strong className="text-[#d4844a]">
                      {formatCurrency(remainingForFreeShipping)}
                    </strong>{' '}
                    more for complimentary roastery shipping.
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-emerald-400">
                    Complimentary roastery shipping unlocked!
                  </p>
                )}

                <dl className="mt-5 space-y-3 border-t border-[rgba(246,238,230,0.12)] pt-4 text-sm">
                  <div className="flex justify-between text-[#c2b3a6]">
                    <dt>Subtotal ({cart.itemCount} items)</dt>
                    <dd className="text-[#f6eee6]">{formatCurrency(cart.totals.subtotal)}</dd>
                  </div>
                  <div className="flex justify-between text-[#c2b3a6]">
                    <dt>Estimated Tax (8%)</dt>
                    <dd className="text-[#f6eee6]">{formatCurrency(cart.totals.tax)}</dd>
                  </div>
                  <div className="flex justify-between text-[#c2b3a6]">
                    <dt>Shipping</dt>
                    <dd className="text-[#f6eee6]">
                      {cart.totals.shippingFee === 0
                        ? 'Complimentary'
                        : formatCurrency(cart.totals.shippingFee)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-[rgba(246,238,230,0.12)] pt-3 text-base font-semibold text-[#f6eee6]">
                    <dt>Total</dt>
                    <dd className="text-[#d4844a]">{formatCurrency(cart.totals.totalAmount)}</dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={handleCheckout}
                  className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#d4844a] py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#120d0c] transition hover:bg-[#e1965d]"
                >
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </button>

                <Link
                  to="/shop"
                  className="mt-3 block text-center text-xs uppercase tracking-[0.13em] text-[#c2b3a6] hover:text-[#f6eee6]"
                >
                  Continue Shopping
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>
    </StoreLayout>
  );
}
