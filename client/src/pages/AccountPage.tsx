import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPin, Package, Plus, Trash2, User as UserIcon } from 'lucide-react';
import { addressesApi, authApi, ordersApi } from '../api/endpoints';
import { useAuthStore } from '../store/useAuthStore';
import { useUiStore } from '../store/useUiStore';
import { formatINR } from '../hooks/useStoreData';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { SeoHead } from '../components/ui/SeoHead';

export default function AccountPage() {
  const qc = useQueryClient();
  const { user, initialized, setUser } = useAuthStore();
  const addToast = useUiStore((s) => s.addToast);

  const [tab, setTab] = useState<'orders' | 'addresses' | 'profile'>('orders');
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
  const [showAddrForm, setShowAddrForm] = useState(false);

  const [profileForm, setProfileForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || ''
  });

  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: user ? `${user.firstName} ${user.lastName}` : '',
    phone: user?.phone || '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    isDefault: false
  });

  const { data: ordersData, isLoading: loadingOrders } = useQuery({
    queryKey: ['orders', user?.id],
    queryFn: () => ordersApi.list(1, 20),
    enabled: Boolean(user)
  });

  const { data: addresses = [] } = useQuery({
    queryKey: ['addresses', user?.id],
    queryFn: () => addressesApi.list(),
    enabled: Boolean(user)
  });

  const cancelOrder = useMutation({
    mutationFn: (id: string) => ordersApi.cancel(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      addToast('Order cancelled and inventory restored', 'info');
      setCancelOrderId(null);
    },
    onError: (err: Error) => addToast(err.message, 'error')
  });

  const saveProfile = useMutation({
    mutationFn: () =>
      authApi.updateProfile({
        firstName: profileForm.firstName,
        lastName: profileForm.lastName,
        phone: profileForm.phone || null
      }),
    onSuccess: (res) => {
      setUser(res.user);
      addToast('Profile updated', 'success');
    },
    onError: (err: Error) => addToast(err.message, 'error')
  });

  const addAddress = useMutation({
    mutationFn: () => addressesApi.create(addrForm),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['addresses'] });
      addToast('Address saved to book', 'success');
      setShowAddrForm(false);
    },
    onError: (err: Error) => addToast(err.message, 'error')
  });

  const deleteAddress = useMutation({
    mutationFn: (id: string) => addressesApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['addresses'] });
      addToast('Address removed', 'info');
    }
  });

  if (initialized && !user) {
    return <Navigate to="/login?redirect=/account" replace />;
  }

  if (!user) return null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <SeoHead title="My Account" />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border)] pb-6 mb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Client Suite</p>
          <h1 className="mt-2 font-serif-display text-3xl sm:text-4xl">
            {user.firstName} {user.lastName}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">{user.email}</p>
        </div>
        {user.role === 'ADMIN' && (
          <Link to="/admin">
            <Button variant="outline" size="sm">
              Open Admin Console
            </Button>
          </Link>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[var(--border)] mb-8 overflow-x-auto">
        {[
          { id: 'orders', label: 'Orders', icon: Package },
          { id: 'addresses', label: 'Address Book', icon: MapPin },
          { id: 'profile', label: 'Profile', icon: UserIcon }
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-2 border-b-2 px-5 py-3 text-xs uppercase tracking-[0.16em] transition-colors ${
                tab === t.id
                  ? 'border-[var(--accent)] text-[var(--accent)]'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'orders' && (
        <div className="space-y-5">
          {loadingOrders ? (
            <p className="text-sm text-[var(--muted)]">Loading your orders...</p>
          ) : !ordersData || ordersData.items.length === 0 ? (
            <div className="border border-[var(--border)] bg-[var(--surface)] p-12 text-center">
              <p className="font-serif-display text-2xl">No orders yet</p>
              <p className="mt-2 text-sm text-[var(--muted)]">Your completed purchases and tracking will appear here.</p>
              <Link to="/shop" className="mt-5 inline-block">
                <Button size="sm">Start Shopping</Button>
              </Link>
            </div>
          ) : (
            ordersData.items.map((order) => (
              <article key={order.id} className="border border-[var(--border)] bg-[var(--surface)] p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
                  <div>
                    <p className="font-serif-display text-xl text-[var(--accent)]">{order.orderNumber}</p>
                    <p className="text-xs text-[var(--muted)]">
                      Placed on{' '}
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      })}
                      {order.trackingNumber && ` · Tracking: ${order.trackingNumber}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="border border-[var(--border)] bg-[var(--card)] px-3 py-1 text-[11px] uppercase tracking-wider text-[var(--text)]">
                      {order.status}
                    </span>
                    <span className="border border-[var(--accent)]/40 px-3 py-1 text-[11px] uppercase tracking-wider text-[var(--accent)]">
                      {order.paymentStatus}
                    </span>
                    {(order.status === 'PENDING' || order.status === 'CONFIRMED' || order.status === 'PROCESSING') && (
                      <Button variant="ghost" size="sm" onClick={() => setCancelOrderId(order.id)}>
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>

                <div className="mt-4 divide-y divide-[var(--border)]">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                      <div className="flex items-center gap-3">
                        <img src={item.imageUrl} alt={item.productName} className="h-14 w-14 object-cover" />
                        <div>
                          <p className="text-[var(--text)] font-medium">{item.productName}</p>
                          <p className="text-xs text-[var(--muted)]">
                            {item.brand} &middot; {item.size} / {item.color} &times; {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="font-serif-display text-[var(--accent)]">{formatINR(item.lineTotal)}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex justify-between border-t border-[var(--border)] pt-4 text-sm">
                  <span className="text-[var(--muted)]">
                    Ship to: {order.shippingAddress.line1}, {order.shippingAddress.city}
                  </span>
                  <span className="font-serif-display text-lg text-[var(--accent)]">
                    Total: {formatINR(order.totalAmount)}
                  </span>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-serif-display text-2xl">Saved Addresses</h2>
            <Button size="sm" variant="outline" onClick={() => setShowAddrForm((v) => !v)}>
              <Plus className="h-3.5 w-3.5" />
              Add Address
            </Button>
          </div>

          {showAddrForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addAddress.mutate();
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 border border-[var(--border)] bg-[var(--surface)] p-6"
            >
              <input
                required
                placeholder="Label (Home / Office)"
                value={addrForm.label}
                onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm"
              />
              <input
                required
                placeholder="Full name"
                value={addrForm.fullName}
                onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm"
              />
              <input
                required
                placeholder="Phone"
                value={addrForm.phone}
                onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm"
              />
              <input
                required
                placeholder="Address Line 1"
                value={addrForm.line1}
                onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
                className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm"
              />
              <input
                required
                placeholder="City"
                value={addrForm.city}
                onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm"
              />
              <input
                required
                placeholder="State"
                value={addrForm.state}
                onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm"
              />
              <input
                required
                placeholder="Postal code"
                value={addrForm.postalCode}
                onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })}
                className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm"
              />
              <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
                <input
                  type="checkbox"
                  checked={addrForm.isDefault}
                  onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })}
                  className="accent-[var(--accent)]"
                />
                Set as default shipping address
              </label>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setShowAddrForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={addAddress.isPending}>
                  Save Address
                </Button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <div key={addr.id} className="border border-[var(--border)] bg-[var(--surface)] p-5 flex justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                    {addr.label} {addr.isDefault && '· Default'}
                  </span>
                  <p className="mt-1.5 text-sm font-medium">{addr.fullName}</p>
                  <p className="text-xs text-[var(--muted)] mt-1">{addr.line1}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {addr.city}, {addr.state} {addr.postalCode}
                  </p>
                  <p className="text-xs text-[var(--muted)] mt-1">{addr.phone}</p>
                </div>
                <button
                  type="button"
                  aria-label="Delete address"
                  onClick={() => deleteAddress.mutate(addr.id)}
                  className="self-start p-1 text-[var(--muted)] hover:text-[var(--danger)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveProfile.mutate();
          }}
          className="max-w-lg space-y-4 border border-[var(--border)] bg-[var(--surface)] p-6"
        >
          <h2 className="font-serif-display text-2xl">Personal Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <input
              required
              value={profileForm.firstName}
              onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
              placeholder="First name"
              className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm"
            />
            <input
              required
              value={profileForm.lastName}
              onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
              placeholder="Last name"
              className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm"
            />
          </div>
          <input
            value={profileForm.phone}
            onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
            placeholder="Phone number"
            className="w-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm"
          />
          <Button type="submit" size="md" disabled={saveProfile.isPending}>
            {saveProfile.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </form>
      )}

      <ConfirmDialog
        open={Boolean(cancelOrderId)}
        title="Cancel this order?"
        description="Your reserved inventory will be released back to stock immediately."
        confirmLabel="Cancel Order"
        danger
        loading={cancelOrder.isPending}
        onCancel={() => setCancelOrderId(null)}
        onConfirm={() => cancelOrderId && cancelOrder.mutate(cancelOrderId)}
      />
    </div>
  );
}
