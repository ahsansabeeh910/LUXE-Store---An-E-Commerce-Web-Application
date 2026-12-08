import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react';
import { categoriesApi, productsApi } from '../api/endpoints';
import { ProductCard } from '../components/product/ProductCard';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import { Button } from '../components/ui/Button';
import { SeoHead } from '../components/ui/SeoHead';
import { formatINR } from '../hooks/useStoreData';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const category = searchParams.get('category') || '';
  const brand = searchParams.get('brand') || '';
  const badge = searchParams.get('badge') || '';
  const sort = searchParams.get('sort') || 'featured';
  const minRating = Number(searchParams.get('minRating') || 0);
  const maxPrice = Number(searchParams.get('maxPrice') || 1200);
  const inStock = searchParams.get('inStock') === 'true';
  const page = Math.max(1, Number(searchParams.get('page') || 1));
  const urlSearch = searchParams.get('search') || '';

  const [searchInput, setSearchInput] = useState(urlSearch);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (searchInput !== urlSearch) {
        updateParam('search', searchInput || undefined);
      }
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const updateParam = (key: string, value?: string | number | boolean) => {
    const next = new URLSearchParams(searchParams);
    if (value === undefined || value === '' || value === false || value === 0) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  };

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list(),
    staleTime: 120_000
  });

  const { data: facets } = useQuery({
    queryKey: ['products', 'facets'],
    queryFn: () => productsApi.facets(),
    staleTime: 120_000
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [
      'products',
      'catalog',
      { category, brand, badge, sort, minRating, maxPrice, inStock, page, search: urlSearch }
    ],
    queryFn: () =>
      productsApi.list({
        category: category || undefined,
        brand: brand || undefined,
        badge: badge || undefined,
        sort,
        minRating: minRating || undefined,
        maxPrice: maxPrice < 1200 ? maxPrice : undefined,
        inStock: inStock || undefined,
        search: urlSearch || undefined,
        page,
        limit: 12
      })
  });

  const hasActiveFilters = Boolean(
    category || brand || badge || minRating > 0 || maxPrice < 1200 || inStock || urlSearch
  );

  const FilterPanel = (
    <div className="space-y-8">
      <div>
        <h3 className="font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)] mb-3">
          Categories
        </h3>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => updateParam('category', undefined)}
            className={`flex w-full items-center justify-between py-1.5 text-sm transition-colors ${
              !category ? 'text-[var(--text)] font-medium' : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            <span>All Pieces</span>
            <span className="bg-[var(--card)] px-2 py-0.5 text-[11px] text-[var(--muted)]">
              {facets?.totalProducts ?? 0}
            </span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateParam('category', cat.slug)}
              className={`flex w-full items-center justify-between py-1.5 text-sm transition-colors ${
                category === cat.slug
                  ? 'text-[var(--accent)] font-medium'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              <span>{cat.name}</span>
              <span className="bg-[var(--card)] px-2 py-0.5 text-[11px] text-[var(--muted)]">
                {cat.productCount}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)] mb-3">
          Houses / Brands
        </h3>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => updateParam('brand', undefined)}
            className={`border px-2.5 py-1 text-[11px] uppercase tracking-wider transition-colors ${
              !brand
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[#0a0a08]'
                : 'border-[var(--border)] text-[var(--muted)] hover:border-[var(--accent)]'
            }`}
          >
            All
          </button>
          {(facets?.brands ?? []).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => updateParam('brand', b)}
              className={`border px-2.5 py-1 text-[11px] uppercase tracking-wider transition-colors ${
                brand === b
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[#0a0a08]'
                  : 'border-[var(--border)] text-[var(--muted)] hover:border-[var(--accent)]'
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)] mb-3">
          Max Price
        </h3>
        <input
          type="range"
          min={100}
          max={1200}
          step={25}
          value={maxPrice}
          onChange={(e) => updateParam('maxPrice', Number(e.target.value))}
          aria-label="Maximum price filter"
          className="w-full accent-[var(--accent)]"
        />
        <div className="mt-1.5 flex justify-between text-xs text-[var(--muted)]">
          <span>₹0</span>
          <span className="text-[var(--text)] font-medium">
            {maxPrice >= 1200 ? 'Any' : formatINR(maxPrice)}
          </span>
        </div>
      </div>

      <div>
        <h3 className="font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)] mb-3">
          Minimum Rating
        </h3>
        <div className="space-y-1.5">
          {[4.5, 4, 3, 0].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => updateParam('minRating', r)}
              className={`block w-full text-left py-1 text-sm transition-colors ${
                minRating === r ? 'text-[var(--accent)] font-medium' : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {r === 0 ? 'All Ratings' : `${r}★ & above`}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)] mb-3">
          Availability &amp; Editions
        </h3>
        <label className="flex items-center gap-2.5 text-sm text-[var(--muted)] cursor-pointer">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => updateParam('inStock', e.target.checked)}
            className="accent-[var(--accent)] h-4 w-4"
          />
          <span>In Stock Only</span>
        </label>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {['', 'NEW', 'SALE', 'LIMITED'].map((b) => (
            <button
              key={b || 'all'}
              type="button"
              onClick={() => updateParam('badge', b || undefined)}
              className={`border px-2.5 py-1 text-[11px] uppercase tracking-wider transition-colors ${
                badge === b
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[#0a0a08]'
                  : 'border-[var(--border)] text-[var(--muted)] hover:border-[var(--accent)]'
              }`}
            >
              {b || 'All Editions'}
            </button>
          ))}
        </div>
      </div>

      {hasActiveFilters && (
        <Button variant="outline" size="sm" className="w-full" onClick={resetFilters}>
          Reset All Filters
        </Button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SeoHead
        title="Shop Collection"
        description="Browse LUXE Store's full catalog with live filtering by category, brand, price, rating, and real-time availability."
      />

      <div className="border-b border-[var(--border)] pb-8 mb-8">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">The Complete Archive</p>
        <h1 className="mt-2 font-serif-display text-3xl sm:text-4xl text-[var(--text)]">
          {category ? categories.find((c) => c.slug === category)?.name || category : badge ? `${badge} Collection` : 'Shop All Pieces'}
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[240px_1fr]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block">{FilterPanel}</aside>

        {/* Main Column */}
        <div>
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-3 border-b border-[var(--border)] pb-5 mb-6">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search products or houses..."
                aria-label="Search products"
                className="w-full border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-10 pr-4 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex lg:hidden items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs uppercase tracking-wider text-[var(--text)]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
            </button>

            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              aria-label="Sort products"
              className="border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="newest">Newest Arrivals</option>
              <option value="name">Alphabetical (A–Z)</option>
            </select>

            <div className="flex border border-[var(--border)]">
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => setViewMode('grid')}
                className={`p-2.5 ${
                  viewMode === 'grid' ? 'bg-[var(--accent)] text-[#0a0a08]' : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="List view"
                onClick={() => setViewMode('list')}
                className={`p-2.5 ${
                  viewMode === 'list' ? 'bg-[var(--accent)] text-[#0a0a08]' : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mb-5 flex items-center justify-between text-xs text-[var(--muted)]">
            <span>
              {isLoading ? 'Loading archive...' : `Showing ${data?.items.length ?? 0} of ${data?.total ?? 0} pieces`}
            </span>
            {hasActiveFilters && (
              <button type="button" onClick={resetFilters} className="text-[var(--accent)] hover:underline">
                Clear filters
              </button>
            )}
          </div>

          {isError ? (
            <div className="border border-[var(--border)] bg-[var(--surface)] p-12 text-center">
              <p className="font-serif-display text-xl text-[var(--text)]">Could not load catalog</p>
              <p className="mt-2 text-sm text-[var(--muted)]">Check your connection and retry.</p>
              <Button variant="outline" size="sm" className="mt-5" onClick={() => refetch()}>
                Retry
              </Button>
            </div>
          ) : isLoading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : data && data.items.length === 0 ? (
            <div className="border border-[var(--border)] bg-[var(--surface)] p-14 text-center">
              <p className="font-serif-display text-2xl text-[var(--text)]">No matching pieces found</p>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Adjust your search or broaden your price and category filters.
              </p>
              <Button variant="outline" size="sm" className="mt-6" onClick={resetFilters}>
                Reset Filters
              </Button>
            </div>
          ) : (
            <>
              <div
                className={
                  viewMode === 'list'
                    ? 'flex flex-col gap-5'
                    : 'grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3'
                }
              >
                {data?.items.map((product) => (
                  <ProductCard key={product.id} product={product} view={viewMode} />
                ))}
              </div>

              {data && data.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => updateParam('page', page - 1)}
                  >
                    Previous
                  </Button>
                  <span className="px-4 text-xs text-[var(--muted)]">
                    Page {data.page} of {data.totalPages}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={page >= data.totalPages}
                    onClick={() => updateParam('page', page + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <div className="fixed inset-0 bg-black/75" onClick={() => setMobileFiltersOpen(false)} />
          <aside className="fixed inset-y-0 left-0 w-80 max-w-[85vw] overflow-y-auto border-r border-[var(--border)] bg-[var(--surface)] p-6">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4 mb-6">
              <h2 className="font-serif-display text-lg">Refine Archive</h2>
              <button type="button" onClick={() => setMobileFiltersOpen(false)} aria-label="Close filters">
                <X className="h-5 w-5 text-[var(--muted)]" />
              </button>
            </div>
            {FilterPanel}
          </aside>
        </div>
      )}
    </div>
  );
}
