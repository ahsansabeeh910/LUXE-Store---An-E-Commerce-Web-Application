import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid
} from 'recharts';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  IndianRupee,
  MessageSquare,
  Package,
  Plus,
  ShoppingBag,
  Tag,
  Users
} from 'lucide-react';
import { adminApi, categoriesApi, productsApi } from '../api/endpoints';
import { useAuthStore } from '../store/useAuthStore';
import { useUiStore } from '../store/useUiStore';
import { formatINR } from '../hooks/useStoreData';
import { Button } from '../components/ui/Button';
import { SeoHead } from '../components/ui/SeoHead';
import type { OrderStatus } from '../types';

type AdminTab = 'overview' | 'orders' | 'products' | 'coupons' | 'customers' | 'reviews';

const ORDER_STATUSES: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED'
];

export default function AdminDashboardPage() {
  const qc = useQueryClient();
  const { user, initialized } = useAuthStore();
  const addToast = useUiStore((s) => s.addToast);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [showProductForm, setShowProductForm] = useState(false);
  const [stockDrafts, setStockDrafts] = useState<Record<string, number>>({});

  const [newProduct, setNewProduct] = useState({
    name: '',
    brand: 'AUREL',
    skuPrefix: '',
    shortDescription: '',
    description: '',
    price: 350,
    categoryId: '',
    imageUrl: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=900&q=85',
    size: 'One Size',
    color: 'Black',
    stock: 15
  });

  const [newCoupon, setNewCoupon] = useState({
    code: '',
    description: '',
    discountType: 'PERCENTAGE' as 'PERCENTAGE' | 'FIXED',
    discountValue: 15,
    minOrderAmount: 300
  });

  const isAdmin = user?.role === 'ADMIN';

  const { data: dashboard } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => adminApi.dashboard(),
    enabled: isAdmin
  });

  const { data: analytics } = useQuery({
    queryKey: ['admin', 'analytics'],
    queryFn: () => adminApi.analytics(),
    enabled: isAdmin
  });

  const { data: ordersData } = useQuery({
    queryKey: ['admin', 'orders'],
    queryFn: () => adminApi.orders(1, 30),
    enabled: isAdmin && tab === 'orders'
  });

  const { data: productsData } = useQuery({
    queryKey: ['admin', 'products'],
    queryFn: () => productsApi.list({ limit: 50 }),
    enabled: isAdmin && tab === 'products'
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list(),
    enabled: isAdmin
  });

  const { data: coupons = [] } = useQuery({
    queryKey: ['admin', 'coupons'],
    queryFn: () => adminApi.coupons(),
    enabled: isAdmin && tab === 'coupons'
  });

  const { data: users = [] } = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => adminApi.users(),
    enabled: isAdmin && tab === 'customers'
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['admin', 'reviews'],
    queryFn: () => adminApi.reviews(),
    enabled: isAdmin && tab === 'reviews'
  });

  const updateOrderStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) => adminApi.updateOrder(id, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] });
      addToast('Order status updated', 'success');
    },
    onError: (err: Error) => addToast(err.message, 'error')
  });

  const updateStock = useMutation({
    mutationFn: ({ variantId, quantity }: { variantId: string; quantity: number }) =>
      productsApi.updateInventory(variantId, quantity),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      addToast('Inventory level updated', 'success');
    },
    onError: (err: Error) => addToast(err.message, 'error')
  });

  const createProduct = useMutation({
    mutationFn: () => {
      const catId = newProduct.categoryId || categories[0]?.id;
      const prefix = newProduct.skuPrefix.trim().toUpperCase() || `LX-${Date.now().toString(36).toUpperCase().slice(-4)}`;
      return productsApi.create({
        name: newProduct.name,
        brand: newProduct.brand,
        skuPrefix: prefix,
        shortDescription: newProduct.shortDescription,
        description: newProduct.description,
        price: Number(newProduct.price),
        badge: 'NEW',
        categoryId: catId,
        images: [{ url: newProduct.imageUrl, altText: newProduct.name, isPrimary: true }],
        variants: [
          {
            sku: `${prefix}-${newProduct.size.replace(/\s+/g, '').toUpperCase()}`,
            size: newProduct.size,
            color: newProduct.color,
            stock: Number(newProduct.stock)
          }
        ]
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      addToast('Product published to catalog', 'success');
      setShowProductForm(false);
    },
    onError: (err: Error) => addToast(err.message, 'error')
  });

  const createCoupon = useMutation({
    mutationFn: () => adminApi.createCoupon(newCoupon),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'coupons'] });
      addToast('Coupon created', 'success');
      setNewCoupon({ code: '', description: '', discountType: 'PERCENTAGE', discountValue: 15, minOrderAmount: 300 });
    },
    onError: (err: Error) => addToast(err.message, 'error')
  });

  const toggleCoupon = useMutation({
    mutationFn: (id: string) => adminApi.toggleCoupon(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'coupons'] });
      addToast('Coupon status toggled', 'info');
    }
  });

  const moderateReview = useMutation({
    mutationFn: ({ id, isApproved }: { id: string; isApproved: boolean }) => adminApi.moderateReview(id, isApproved),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'reviews'] });
      addToast('Review moderation updated', 'info');
    }
  });

  if (initialized && !isAdmin) {
    return <Navigate to="/login?redirect=/admin" replace />;
  }

  if (!isAdmin) return null;

  const metrics = dashboard?.metrics;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SeoHead title="Admin Console" />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-6 mb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[var(--accent)]">Operations &amp; Analytics</p>
          <h1 className="mt-2 font-serif-display text-3xl sm:text-4xl">LUXE Admin Console</h1>
        </div>
        <span className="border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-1 text-xs uppercase tracking-wider text-[var(--accent)]">
          Role: {user.role}
        </span>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-1 border-b border-[var(--border)] mb-8 overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview', icon: BarChart3 },
          { id: 'orders', label: 'Orders', icon: ShoppingBag },
          { id: 'products', label: 'Catalog & Stock', icon: Boxes },
          { id: 'coupons', label: 'Coupons', icon: Tag },
          { id: 'customers', label: 'Customers', icon: Users },
          { id: 'reviews', label: 'Reviews', icon: MessageSquare }
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as AdminTab)}
              className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-xs uppercase tracking-[0.14em] transition-colors ${
                tab === item.id
                  ? 'border-[var(--accent)] text-[var(--accent)]'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: 'Total Revenue', value: formatINR(metrics?.totalRevenue ?? 0), icon: IndianRupee },
              { label: 'Total Orders', value: String(metrics?.totalOrders ?? 0), icon: ShoppingBag },
              { label: 'Customers', value: String(metrics?.totalCustomers ?? 0), icon: Users },
              { label: 'Active Products', value: String(metrics?.totalProducts ?? 0), icon: Package },
              { label: 'Low Stock Alerts', value: String(metrics?.lowStockCount ?? 0), icon: AlertTriangle }
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div key={kpi.label} className="border border-[var(--border)] bg-[var(--surface)] p-5">
                  <div className="flex items-center justify-between text-[var(--muted)]">
                    <span className="text-[11px] uppercase tracking-wider">{kpi.label}</span>
                    <Icon className="h-4 w-4 text-[var(--accent)]" />
                  </div>
                  <p className="mt-3 font-serif-display text-2xl text-[var(--text)]">{kpi.value}</p>
                </div>
              );
            })}
          </div>

          {/* Live PostgreSQL Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="border border-[var(--border)] bg-[var(--surface)] p-6">
              <h2 className="font-serif-display text-xl mb-4">Revenue Trajectory (Live DB)</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics?.revenueSeries ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2a2a24" />
                    <XAxis dataKey="date" stroke="#9c998e" fontSize={11} />
                    <YAxis stroke="#9c998e" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#141410', border: '1px solid #2a2a24', fontSize: 12 }}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="#c9a96e" fill="#c9a96e" fillOpacity={0.2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="border border-[var(--border)] bg-[var(--surface)] p-6">
              <h2 className="font-serif-display text-xl mb-4">Sales by Category</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.categorySales ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2a2a24" />
                    <XAxis dataKey="category" stroke="#9c998e" fontSize={11} />
                    <YAxis stroke="#9c998e" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#141410', border: '1px solid #2a2a24', fontSize: 12 }}
                    />
                    <Bar dataKey="revenue" fill="#c9a96e" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Low Stock & Recent Orders */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="border border-[var(--border)] bg-[var(--surface)] p-6">
              <h2 className="font-serif-display text-xl mb-4">Low Stock Inventory</h2>
              <div className="divide-y divide-[var(--border)]">
                {(dashboard?.lowStockItems ?? []).map((inv) => (
                  <div key={inv.variantId} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="text-[var(--text)]">{inv.product.name}</p>
                      <p className="text-xs text-[var(--muted)]">
                        {inv.sku} &middot; {inv.size} / {inv.color}
                      </p>
                    </div>
                    <span className="bg-[var(--danger)]/15 px-2.5 py-1 text-xs font-semibold text-[var(--danger)]">
                      {inv.quantity} left
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-[var(--border)] bg-[var(--surface)] p-6">
              <h2 className="font-serif-display text-xl mb-4">Recent Orders</h2>
              <div className="divide-y divide-[var(--border)]">
                {(dashboard?.recentOrders ?? []).map((o) => (
                  <div key={o.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-medium text-[var(--accent)]">{o.orderNumber}</p>
                      <p className="text-xs text-[var(--muted)]">
                        {o.customerName} &middot; {o.itemCount} item(s)
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-serif-display text-[var(--text)]">{formatINR(o.totalAmount)}</p>
                      <p className="text-[11px] text-[var(--muted)]">{o.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="overflow-x-auto border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border)] bg-[var(--card)] text-[11px] uppercase tracking-wider text-[var(--muted)]">
              <tr>
                <th className="p-4">Order</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Total</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Fulfillment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {(ordersData?.items ?? []).map((order) => (
                <tr key={order.id}>
                  <td className="p-4 font-medium text-[var(--accent)]">{order.orderNumber}</td>
                  <td className="p-4">
                    <p>{order.user ? `${order.user.firstName} ${order.user.lastName}` : 'Client'}</p>
                    <p className="text-xs text-[var(--muted)]">{order.user?.email}</p>
                  </td>
                  <td className="p-4 font-serif-display">{formatINR(order.totalAmount)}</td>
                  <td className="p-4 text-xs">{order.paymentStatus}</td>
                  <td className="p-4">
                    <select
                      value={order.status}
                      onChange={(e) =>
                        updateOrderStatus.mutate({ id: order.id, status: e.target.value as OrderStatus })
                      }
                      className="border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-xs"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* PRODUCTS & INVENTORY TAB */}
      {tab === 'products' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-serif-display text-2xl">Catalog &amp; Variant Inventory</h2>
            <Button size="sm" onClick={() => setShowProductForm((v) => !v)}>
              <Plus className="h-4 w-4" />
              New Product
            </Button>
          </div>

          {showProductForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createProduct.mutate();
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 border border-[var(--border)] bg-[var(--surface)] p-6"
            >
              <input
                required
                placeholder="Product name"
                value={newProduct.name}
                onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-sm"
              />
              <input
                required
                placeholder="Brand (e.g. AUREL, MAISON)"
                value={newProduct.brand}
                onChange={(e) => setNewProduct({ ...newProduct, brand: e.target.value })}
                className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-sm"
              />
              <input
                required
                placeholder="SKU Prefix (e.g. AUR-NEW)"
                value={newProduct.skuPrefix}
                onChange={(e) => setNewProduct({ ...newProduct, skuPrefix: e.target.value })}
                className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-sm"
              />
              <select
                value={newProduct.categoryId || categories[0]?.id || ''}
                onChange={(e) => setNewProduct({ ...newProduct, categoryId: e.target.value })}
                className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                min={1}
                placeholder="Price (INR)"
                value={newProduct.price}
                onChange={(e) => setNewProduct({ ...newProduct, price: Number(e.target.value) })}
                className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-sm"
              />
              <input
                type="number"
                required
                min={0}
                placeholder="Initial stock"
                value={newProduct.stock}
                onChange={(e) => setNewProduct({ ...newProduct, stock: Number(e.target.value) })}
                className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-sm"
              />
              <input
                required
                placeholder="Short description"
                value={newProduct.shortDescription}
                onChange={(e) => setNewProduct({ ...newProduct, shortDescription: e.target.value })}
                className="sm:col-span-2 border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-sm"
              />
              <textarea
                required
                rows={2}
                placeholder="Full product description"
                value={newProduct.description}
                onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                className="sm:col-span-2 border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-sm"
              />
              <div className="sm:col-span-2 flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setShowProductForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={createProduct.isPending}>
                  Publish Product
                </Button>
              </div>
            </form>
          )}

          <div className="space-y-4">
            {(productsData?.items ?? []).map((p) => (
              <div key={p.id} className="border border-[var(--border)] bg-[var(--surface)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <img src={p.images[0]?.url} alt={p.name} className="h-14 w-14 object-cover" />
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[var(--accent)]">{p.brand}</p>
                      <h3 className="font-serif-display text-lg">{p.name}</h3>
                      <p className="text-xs text-[var(--muted)]">
                        {p.category.name} &middot; {formatINR(p.price)} &middot; Total Stock: {p.totalStock}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {p.variants.slice(0, 6).map((v) => {
                    const draft = stockDrafts[v.id] ?? v.stock;
                    return (
                      <div
                        key={v.id}
                        className="flex items-center justify-between gap-2 border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs"
                      >
                        <span className="truncate">
                          {v.size} / {v.color}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            value={draft}
                            onChange={(e) => setStockDrafts({ ...stockDrafts, [v.id]: Number(e.target.value) })}
                            className="w-14 border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-center"
                          />
                          <button
                            type="button"
                            onClick={() => updateStock.mutate({ variantId: v.id, quantity: draft })}
                            className="text-[var(--accent)] hover:underline"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* COUPONS TAB */}
      {tab === 'coupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createCoupon.mutate();
            }}
            className="lg:col-span-5 space-y-4 border border-[var(--border)] bg-[var(--surface)] p-6 self-start"
          >
            <h2 className="font-serif-display text-xl">Create Coupon</h2>
            <input
              required
              placeholder="Code (e.g. WINTER25)"
              value={newCoupon.code}
              onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
              className="w-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-sm uppercase"
            />
            <input
              required
              placeholder="Description"
              value={newCoupon.description}
              onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
              className="w-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newCoupon.discountType}
                onChange={(e) =>
                  setNewCoupon({ ...newCoupon, discountType: e.target.value as 'PERCENTAGE' | 'FIXED' })
                }
                className="border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED">Fixed (₹)</option>
              </select>
              <input
                type="number"
                required
                min={1}
                value={newCoupon.discountValue}
                onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) })}
                className="border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm"
              />
            </div>
            <input
              type="number"
              required
              min={0}
              placeholder="Minimum order ₹"
              value={newCoupon.minOrderAmount}
              onChange={(e) => setNewCoupon({ ...newCoupon, minOrderAmount: Number(e.target.value) })}
              className="w-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-sm"
            />
            <Button type="submit" size="sm" className="w-full" disabled={createCoupon.isPending}>
              Create Coupon
            </Button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {coupons.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <div>
                  <p className="font-semibold tracking-wider text-[var(--accent)]">{c.code}</p>
                  <p className="text-xs text-[var(--muted)] mt-1">{c.description}</p>
                  <p className="text-xs text-[var(--muted)] mt-0.5">
                    Used: {c.usedCount ?? 0} {c.usageLimit ? `/ ${c.usageLimit}` : ''} &middot; Min:{' '}
                    {formatINR(c.minOrderAmount)}
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => toggleCoupon.mutate(c.id)}>
                  {c.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CUSTOMERS TAB */}
      {tab === 'customers' && (
        <div className="overflow-x-auto border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border)] bg-[var(--card)] text-[11px] uppercase tracking-wider text-[var(--muted)]">
              <tr>
                <th className="p-4">Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">Role</th>
                <th className="p-4">Orders</th>
                <th className="p-4">Reviews</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-4 font-medium">
                    {u.firstName} {u.lastName}
                  </td>
                  <td className="p-4 text-[var(--muted)]">{u.email}</td>
                  <td className="p-4 text-xs text-[var(--accent)]">{u.role}</td>
                  <td className="p-4">{u.orderCount}</td>
                  <td className="p-4">{u.reviewCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* REVIEWS TAB */}
      {tab === 'reviews' && (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="flex flex-wrap items-center justify-between gap-4 border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <div className="max-w-2xl">
                <p className="text-xs text-[var(--accent)]">
                  {rev.product?.name} &middot; {rev.rating}★ &middot; by {rev.user.firstName} {rev.user.lastName}
                </p>
                <p className="mt-1 font-medium">{rev.title}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">{rev.comment}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => moderateReview.mutate({ id: rev.id, isApproved: !rev.isApproved })}
              >
                {rev.isApproved ? 'Hide Review' : 'Approve Review'}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
