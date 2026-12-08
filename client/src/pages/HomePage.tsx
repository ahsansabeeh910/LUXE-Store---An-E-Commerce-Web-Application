import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ShieldCheck, Truck, Sparkles, Tag } from 'lucide-react';
import { categoriesApi, couponsApi, productsApi } from '../api/endpoints';
import { ProductCard } from '../components/product/ProductCard';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import { SeoHead } from '../components/ui/SeoHead';
import { useUiStore } from '../store/useUiStore';
import { formatINR } from '../hooks/useStoreData';

export default function HomePage() {
  const addToast = useUiStore((s) => s.addToast);

  const { data: featuredData, isLoading: loadingFeatured } = useQuery({
    queryKey: ['products', 'home-featured'],
    queryFn: () => productsApi.list({ featured: true, limit: 4 })
  });

  const { data: trendingData, isLoading: loadingTrending } = useQuery({
    queryKey: ['products', 'home-trending'],
    queryFn: () => productsApi.list({ trending: true, limit: 4, sort: 'rating' })
  });

  const { data: newArrivalsData } = useQuery({
    queryKey: ['products', 'home-new'],
    queryFn: () => productsApi.list({ badge: 'NEW', limit: 4 })
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list()
  });

  const { data: coupons = [] } = useQuery({
    queryKey: ['coupons', 'active'],
    queryFn: () => couponsApi.active()
  });

  const copyCoupon = (code: string) => {
    void navigator.clipboard?.writeText(code);
    addToast(`Privilege code ${code} copied to clipboard`, 'success');
  };

  return (
    <div>
      <SeoHead
        title="Curated Luxury E-Commerce"
        description="Discover handpicked luxury horology, cashmere tailoring, artisanal fragrances, Goodyear-welted footwear, and botanical wellness at LUXE Store."
      />

      {/* Editorial Full-Bleed Hero */}
      <section className="relative overflow-hidden border-b border-[var(--border)] bg-[#0a0a08]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 lg:grid-cols-12 min-h-[76vh]">
          <div className="flex flex-col justify-center px-6 py-16 sm:px-10 lg:col-span-6 lg:py-24 z-10">
            <p className="text-xs tracking-[0.28em] uppercase text-[#c9a96e]">Autumn / Winter Atelier</p>
            <h1 className="mt-5 font-serif-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.08] text-[#f2efe9]">
              Objects crafted for discerning permanence.
            </h1>
            <p className="mt-6 max-w-md text-sm sm:text-base leading-relaxed text-[#a8a498]">
              Swiss horology, Mongolian cashmere, small-batch Grasse parfumerie, and Goodyear-welted leather — curated
              directly from independent houses.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2.5 bg-[#c9a96e] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#0a0a08] hover:bg-[#dfc18a] transition-colors"
              >
                Explore Collection
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/shop?badge=SALE"
                className="inline-flex items-center gap-2 border border-[#c9a96e]/70 px-7 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-[#c9a96e] hover:bg-[#c9a96e] hover:text-[#0a0a08] transition-colors"
              >
                Private Sale
              </Link>
            </div>

            <div className="mt-12 grid grid-cols-3 gap-6 border-t border-white/10 pt-8 max-w-md">
              <div>
                <p className="font-serif-display text-xl text-[#f2efe9]">6 Houses</p>
                <p className="mt-1 text-[11px] text-[#9c998e]">Independent makers</p>
              </div>
              <div>
                <p className="font-serif-display text-xl text-[#f2efe9]">5 Years</p>
                <p className="mt-1 text-[11px] text-[#9c998e]">Atelier warranty</p>
              </div>
              <div>
                <p className="font-serif-display text-xl text-[#f2efe9]">Insured</p>
                <p className="mt-1 text-[11px] text-[#9c998e]">Free delivery ₹500+</p>
              </div>
            </div>
          </div>

          <div className="relative lg:col-span-6 min-h-[340px] lg:min-h-full">
            <img
              src="/images/hero-atelier.jpg"
              alt="LUXE Atelier curation featuring cashmere coat, Swiss chronograph, and smoked glass parfum"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a08] via-[#0a0a08]/20 to-transparent hidden lg:block" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a08] via-transparent to-transparent lg:hidden" />
          </div>
        </div>
      </section>

      {/* Active Privilege Strip */}
      {coupons.length > 0 && (
        <section className="border-b border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5 text-xs text-[var(--muted)]">
              <Tag className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Private Client Privileges:</span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {coupons.slice(0, 3).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => copyCoupon(c.code)}
                  className="flex items-center gap-2 border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs hover:border-[var(--accent)] transition-colors"
                >
                  <span className="font-semibold tracking-wider text-[var(--accent)]">{c.code}</span>
                  <span className="text-[var(--muted)] hidden sm:inline">
                    {c.discountType === 'PERCENTAGE' ? `${c.discountValue}% off` : `${formatINR(c.discountValue)} off`}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Shop by Category */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Departments</p>
            <h2 className="mt-2 font-serif-display text-3xl sm:text-4xl text-[var(--text)]">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-[var(--accent)] hover:underline underline-offset-4"
          >
            View All Pieces <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${encodeURIComponent(cat.slug)}`}
              className="group relative aspect-[3/4] overflow-hidden border border-[var(--border)] bg-[var(--card)]"
            >
              {cat.imageUrl && (
                <img
                  src={cat.imageUrl}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#c9a96e]">
                  {cat.productCount} Pieces
                </p>
                <h3 className="mt-1 font-serif-display text-xl text-white group-hover:text-[#c9a96e] transition-colors">
                  {cat.name}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Collection */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Curator&apos;s Edit</p>
            <h2 className="mt-2 font-serif-display text-3xl sm:text-4xl text-[var(--text)]">
              Featured Signatures
            </h2>
          </div>
          <Link
            to="/shop?sort=featured"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-[var(--accent)] hover:underline underline-offset-4"
          >
            Explore All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {loadingFeatured
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : featuredData?.items.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* Editorial Brand Story Banner */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 border border-[var(--border)] bg-[var(--surface)]">
          <div className="lg:col-span-7 p-8 sm:p-14 flex flex-col justify-center">
            <p className="text-xs uppercase tracking-[0.22em] text-[var(--accent)]">The LUXE Philosophy</p>
            <h2 className="mt-3 font-serif-display text-3xl sm:text-4xl leading-tight text-[var(--text)]">
              Quiet architecture, natural materials, honest provenance.
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-[var(--muted)] max-w-xl">
              Every piece in the LUXE catalog is vetted for material integrity — from 19.5-micron Australian merino and
              Como mulberry silk to oak-bark tanned Goodyear welts and natural essential oils. Fewer objects, made far
              better.
            </p>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-5 border-t border-[var(--border)] pt-7">
              <div className="flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-[var(--accent)] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[var(--text)]">Authenticity Sealed</p>
                  <p className="text-xs text-[var(--muted)] mt-0.5">Direct atelier provenance</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Truck className="h-5 w-5 text-[var(--accent)] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[var(--text)]">Insured Express</p>
                  <p className="text-xs text-[var(--muted)] mt-0.5">Complimentary ₹500+</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Sparkles className="h-5 w-5 text-[var(--accent)] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[var(--text)]">Private Care</p>
                  <p className="text-xs text-[var(--muted)] mt-0.5">14-day tailored returns</p>
                </div>
              </div>
            </div>
          </div>
          <div className="lg:col-span-5 grid grid-cols-2 border-t lg:border-t-0 lg:border-l border-[var(--border)]">
            <img
              src="/images/oxford-derby.jpg"
              alt="Handcrafted cognac Oxford derby shoes"
              loading="lazy"
              className="h-full w-full object-cover min-h-[240px]"
            />
            <img
              src="/images/rose-candle.jpg"
              alt="Hand-poured Rose Absolute luxury stoneware candle"
              loading="lazy"
              className="h-full w-full object-cover min-h-[240px] border-l border-[var(--border)]"
            />
          </div>
        </div>
      </section>

      {/* Trending & Top Rated */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Most Coveted</p>
            <h2 className="mt-2 font-serif-display text-3xl sm:text-4xl text-[var(--text)]">
              Trending &amp; Best Sellers
            </h2>
          </div>
          <Link
            to="/shop?sort=rating"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-[var(--accent)] hover:underline underline-offset-4"
          >
            Top Rated <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {loadingTrending
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : trendingData?.items.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* New Arrivals */}
      {newArrivalsData && newArrivalsData.items.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Just Released</p>
              <h2 className="mt-2 font-serif-display text-3xl sm:text-4xl text-[var(--text)]">New Arrivals</h2>
            </div>
            <Link
              to="/shop?badge=NEW"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-[var(--accent)] hover:underline underline-offset-4"
            >
              See All New <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {newArrivalsData.items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
