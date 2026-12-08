import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, Lock, ShoppingBag } from 'lucide-react';
import { formatINR, useCart, useCartMutations } from '../hooks/useStoreData';
import { Button } from '../components/ui/Button';
import { SeoHead } from '../components/ui/SeoHead';

export default function CartPage() {
  const navigate = useNavigate();
  const { data: cart, isLoading } = useCart();
  const { updateItem, removeItem, clearCart } = useCartMutations();

  const items = cart?.items ?? [];
  const summary = cart?.summary;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <SeoHead title="Shopping Bag" />

      <div className="flex items-end justify-between border-b border-[var(--border)] pb-6 mb-10">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Client Bag</p>
          <h1 className="mt-2 font-serif-display text-3xl sm:text-4xl">Your Shopping Bag</h1>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={() => clearCart.mutate()}
            className="text-xs uppercase tracking-wider text-[var(--muted)] hover:text-[var(--danger)]"
          >
            Clear Bag
          </button>
        )}
      </div>

      {isLoading ? (
        <p className="text-sm text-[var(--muted)]">Loading your bag...</p>
      ) : items.length === 0 ? (
        <div className="border border-[var(--border)] bg-[var(--surface)] py-20 px-6 text-center">
          <ShoppingBag className="mx-auto h-12 w-12 text-[var(--muted)]/50 mb-4" />
          <h2 className="font-serif-display text-2xl">Your bag is currently empty</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">Explore our collection to curate your selection.</p>
          <Button className="mt-6" onClick={() => navigate('/shop')}>
            Explore Collection
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row gap-5 border border-[var(--border)] bg-[var(--card)] p-5"
              >
                <Link
                  to={`/product/${item.slug}`}
                  className="h-28 w-28 shrink-0 overflow-hidden bg-[var(--card-elevated)]"
                >
                  <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                </Link>
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--accent)]">{item.brand}</p>
                      <Link
                        to={`/product/${item.slug}`}
                        className="font-serif-display text-xl text-[var(--text)] hover:text-[var(--accent)]"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        Size: {item.size} &middot; Color: {item.color} &middot; SKU: {item.sku}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeItem.mutate(item.id)}
                      className="text-[var(--muted)] hover:text-[var(--danger)] p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-5 flex items-center justify-between">
                    <div className="flex items-center border border-[var(--border)] bg-[var(--surface)]">
                      <button
                        type="button"
                        onClick={() => updateItem.mutate({ itemId: item.id, quantity: item.quantity - 1 })}
                        className="p-2 text-[var(--muted)] hover:text-[var(--accent)]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-10 text-center text-sm">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.availableStock}
                        onClick={() => updateItem.mutate({ itemId: item.id, quantity: item.quantity + 1 })}
                        className="p-2 text-[var(--muted)] hover:text-[var(--accent)] disabled:opacity-30"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="font-serif-display text-lg text-[var(--accent)]">{formatINR(item.lineTotal)}</p>
                      <p className="text-[11px] text-[var(--muted)]">{formatINR(item.unitPrice)} each</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {summary && (
            <aside className="lg:col-span-4">
              <div className="sticky top-24 border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
                <h2 className="font-serif-display text-2xl">Order Summary</h2>
                <div className="space-y-2.5 text-sm text-[var(--muted)]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="text-[var(--text)]">{formatINR(summary.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Insured Shipping</span>
                    <span className={summary.shippingAmount === 0 ? 'text-[var(--success)]' : 'text-[var(--text)]'}>
                      {summary.shippingAmount === 0 ? 'FREE' : formatINR(summary.shippingAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST (18%)</span>
                    <span className="text-[var(--text)]">{formatINR(summary.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between border-t border-[var(--border)] pt-3 text-base font-medium text-[var(--text)]">
                    <span>Estimated Total</span>
                    <span className="font-serif-display text-xl text-[var(--accent)]">
                      {formatINR(summary.totalAmount)}
                    </span>
                  </div>
                </div>

                <Button variant="primary" size="lg" className="w-full" onClick={() => navigate('/checkout')}>
                  <Lock className="h-4 w-4" />
                  Proceed to Checkout
                </Button>
                <p className="text-center text-[11px] text-[var(--muted)]">
                  Coupons and final totals are recalculated securely on our server at checkout.
                </p>
              </div>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
