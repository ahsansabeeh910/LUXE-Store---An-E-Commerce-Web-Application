import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import type { Product } from '../../types';
import { formatINR, useCartMutations, useWishlist, useWishlistMutations } from '../../hooks/useStoreData';

interface ProductCardProps {
  product: Product;
  view?: 'grid' | 'list';
}

export function ProductCard({ product, view = 'grid' }: ProductCardProps) {
  const { addItem } = useCartMutations();
  const { data: wishlist } = useWishlist();
  const { toggle: toggleWishlist } = useWishlistMutations();

  const isSaved = wishlist?.items.some((i) => i.product.id === product.id) ?? false;
  const primaryImage = product.images[0];
  const defaultVariant = product.variants.find((v) => v.inStock) ?? product.variants[0];
  const discountPct =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round((1 - product.price / product.compareAtPrice) * 100)
      : 0;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!defaultVariant || !defaultVariant.inStock) return;
    addItem.mutate({ variantId: defaultVariant.id, quantity: 1, label: product.name });
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist.mutate({ productId: product.id, isSaved, name: product.name });
  };

  if (view === 'list') {
    return (
      <article className="group grid grid-cols-1 sm:grid-cols-[200px_1fr_auto] border border-[var(--border)] bg-[var(--card)] hover:border-[var(--accent)] transition-colors">
        <Link to={`/product/${product.slug}`} className="relative aspect-square sm:h-full overflow-hidden bg-[var(--card-elevated)]">
          {primaryImage && (
            <img
              src={primaryImage.url}
              alt={primaryImage.altText}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          )}
          {product.badge && (
            <span
              className={`absolute left-3 top-3 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${
                product.badge === 'SALE'
                  ? 'bg-[var(--danger)] text-white'
                  : product.badge === 'NEW'
                    ? 'bg-[var(--success)] text-white'
                    : 'bg-[var(--accent)] text-[#0a0a08]'
              }`}
            >
              {product.badge}
            </span>
          )}
        </Link>

        <div className="flex flex-col justify-center p-5 sm:p-6">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--accent)]">{product.brand}</p>
          <Link to={`/product/${product.slug}`} className="mt-1 font-serif-display text-xl text-[var(--text)] hover:text-[var(--accent)]">
            {product.name}
          </Link>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-[var(--accent)]">
            <Star className="h-3.5 w-3.5 fill-current" />
            <span>{product.ratingAvg.toFixed(1)}</span>
            <span className="text-[var(--muted)]">({product.reviewCount} reviews)</span>
          </div>
          <p className="mt-2.5 text-sm text-[var(--muted)] line-clamp-2 max-w-xl">{product.shortDescription}</p>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="font-serif-display text-xl text-[var(--accent)]">{formatINR(product.price)}</span>
            {product.compareAtPrice && (
              <>
                <span className="text-sm text-[var(--muted)] line-through">{formatINR(product.compareAtPrice)}</span>
                <span className="text-[11px] font-medium text-[var(--success)]">{discountPct}% OFF</span>
              </>
            )}
          </div>
        </div>

        <div className="flex sm:flex-col justify-center gap-2.5 border-t sm:border-t-0 sm:border-l border-[var(--border)] p-5 min-w-[180px]">
          <button
            type="button"
            disabled={!product.inStock || addItem.isPending}
            onClick={handleQuickAdd}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 border border-[var(--accent)] px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#0a0a08] transition-colors disabled:opacity-40"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {product.inStock ? 'Add to Bag' : 'Out of Stock'}
          </button>
          <button
            type="button"
            onClick={handleWishlist}
            className={`inline-flex items-center justify-center gap-2 border border-[var(--border)] px-4 py-2.5 text-xs uppercase tracking-[0.14em] transition-colors ${
              isSaved ? 'text-[var(--danger)] border-[var(--danger)]/50' : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
            {isSaved ? 'Saved' : 'Wishlist'}
          </button>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col border border-[var(--border)] bg-[var(--card)] hover:border-[var(--accent)] transition-colors">
      <Link to={`/product/${product.slug}`} className="relative aspect-[4/5] overflow-hidden bg-[var(--card-elevated)]">
        {primaryImage && (
          <img
            src={primaryImage.url}
            alt={primaryImage.altText}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}

        {product.badge && (
          <span
            className={`absolute left-3 top-3 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${
              product.badge === 'SALE'
                ? 'bg-[var(--danger)] text-white'
                : product.badge === 'NEW'
                  ? 'bg-[var(--success)] text-white'
                  : 'bg-[var(--accent)] text-[#0a0a08]'
            }`}
          >
            {product.badge}
          </span>
        )}

        <button
          type="button"
          aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          onClick={handleWishlist}
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center bg-black/55 backdrop-blur-xs transition-colors ${
            isSaved ? 'text-[#e74c3c]' : 'text-white/80 hover:text-[#e74c3c]'
          }`}
        >
          <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>

        {!product.inStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55">
            <span className="border border-white/40 px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-white">
              Sold Out
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--accent)]">{product.brand}</p>
        <Link
          to={`/product/${product.slug}`}
          className="mt-1 font-serif-display text-lg leading-snug text-[var(--text)] hover:text-[var(--accent)] line-clamp-1"
        >
          {product.name}
        </Link>

        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[var(--accent)]">
          <Star className="h-3 w-3 fill-current" />
          <span>{product.ratingAvg.toFixed(1)}</span>
          <span className="text-[var(--muted)]">({product.reviewCount})</span>
        </div>

        <div className="mt-3 flex items-baseline gap-2.5">
          <span className="font-serif-display text-lg text-[var(--accent)]">{formatINR(product.price)}</span>
          {product.compareAtPrice && (
            <span className="text-xs text-[var(--muted)] line-through">{formatINR(product.compareAtPrice)}</span>
          )}
        </div>

        <button
          type="button"
          disabled={!product.inStock || addItem.isPending}
          onClick={handleQuickAdd}
          className="mt-auto pt-4"
        >
          <span className="flex w-full items-center justify-center gap-2 border border-[var(--accent)] py-2.5 text-[11px] uppercase tracking-[0.15em] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#0a0a08] transition-colors">
            <ShoppingBag className="h-3.5 w-3.5" />
            {product.inStock ? 'Add to Bag' : 'Out of Stock'}
          </span>
        </button>
      </div>
    </article>
  );
}
