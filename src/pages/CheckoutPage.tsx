import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CreditCard,
  MapPin,
  Plus,
  ShieldAlert,
  Smartphone,
  XCircle,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { PageBlockSkeleton } from '../components/Skeletons';
import { StoreLayout } from '../components/StoreLayout';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/api';
import type { Address, Order } from '../types/store';
import { formatCurrency } from '../utils/pricing';

interface NewAddressForm {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

const EMPTY_ADDRESS: NewAddressForm = {
  fullName: '',
  phone: '',
  street: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
};

export function CheckoutPage() {
  const { cart, refreshCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState<NewAddressForm>(EMPTY_ADDRESS);
  const [saveNewAddress, setSaveNewAddress] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState<'Simulated Card' | 'Simulated UPI'>(
    'Simulated Card'
  );
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest<{ success: boolean; addresses: Address[] }>('/users/addresses')
      .then((res) => {
        if (!active) return;
        const list = res.addresses || [];
        setAddresses(list);
        if (list.length > 0) {
          const def = list.find((a) => a.isDefault) || list[0];
          setSelectedAddressId(def._id);
          setUseNewAddress(false);
        } else {
          setUseNewAddress(true);
        }
      })
      .catch(() => {
        if (active) setUseNewAddress(true);
      })
      .finally(() => {
        if (active) setLoadingAddresses(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePlaceOrder = async (simulation: 'success' | 'failure') => {
    setPaymentError(null);

    if (cart.items.length === 0) {
      showToast('Your bag is empty.', 'error');
      return;
    }

    if (!useNewAddress && !selectedAddressId) {
      setPaymentError('Please choose a saved shipping address or enter a new one.');
      return;
    }

    if (useNewAddress) {
      const missing = Object.entries(newAddress).find(([, val]) => !val.trim());
      if (missing) {
        setPaymentError('Please fill in every shipping address field before paying.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        ...(useNewAddress
          ? { newAddress, saveNewAddress }
          : { addressId: selectedAddressId }),
        paymentMethod,
        paymentSimulation: simulation,
      };

      const res = await apiRequest<{
        success: boolean;
        order: Order;
        message: string;
      }>('/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      await refreshCart();
      showToast('Mock payment succeeded! Order confirmed.', 'success');
      navigate(`/order-confirmation/${res.order._id}`, { replace: true });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to complete checkout.';
      setPaymentError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingAddresses) {
    return (
      <StoreLayout>
        <PageBlockSkeleton />
      </StoreLayout>
    );
  }

  if (cart.items.length === 0) {
    return (
      <StoreLayout>
        <div className="mx-auto max-w-3xl px-4 py-16">
          <EmptyState
            title="Nothing to check out"
            description="Your bag is currently empty. Add roasted beans or brewing vessels before checking out."
            actionLabel="Return to Coffee Shop"
            actionTo="/shop"
          />
        </div>
      </StoreLayout>
    );
  }

  return (
    <StoreLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="border-b border-[rgba(246,238,230,0.14)] pb-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d4844a]">
            Checkout &amp; Payment Sandbox
          </p>
          <h1
            className="mt-1 text-4xl font-medium text-[#f6eee6]"
            style={{ fontFamily: 'var(--serif)' }}
          >
            Complete Your Order
          </h1>
        </header>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Left Column: Address + Mock Payment */}
          <div className="space-y-8 lg:col-span-7">
            {/* Step 1: Shipping Address */}
            <section className="rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <MapPin className="h-5 w-5 text-[#d4844a]" />
                  <h2
                    className="text-2xl font-medium text-[#f6eee6]"
                    style={{ fontFamily: 'var(--serif)' }}
                  >
                    1. Delivery Address
                  </h2>
                </div>

                {addresses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setUseNewAddress((prev) => !prev)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[rgba(246,238,230,0.22)] px-3.5 py-1.5 text-xs font-medium text-[#f6eee6] hover:border-[#d4844a] hover:text-[#d4844a]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {useNewAddress ? 'Choose Saved Address' : 'Use New Address'}
                  </button>
                )}
              </div>

              {!useNewAddress && addresses.length > 0 ? (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {addresses.map((addr) => {
                    const selected = selectedAddressId === addr._id;
                    return (
                      <label
                        key={addr._id}
                        className={`cursor-pointer rounded-xl border p-4 transition ${
                          selected
                            ? 'border-[#d4844a] bg-[#1b1412]'
                            : 'border-[rgba(246,238,230,0.14)] bg-[#1b1412]/50 hover:border-[rgba(246,238,230,0.3)]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="shippingAddress"
                              checked={selected}
                              onChange={() => setSelectedAddressId(addr._id)}
                              className="accent-[#d4844a]"
                            />
                            <strong className="text-sm font-medium text-[#f6eee6]">
                              {addr.fullName}
                            </strong>
                          </div>
                          {addr.isDefault && (
                            <span className="rounded-full bg-[#d4844a]/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#d4844a]">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#c2b3a6]">
                          {addr.street}
                          <br />
                          {addr.city}, {addr.state} {addr.postalCode}
                          <br />
                          {addr.country} · {addr.phone}
                        </p>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                      Recipient Full Name
                    </label>
                    <input
                      type="text"
                      value={newAddress.fullName}
                      onChange={(e) =>
                        setNewAddress((p) => ({ ...p, fullName: e.target.value }))
                      }
                      placeholder="Aarav Mehta"
                      className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={newAddress.phone}
                      onChange={(e) =>
                        setNewAddress((p) => ({ ...p, phone: e.target.value }))
                      }
                      placeholder="+91 98201 44120"
                      className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                      Street Address
                    </label>
                    <input
                      type="text"
                      value={newAddress.street}
                      onChange={(e) =>
                        setNewAddress((p) => ({ ...p, street: e.target.value }))
                      }
                      placeholder="14B Indiranagar 12th Main"
                      className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                      City
                    </label>
                    <input
                      type="text"
                      value={newAddress.city}
                      onChange={(e) =>
                        setNewAddress((p) => ({ ...p, city: e.target.value }))
                      }
                      placeholder="Bengaluru"
                      className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                      State
                    </label>
                    <input
                      type="text"
                      value={newAddress.state}
                      onChange={(e) =>
                        setNewAddress((p) => ({ ...p, state: e.target.value }))
                      }
                      placeholder="Karnataka"
                      className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                      Postal Code
                    </label>
                    <input
                      type="text"
                      value={newAddress.postalCode}
                      onChange={(e) =>
                        setNewAddress((p) => ({ ...p, postalCode: e.target.value }))
                      }
                      placeholder="560038"
                      className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                      Country
                    </label>
                    <input
                      type="text"
                      value={newAddress.country}
                      onChange={(e) =>
                        setNewAddress((p) => ({ ...p, country: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                    />
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#c2b3a6] sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={saveNewAddress}
                      onChange={(e) => setSaveNewAddress(e.target.checked)}
                      className="accent-[#d4844a]"
                    />
                    Save this address to my profile for future orders
                  </label>
                </div>
              )}
            </section>

            {/* Step 2: Mock Payment Gateway */}
            <section className="rounded-2xl border border-[#d4844a]/35 bg-[#231916] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d4844a]/20 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#d4844a]">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Test Payment Sandbox
                  </span>
                  <h2
                    className="mt-2 text-2xl font-medium text-[#f6eee6]"
                    style={{ fontFamily: 'var(--serif)' }}
                  >
                    2. Mock Payment Gateway
                  </h2>
                  <p className="mt-1 text-xs text-[#c2b3a6]">
                    Simulated demo checkout — never enter real credit card or banking credentials.
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('Simulated Card')}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-left transition ${
                    paymentMethod === 'Simulated Card'
                      ? 'border-[#d4844a] bg-[#1b1412]'
                      : 'border-[rgba(246,238,230,0.16)] bg-[#1b1412]/50'
                  }`}
                >
                  <CreditCard className="h-5 w-5 text-[#d4844a]" />
                  <div>
                    <p className="text-sm font-medium text-[#f6eee6]">
                      Simulated Test Card
                    </p>
                    <p className="text-[11px] text-[#c2b3a6]">
                      Sandbox token •••• 4242
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('Simulated UPI')}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-left transition ${
                    paymentMethod === 'Simulated UPI'
                      ? 'border-[#d4844a] bg-[#1b1412]'
                      : 'border-[rgba(246,238,230,0.16)] bg-[#1b1412]/50'
                  }`}
                >
                  <Smartphone className="h-5 w-5 text-[#d4844a]" />
                  <div>
                    <p className="text-sm font-medium text-[#f6eee6]">
                      Simulated Test UPI
                    </p>
                    <p className="text-[11px] text-[#c2b3a6]">
                      Sandbox VPA demo@tastingbar
                    </p>
                  </div>
                </button>
              </div>

              {paymentError && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#e06a5a]/45 bg-[#3a1918] p-4 text-sm text-[#ffd9d4]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#f08b7d]" />
                  <span>{paymentError}</span>
                </div>
              )}

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handlePlaceOrder('success')}
                  className="flex-1 cursor-pointer rounded-full bg-[#d4844a] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#120d0c] transition hover:bg-[#e1965d] disabled:opacity-50"
                >
                  {submitting
                    ? 'Processing Mock Payment…'
                    : `Simulate Payment Success · ${formatCurrency(cart.totals.totalAmount)}`}
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handlePlaceOrder('failure')}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#e06a5a]/50 px-5 py-3.5 text-xs font-medium uppercase tracking-[0.12em] text-[#f08b7d] transition hover:bg-[#3a1918] disabled:opacity-50"
                >
                  <XCircle className="h-4 w-4" />
                  Simulate Failure
                </button>
              </div>
            </section>
          </div>

          {/* Right Column: Order Breakdown */}
          <aside className="lg:col-span-5">
            <div className="sticky top-24 rounded-2xl border border-[rgba(246,238,230,0.14)] bg-[#231916] p-6">
              <div className="flex items-center justify-between border-b border-[rgba(246,238,230,0.12)] pb-4">
                <h2
                  className="text-2xl font-medium text-[#f6eee6]"
                  style={{ fontFamily: 'var(--serif)' }}
                >
                  Order Summary
                </h2>
                <Link to="/cart" className="text-xs text-[#d4844a] hover:underline">
                  Edit Bag
                </Link>
              </div>

              <div className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1">
                {cart.items.map((item) => (
                  <div key={item._id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-12 w-12 shrink-0 rounded-lg object-cover bg-[#120d0c]"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#f6eee6]">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-[#c2b3a6]">
                          {item.variant.grindType} · {item.variant.bagSize} × {item.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-medium text-[#f6eee6]">
                      {formatCurrency(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>

              <dl className="mt-5 space-y-2.5 border-t border-[rgba(246,238,230,0.12)] pt-4 text-sm">
                <div className="flex justify-between text-[#c2b3a6]">
                  <dt>Subtotal</dt>
                  <dd className="text-[#f6eee6]">{formatCurrency(cart.totals.subtotal)}</dd>
                </div>
                <div className="flex justify-between text-[#c2b3a6]">
                  <dt>Tax (8%)</dt>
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
                <div className="flex justify-between border-t border-[rgba(246,238,230,0.12)] pt-3 text-lg font-semibold text-[#f6eee6]">
                  <dt>Total Due</dt>
                  <dd className="text-[#d4844a]">{formatCurrency(cart.totals.totalAmount)}</dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </StoreLayout>
  );
}
