import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, CreditCard, Lock, MapPin, Tag, Truck } from 'lucide-react';
import { addressesApi, couponsApi, ordersApi, paymentsApi } from '../api/endpoints';
import { useAuthStore } from '../store/useAuthStore';
import { useUiStore } from '../store/useUiStore';
import { formatINR, useCart } from '../hooks/useStoreData';
import { Button } from '../components/ui/Button';
import { SeoHead } from '../components/ui/SeoHead';
import type { Order } from '../types';

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayWindow extends Window {
  Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as RazorpayWindow).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const addToast = useUiStore((s) => s.addToast);

  const { data: cart, isLoading: loadingCart } = useCart();
  const { data: addresses = [] } = useQuery({
    queryKey: ['addresses', user?.id],
    queryFn: () => addressesApi.list(),
    enabled: Boolean(user)
  });

  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    fullName: user ? `${user.firstName} ${user.lastName}` : '',
    phone: user?.phone || '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India'
  });

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'RAZORPAY' | 'COD'>('RAZORPAY');
  const [notes, setNotes] = useState('');
  const [processing, setProcessing] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <SeoHead title="Checkout" />
        <Lock className="mx-auto h-10 w-10 text-[var(--accent)] mb-4" />
        <h1 className="font-serif-display text-3xl">Sign in to Complete Checkout</h1>
        <p className="mt-3 text-sm text-[var(--muted)]">
          Your shopping bag will be preserved and merged automatically when you sign in.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Button onClick={() => navigate('/login?redirect=/checkout')}>Sign In</Button>
          <Button variant="outline" onClick={() => navigate('/register?redirect=/checkout')}>
            Create Account
          </Button>
        </div>
      </div>
    );
  }

  if (completedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <SeoHead title="Order Confirmed" />
        <div className="border border-[var(--border)] bg-[var(--surface)] p-10">
          <CheckCircle2 className="mx-auto h-14 w-14 text-[var(--success)]" />
          <p className="mt-4 text-xs uppercase tracking-[0.22em] text-[var(--accent)]">Order Confirmed</p>
          <h1 className="mt-2 font-serif-display text-3xl sm:text-4xl">{completedOrder.orderNumber}</h1>
          <p className="mt-3 text-sm text-[var(--muted)]">
            Thank you, {user.firstName}. Your payment status is{' '}
            <strong className="text-[var(--text)]">{completedOrder.paymentStatus}</strong> and your order is{' '}
            <strong className="text-[var(--text)]">{completedOrder.status}</strong>.
          </p>

          <div className="mt-8 border-t border-[var(--border)] pt-6 text-left text-sm space-y-2">
            <div className="flex justify-between text-[var(--muted)]">
              <span>Subtotal</span>
              <span className="text-[var(--text)]">{formatINR(completedOrder.subtotal)}</span>
            </div>
            {completedOrder.discountAmount > 0 && (
              <div className="flex justify-between text-[var(--success)]">
                <span>Discount ({completedOrder.couponCode})</span>
                <span>-{formatINR(completedOrder.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[var(--muted)]">
              <span>GST (18%)</span>
              <span className="text-[var(--text)]">{formatINR(completedOrder.taxAmount)}</span>
            </div>
            <div className="flex justify-between text-[var(--muted)]">
              <span>Shipping</span>
              <span className="text-[var(--text)]">
                {completedOrder.shippingAmount === 0 ? 'FREE' : formatINR(completedOrder.shippingAmount)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[var(--border)] pt-3 font-medium">
              <span>Total Paid</span>
              <span className="font-serif-display text-xl text-[var(--accent)]">
                {formatINR(completedOrder.totalAmount)}
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button onClick={() => navigate('/account')}>View Order History</Button>
            <Button variant="outline" onClick={() => navigate('/shop')}>
              Continue Shopping
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const items = cart?.items ?? [];
  const summary = cart?.summary;
  const effectiveAddressId = selectedAddressId || addresses.find((a) => a.isDefault)?.id || addresses[0]?.id || '';

  const subtotal = summary?.subtotal ?? 0;
  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const taxable = Math.max(0, subtotal - discountAmount);
  const tax = Math.round(taxable * 0.18 * 100) / 100;
  const shipping = subtotal >= 500 || subtotal === 0 ? 0 : 99;
  const grandTotal = Math.round((taxable + tax + shipping) * 100) / 100;

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const res = await couponsApi.validate(couponInput.trim(), subtotal);
      setAppliedCoupon({ code: res.coupon.code, discountAmount: res.discountAmount });
      addToast(`Applied ${res.coupon.code}: saved ${formatINR(res.discountAmount)}`, 'success');
    } catch (err) {
      setAppliedCoupon(null);
      addToast((err as Error).message, 'error');
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    setProcessing(true);

    try {
      const shouldSendNew = useNewAddress || !effectiveAddressId;
      const order = await ordersApi.create({
        ...(shouldSendNew ? { shippingAddress: newAddress } : { addressId: effectiveAddressId }),
        couponCode: appliedCoupon?.code,
        notes: notes.trim() || undefined,
        paymentMethod
      });

      if (paymentMethod === 'RAZORPAY') {
        const paymentOrder = await paymentsApi.createOrder(order.id, `order-${order.id}`);

        if (paymentOrder.mode === 'live-razorpay' && paymentOrder.keyId) {
          const loaded = await loadRazorpayCheckoutScript();
          const RazorpayCtor = (window as RazorpayWindow).Razorpay;
          if (!loaded || !RazorpayCtor) {
            throw new Error('Could not load Razorpay Checkout SDK. Please try again.');
          }

          await new Promise<void>((resolve, reject) => {
            const rzp = new RazorpayCtor({
              key: paymentOrder.keyId,
              amount: paymentOrder.amount,
              currency: paymentOrder.currency,
              name: 'LUXE Store',
              description: `Order ${paymentOrder.orderNumber}`,
              order_id: paymentOrder.razorpayOrderId,
              prefill: {
                name: `${user.firstName} ${user.lastName}`,
                email: user.email,
                contact: user.phone || ''
              },
              theme: { color: '#c9a96e' },
              handler: async (response: RazorpaySuccessResponse) => {
                try {
                  const verified = (await paymentsApi.verify({
                    orderId: order.id,
                    razorpayOrderId: response.razorpay_order_id,
                    razorpayPaymentId: response.razorpay_payment_id,
                    razorpaySignature: response.razorpay_signature
                  })) as { paymentStatus: Order['paymentStatus']; orderStatus: Order['status'] };
                  setCompletedOrder({
                    ...order,
                    paymentStatus: verified.paymentStatus,
                    status: verified.orderStatus
                  });
                  resolve();
                } catch (verifyErr) {
                  reject(verifyErr);
                }
              },
              modal: {
                ondismiss: () => reject(new Error('Payment popup closed before completion'))
              }
            });
            rzp.open();
          });
        } else {
          // Built-in demo sandbox mode (when no real Razorpay API keys are configured yet)
          const verified = await paymentsApi.sandboxAuthorize(order.id, paymentOrder.razorpayOrderId);
          setCompletedOrder({
            ...order,
            paymentStatus: verified.paymentStatus as Order['paymentStatus'],
            status: verified.orderStatus as Order['status']
          });
        }
      } else {
        setCompletedOrder(order);
      }

      qc.invalidateQueries({ queryKey: ['cart'] });
      qc.invalidateQueries({ queryKey: ['orders'] });
      addToast(`Order ${order.orderNumber} placed successfully`, 'success');
    } catch (err) {
      addToast((err as Error).message || 'Checkout failed', 'error');
    } finally {
      setProcessing(false);
    }
  };

  if (loadingCart) {
    return <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-[var(--muted)]">Preparing checkout...</div>;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-serif-display text-3xl">Your bag is empty</h1>
        <Link to="/shop" className="mt-4 inline-block text-xs uppercase tracking-widest text-[var(--accent)] underline">
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <SeoHead title="Secure Checkout" />
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Encrypted Checkout</p>
      <h1 className="mt-2 font-serif-display text-3xl sm:text-4xl mb-10">Complete Your Order</h1>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-8">
          {/* Shipping Address */}
          <section className="border border-[var(--border)] bg-[var(--surface)] p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="flex items-center gap-2 font-serif-display text-xl">
                <MapPin className="h-4 w-4 text-[var(--accent)]" />
                Shipping Address
              </h2>
              {addresses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setUseNewAddress((v) => !v)}
                  className="text-xs uppercase tracking-wider text-[var(--accent)] hover:underline"
                >
                  {useNewAddress ? 'Use Saved Address' : '+ Add New Address'}
                </button>
              )}
            </div>

            {!useNewAddress && addresses.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {addresses.map((addr) => {
                  const selected = effectiveAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={`text-left border p-4 transition-colors ${
                        selected ? 'border-[var(--accent)] bg-[var(--card)]' : 'border-[var(--border)] bg-[var(--bg)]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                          {addr.label}
                        </span>
                        {addr.isDefault && <span className="text-[10px] text-[var(--muted)]">Default</span>}
                      </div>
                      <p className="mt-1.5 text-sm font-medium text-[var(--text)]">{addr.fullName}</p>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {addr.line1}
                        {addr.line2 ? `, ${addr.line2}` : ''}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        {addr.city}, {addr.state} {addr.postalCode}
                      </p>
                      <p className="mt-1 text-xs text-[var(--muted)]">{addr.phone}</p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  required
                  placeholder="Full name"
                  value={newAddress.fullName}
                  onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                  className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
                <input
                  required
                  placeholder="Phone number"
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                  className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
                <input
                  required
                  placeholder="Street address line 1"
                  value={newAddress.line1}
                  onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })}
                  className="sm:col-span-2 border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
                <input
                  placeholder="Apartment, suite (optional)"
                  value={newAddress.line2}
                  onChange={(e) => setNewAddress({ ...newAddress, line2: e.target.value })}
                  className="sm:col-span-2 border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
                <input
                  required
                  placeholder="City"
                  value={newAddress.city}
                  onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                  className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
                <input
                  required
                  placeholder="State"
                  value={newAddress.state}
                  onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                  className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
                <input
                  required
                  placeholder="Postal code"
                  value={newAddress.postalCode}
                  onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })}
                  className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
                <input
                  required
                  placeholder="Country"
                  value={newAddress.country}
                  onChange={(e) => setNewAddress({ ...newAddress, country: e.target.value })}
                  className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            )}
          </section>

          {/* Payment Method */}
          <section className="border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
            <h2 className="flex items-center gap-2 font-serif-display text-xl">
              <CreditCard className="h-4 w-4 text-[var(--accent)]" />
              Payment Method
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('RAZORPAY')}
                className={`border p-4 text-left transition-colors ${
                  paymentMethod === 'RAZORPAY'
                    ? 'border-[var(--accent)] bg-[var(--card)]'
                    : 'border-[var(--border)] bg-[var(--bg)]'
                }`}
              >
                <p className="text-sm font-medium text-[var(--text)]">Razorpay Secure Pay</p>
                <p className="mt-1 text-xs text-[var(--muted)]">UPI, Cards, Netbanking &middot; HMAC Verified</p>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('COD')}
                className={`border p-4 text-left transition-colors ${
                  paymentMethod === 'COD'
                    ? 'border-[var(--accent)] bg-[var(--card)]'
                    : 'border-[var(--border)] bg-[var(--bg)]'
                }`}
              >
                <p className="text-sm font-medium text-[var(--text)]">Pay on Delivery</p>
                <p className="mt-1 text-xs text-[var(--muted)]">Insured courier settlement on arrival</p>
              </button>
            </div>

            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Delivery instructions or gift note (optional)"
              className="w-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
            />
          </section>
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 border border-[var(--border)] bg-[var(--surface)] p-6 space-y-6">
            <h2 className="font-serif-display text-2xl">Order Summary</h2>

            <div className="divide-y divide-[var(--border)] max-h-64 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="flex items-center gap-3 min-w-0">
                    <img src={item.imageUrl} alt={item.name} className="h-12 w-12 object-cover shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[var(--text)] truncate">{item.name}</p>
                      <p className="text-xs text-[var(--muted)]">
                        {item.size} / {item.color} &times; {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-serif-display text-[var(--accent)] shrink-0">
                    {formatINR(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            {/* Coupon Application */}
            <div className="border-t border-[var(--border)] pt-5">
              <label className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[var(--muted)] mb-2">
                <Tag className="h-3.5 w-3.5 text-[var(--accent)]" />
                Privilege Code (Try LUXE10 or WELCOME150)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter code"
                  className="flex-1 border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs uppercase tracking-wider focus:border-[var(--accent)] focus:outline-none"
                />
                <Button variant="outline" size="sm" onClick={handleApplyCoupon}>
                  Apply
                </Button>
              </div>
              {appliedCoupon && (
                <p className="mt-2 text-xs text-[var(--success)]">
                  Code {appliedCoupon.code} applied (-{formatINR(appliedCoupon.discountAmount)})
                </p>
              )}
            </div>

            <div className="space-y-2 border-t border-[var(--border)] pt-4 text-sm text-[var(--muted)]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-[var(--text)]">{formatINR(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[var(--success)]">
                  <span>Privilege Discount</span>
                  <span>-{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className={shipping === 0 ? 'text-[var(--success)]' : 'text-[var(--text)]'}>
                  {shipping === 0 ? 'FREE' : formatINR(shipping)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>GST (18%)</span>
                <span className="text-[var(--text)]">{formatINR(tax)}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--border)] pt-3 text-base font-medium text-[var(--text)]">
                <span>Total Payable</span>
                <span className="font-serif-display text-2xl text-[var(--accent)]">{formatINR(grandTotal)}</span>
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={processing}>
              <Lock className="h-4 w-4" />
              {processing
                ? 'Verifying & Processing...'
                : paymentMethod === 'RAZORPAY'
                  ? `Pay ${formatINR(grandTotal)} with Razorpay`
                  : `Place Order — ${formatINR(grandTotal)}`}
            </Button>

            <div className="flex items-center justify-center gap-2 text-[11px] text-[var(--muted)]">
              <Truck className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Prices, coupons, and stock verified atomically on server</span>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
