import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ShoppingBag, Trash2, Plus, Minus, Lock } from 'lucide-react';
import { useUiStore } from '../../store/useUiStore';
import { formatINR, useCart, useCartMutations } from '../../hooks/useStoreData';
import { Button } from '../ui/Button';

export function CartDrawer() {
  const navigate = useNavigate();
  const { cartOpen, closeCart } = useUiStore();
  const { data: cart } = useCart();
  const { updateItem, removeItem } = useCartMutations();

  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cartOpen, closeCart]);

  const items = cart?.items ?? [];
  const summary = cart?.summary;

  return (
    <AnimatePresence>
      {cartOpen && (
        <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Shopping bag">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.28 }}
            className="fixed right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-[var(--border)] bg-[var(--surface)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-5">
              <div>
                <h2 className="font-serif-display text-lg tracking-wide text-[var(--text)]">Your Bag</h2>
                <p className="text-xs text-[var(--muted)]">{cart?.itemCount ?? 0} item(s)</p>
              </div>
              <button
                type="button"
                aria-label="Close shopping bag"
                onClick={closeCart}
                className="p-1.5 text-[var(--muted)] hover:text-[var(--text)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <ShoppingBag className="h-10 w-10 text-[var(--muted)]/50 mb-4" />
                  <p className="font-serif-display text-lg text-[var(--text)]">Your bag is empty</p>
                  <p className="mt-1 text-xs text-[var(--muted)] max-w-xs">
                    Explore curated horology, tailored outerwear, and haute parfumerie.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-6"
                    onClick={() => {
                      closeCart();
                      navigate('/shop');
                    }}
                  >
                    Explore Collection
                  </Button>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-4 border border-[var(--border)] bg-[var(--card)] p-3.5"
                  >
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={closeCart}
                      className="h-20 w-20 shrink-0 overflow-hidden bg-[var(--card-elevated)]"
                    >
                      <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--accent)]">{item.brand}</p>
                          <Link
                            to={`/product/${item.slug}`}
                            onClick={closeCart}
                            className="text-sm font-medium text-[var(--text)] hover:text-[var(--accent)] line-clamp-1"
                          >
                            {item.name}
                          </Link>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${item.name}`}
                          onClick={() => removeItem.mutate(item.id)}
                          className="text-[var(--muted)] hover:text-[var(--danger)] p-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="mt-1 text-[11px] text-[var(--muted)]">
                        {item.size} / {item.color}
                      </p>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center border border-[var(--border)] bg-[var(--surface)]">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => updateItem.mutate({ itemId: item.id, quantity: item.quantity - 1 })}
                            className="p-1.5 text-[var(--muted)] hover:text-[var(--accent)]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-medium">{item.quantity}</span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            disabled={item.quantity >= item.availableStock}
                            onClick={() => updateItem.mutate({ itemId: item.id, quantity: item.quantity + 1 })}
                            className="p-1.5 text-[var(--muted)] hover:text-[var(--accent)] disabled:opacity-30"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="font-serif-display text-sm text-[var(--accent)]">
                          {formatINR(item.lineTotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {items.length > 0 && summary && (
              <div className="border-t border-[var(--border)] bg-[var(--bg)] px-6 py-5 space-y-4">
                {summary.freeShippingRemaining > 0 ? (
                  <p className="text-center text-xs text-[var(--muted)]">
                    Add <span className="text-[var(--accent)] font-medium">{formatINR(summary.freeShippingRemaining)}</span>{' '}
                    more for complimentary insured shipping
                  </p>
                ) : (
                  <p className="text-center text-xs text-[var(--success)]">
                    Complimentary insured shipping unlocked
                  </p>
                )}

                <div className="space-y-1.5 text-xs text-[var(--muted)]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="text-[var(--text)]">{formatINR(summary.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span className={summary.shippingAmount === 0 ? 'text-[var(--success)]' : 'text-[var(--text)]'}>
                      {summary.shippingAmount === 0 ? 'FREE' : formatINR(summary.shippingAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Estimated GST (18%)</span>
                    <span className="text-[var(--text)]">{formatINR(summary.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between border-t border-[var(--border)] pt-2.5 text-sm font-medium text-[var(--text)]">
                    <span>Estimated Total</span>
                    <span className="font-serif-display text-lg text-[var(--accent)]">
                      {formatINR(summary.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    variant="ghost"
                    size="md"
                    onClick={() => {
                      closeCart();
                      navigate('/cart');
                    }}
                  >
                    View Bag
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => {
                      closeCart();
                      navigate('/checkout');
                    }}
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Checkout
                  </Button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
