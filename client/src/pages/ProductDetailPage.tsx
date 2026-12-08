import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronRight,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  ZoomIn,
  CheckCircle2
} from 'lucide-react';
import { productsApi, reviewsApi } from '../api/endpoints';
import { formatINR, useCartMutations, useWishlist, useWishlistMutations } from '../hooks/useStoreData';
import { useAuthStore } from '../store/useAuthStore';
import { useUiStore } from '../store/useUiStore';
import { ProductCard } from '../components/product/ProductCard';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import { SeoHead } from '../components/ui/SeoHead';

export default function ProductDetailPage() {
  const { slug = '' } = useParams();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const { openCart, addToast, trackRecentlyViewed, recentlyViewed } = useUiStore();

  const { addItem } = useCartMutations();
  const { data: wishlist } = useWishlist();
  const { toggle: toggleWishlist } = useWishlistMutations();

  const { data: product, isLoading, isError } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => productsApi.getBySlug(slug),
    enabled: Boolean(slug)
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews', product?.id],
    queryFn: () => reviewsApi.list(product!.id),
    enabled: Boolean(product?.id)
  });

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [qty, setQty] = useState(1);

  // Review form state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');

  useEffect(() => {
    if (!product) return;
    setSelectedImageIdx(0);
    setQty(1);
    const first = product.variants.find((v) => v.inStock) ?? product.variants[0];
    if (first) {
      setSelectedSize(first.size);
      setSelectedColor(first.color);
    }
    trackRecentlyViewed({
      id: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      price: product.price,
      imageUrl: product.images[0]?.url ?? ''
    });
  }, [product, trackRecentlyViewed]);

  const sizes = useMemo(
    () => Array.from(new Set(product?.variants.map((v) => v.size) ?? [])),
    [product]
  );

  const colors = useMemo(() => {
    const map = new Map<string, string | null>();
    product?.variants.forEach((v) => {
      if (!map.has(v.color)) map.set(v.color, v.colorHex);
    });
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [product]);

  const activeVariant = useMemo(() => {
    if (!product) return null;
    return (
      product.variants.find((v) => v.size === selectedSize && v.color === selectedColor) ??
      product.variants.find((v) => v.size === selectedSize) ??
      product.variants[0] ??
      null
    );
  }, [product, selectedSize, selectedColor]);

  const submitReview = useMutation({
    mutationFn: () =>
      reviewsApi.submit(product!.id, {
        rating,
        title: reviewTitle.trim(),
        comment: reviewComment.trim()
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reviews', product?.id] });
      qc.invalidateQueries({ queryKey: ['product', slug] });
      addToast('Thank you — your review has been published', 'success');
      setReviewTitle('');
      setReviewComment('');
    },
    onError: (err: Error) => addToast(err.message, 'error')
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12">
        <Skeleton className="aspect-square w-full" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-serif-display text-3xl">Piece Not Found</h1>
        <p className="mt-3 text-sm text-[var(--muted)]">This product may have been archived or moved.</p>
        <Link to="/shop" className="mt-6 inline-block text-xs uppercase tracking-widest text-[var(--accent)] underline">
          Return to Catalog
        </Link>
      </div>
    );
  }

  const isSaved = wishlist?.items.some((i) => i.product.id === product.id) ?? false;
  const activeImage = product.images[selectedImageIdx] ?? product.images[0];
  const displayPrice = activeVariant?.price ?? product.price;
  const availableStock = activeVariant?.availableStock ?? 0;
  const otherRecent = recentlyViewed.filter((r) => r.id !== product.id).slice(0, 4);

  const handleAddToBag = () => {
    if (!activeVariant || !activeVariant.inStock) return;
    addItem.mutate(
      { variantId: activeVariant.id, quantity: qty, label: `${product.name} (${activeVariant.size})` },
      { onSuccess: () => openCart() }
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <SeoHead
        title={`${product.name} by ${product.brand}`}
        description={product.shortDescription}
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          brand: { '@type': 'Brand', name: product.brand },
          description: product.description,
          image: product.images.map((i) => i.url),
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: displayPrice,
            availability: availableStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
          },
          aggregateRating:
            product.reviewCount > 0
              ? { '@type': 'AggregateRating', ratingValue: product.ratingAvg, reviewCount: product.reviewCount }
              : undefined
        }}
      />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-xs text-[var(--muted)]">
        <Link to="/" className="hover:text-[var(--accent)]">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to={`/shop?category=${product.category.slug}`} className="hover:text-[var(--accent)]">
          {product.category.name}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-[var(--text)]">{product.name}</span>
      </nav>

      {/* Product Main Section */}
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div
            onClick={() => setZoomed((z) => !z)}
            className="group relative aspect-square overflow-hidden border border-[var(--border)] bg-[var(--card)] cursor-zoom-in"
          >
            {activeImage && (
              <img
                src={activeImage.url}
                alt={activeImage.altText}
                className={`h-full w-full object-cover transition-transform duration-500 ${
                  zoomed ? 'scale-150 cursor-zoom-out' : 'group-hover:scale-105'
                }`}
              />
            )}
            <span className="absolute bottom-3 right-3 flex items-center gap-1.5 bg-black/65 px-3 py-1.5 text-[11px] text-white backdrop-blur-xs">
              <ZoomIn className="h-3.5 w-3.5" />
              {zoomed ? 'Click to reset' : 'Click to zoom'}
            </span>
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => {
                    setSelectedImageIdx(idx);
                    setZoomed(false);
                  }}
                  className={`aspect-square overflow-hidden border ${
                    idx === selectedImageIdx ? 'border-[var(--accent)]' : 'border-[var(--border)] opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt={img.altText} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Variant Selection */}
        <div className="lg:col-span-6 flex flex-col">
          <p className="text-xs uppercase tracking-[0.22em] text-[var(--accent)]">{product.brand}</p>
          <h1 className="mt-2 font-serif-display text-3xl sm:text-4xl text-[var(--text)]">{product.name}</h1>

          <div className="mt-3 flex items-center gap-3 text-sm">
            <div className="flex items-center gap-1 text-[var(--accent)]">
              <Star className="h-4 w-4 fill-current" />
              <span className="font-medium">{product.ratingAvg.toFixed(1)}</span>
            </div>
            <span className="text-[var(--muted)]">({product.reviewCount} verified reviews)</span>
            {activeVariant && (
              <span className="text-xs text-[var(--muted)]">SKU: {activeVariant.sku}</span>
            )}
          </div>

          <div className="mt-6 flex items-baseline gap-3">
            <span className="font-serif-display text-3xl text-[var(--accent)]">{formatINR(displayPrice)}</span>
            {product.compareAtPrice && (
              <>
                <span className="text-base text-[var(--muted)] line-through">
                  {formatINR(product.compareAtPrice)}
                </span>
                <span className="bg-[var(--success)]/15 px-2 py-0.5 text-xs font-medium text-[var(--success)]">
                  Save {Math.round((1 - displayPrice / product.compareAtPrice) * 100)}%
                </span>
              </>
            )}
          </div>

          <p className="mt-5 text-sm leading-relaxed text-[var(--muted)]">{product.description}</p>

          {/* Size Selector */}
          {sizes.length > 0 && (
            <div className="mt-8">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">Select Size</span>
                <span className="text-xs text-[var(--text)]">{selectedSize}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      setSelectedSize(size);
                      setQty(1);
                    }}
                    className={`min-w-[52px] border px-3.5 py-2 text-xs transition-colors ${
                      selectedSize === size
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[#0a0a08] font-semibold'
                        : 'border-[var(--border)] bg-[var(--card)] text-[var(--text)] hover:border-[var(--accent)]'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Color Selector */}
          {colors.length > 0 && colors[0].name !== 'Standard' && (
            <div className="mt-6">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">Colorway</span>
                <span className="text-xs text-[var(--text)]">{selectedColor}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => {
                      setSelectedColor(c.name);
                      setQty(1);
                    }}
                    className={`flex items-center gap-2 border px-3 py-1.5 text-xs transition-colors ${
                      selectedColor === c.name
                        ? 'border-[var(--accent)] text-[var(--accent)]'
                        : 'border-[var(--border)] text-[var(--muted)] hover:border-[var(--accent)]'
                    }`}
                  >
                    {c.hex && (
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-white/25"
                        style={{ backgroundColor: c.hex }}
                      />
                    )}
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Stock Indicator */}
          <div className="mt-6 text-xs">
            {availableStock > 5 ? (
              <span className="text-[var(--success)]">In stock — ready for dispatch ({availableStock} available)</span>
            ) : availableStock > 0 ? (
              <span className="text-[var(--accent)]">Low stock — only {availableStock} left in this variant</span>
            ) : (
              <span className="text-[var(--danger)]">Currently out of stock in this variant</span>
            )}
          </div>

          {/* Quantity + Actions */}
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <div className="flex items-center justify-between border border-[var(--border)] bg-[var(--surface)] sm:w-32">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="p-3 text-[var(--muted)] hover:text-[var(--accent)]"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="text-sm font-medium">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={qty >= availableStock}
                onClick={() => setQty((q) => Math.min(availableStock, q + 1))}
                className="p-3 text-[var(--muted)] hover:text-[var(--accent)] disabled:opacity-30"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="flex-1"
              disabled={!activeVariant?.inStock || addItem.isPending}
              onClick={handleAddToBag}
            >
              <ShoppingBag className="h-4 w-4" />
              {activeVariant?.inStock ? `Add to Bag — ${formatINR(displayPrice * qty)}` : 'Out of Stock'}
            </Button>

            <Button
              variant="ghost"
              size="lg"
              aria-label="Save to wishlist"
              onClick={() => toggleWishlist.mutate({ productId: product.id, isSaved, name: product.name })}
            >
              <Heart className={`h-4 w-4 ${isSaved ? 'fill-[#e74c3c] text-[#e74c3c]' : ''}`} />
            </Button>
          </div>

          {/* Guarantees */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--muted)]">
            <div className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 text-[var(--accent)]" />
              <span>Complimentary insured shipping above ₹500</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
              <span>Razorpay HMAC-verified secure checkout</span>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-20 border-t border-[var(--border)] pt-14">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Client Impressions</p>
            <h2 className="mt-2 font-serif-display text-3xl text-[var(--text)]">Ratings &amp; Reviews</h2>

            {user ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitReview.mutate();
                }}
                className="mt-6 space-y-4 border border-[var(--border)] bg-[var(--surface)] p-6"
              >
                <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text)]">
                  Write a Review
                </h3>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      aria-label={`Rate ${n} stars`}
                      className="p-1"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          n <= rating ? 'fill-[var(--accent)] text-[var(--accent)]' : 'text-[var(--muted)]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Headline (e.g., Impeccable drape and weight)"
                  className="w-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                />
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your impression of craftsmanship, sizing, or longevity..."
                  className="w-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                />
                <Button type="submit" size="sm" disabled={submitReview.isPending}>
                  {submitReview.isPending ? 'Publishing...' : 'Publish Review'}
                </Button>
              </form>
            ) : (
              <div className="mt-6 border border-[var(--border)] bg-[var(--surface)] p-6 text-sm text-[var(--muted)]">
                <Link to="/login" className="text-[var(--accent)] underline underline-offset-4">
                  Sign in
                </Link>{' '}
                to share a review for this piece.
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">No reviews yet. Be the first to review this piece.</p>
            ) : (
              reviews.map((rev) => (
                <article key={rev.id} className="border border-[var(--border)] bg-[var(--card)] p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-[var(--accent)]">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`h-3.5 w-3.5 ${i < rev.rating ? 'fill-current' : 'opacity-30'}`} />
                      ))}
                    </div>
                    <span className="text-xs text-[var(--muted)]">
                      {new Date(rev.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </span>
                  </div>
                  <h4 className="mt-2 font-serif-display text-lg text-[var(--text)]">{rev.title}</h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{rev.comment}</p>
                  <div className="mt-3 flex items-center gap-2 text-xs text-[var(--muted)]">
                    <span className="font-medium text-[var(--text)]">
                      {rev.user.firstName} {rev.user.lastName}
                    </span>
                    {rev.isVerifiedPurchase && (
                      <span className="inline-flex items-center gap-1 text-[var(--success)]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Verified Buyer
                      </span>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {product.relatedProducts && product.relatedProducts.length > 0 && (
        <section className="mt-20 border-t border-[var(--border)] pt-14">
          <h2 className="font-serif-display text-2xl sm:text-3xl mb-8">Related Pieces</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {product.relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {otherRecent.length > 0 && (
        <section className="mt-20 border-t border-[var(--border)] pt-14">
          <h2 className="font-serif-display text-2xl mb-6">Recently Viewed</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {otherRecent.map((item) => (
              <Link
                key={item.id}
                to={`/product/${item.slug}`}
                className="group border border-[var(--border)] bg-[var(--card)] hover:border-[var(--accent)] transition-colors"
              >
                <div className="aspect-square overflow-hidden bg-[var(--card-elevated)]">
                  <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" loading="lazy" />
                </div>
                <div className="p-3.5">
                  <p className="text-[10px] uppercase tracking-wider text-[var(--accent)]">{item.brand}</p>
                  <p className="text-sm text-[var(--text)] truncate mt-0.5">{item.name}</p>
                  <p className="font-serif-display text-sm text-[var(--accent)] mt-1">{formatINR(item.price)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
