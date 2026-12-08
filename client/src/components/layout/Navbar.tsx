import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  Sun,
  Moon,
  ChevronDown,
  ShieldCheck,
  LogOut
} from 'lucide-react';
import { categoriesApi, productsApi } from '../../api/endpoints';
import { useAuthStore } from '../../store/useAuthStore';
import { useUiStore } from '../../store/useUiStore';
import { formatINR, useCart, useWishlist } from '../../hooks/useStoreData';

export function Navbar() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { openCart, mobileNavOpen, toggleMobileNav, theme, toggleTheme, addToast } = useUiStore();

  const { data: cart } = useCart();
  const { data: wishlist } = useWishlist();
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list(),
    staleTime: 120_000
  });

  const [megaOpen, setMegaOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedTerm, setDebouncedTerm] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedTerm(searchTerm.trim()), 220);
    return () => clearTimeout(t);
  }, [searchTerm]);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [searchOpen]);

  const { data: suggestions = [] } = useQuery({
    queryKey: ['search-suggestions', debouncedTerm],
    queryFn: () => productsApi.suggestions(debouncedTerm),
    enabled: debouncedTerm.length >= 2
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setSearchOpen(false);
    navigate(`/shop?search=${encodeURIComponent(searchTerm.trim())}`);
  };

  const handleLogout = async () => {
    await logout();
    addToast('Signed out of LUXE Store', 'info');
    navigate('/');
  };

  const cartCount = cart?.itemCount ?? 0;
  const wishlistCount = wishlist?.items.length ?? 0;

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile toggle + Wordmark */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Open navigation menu"
            onClick={() => toggleMobileNav(true)}
            className="p-2 text-[var(--muted)] hover:text-[var(--accent)] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link
            to="/"
            className="font-serif-display text-2xl font-bold tracking-[0.26em] text-[var(--accent)]"
          >
            LUXE
          </Link>
        </div>

        {/* Center: Desktop Nav + Mega Menu */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-8">
          <NavLink
            to="/shop"
            className={({ isActive }) =>
              `text-xs uppercase tracking-[0.16em] transition-colors ${
                isActive ? 'text-[var(--accent)]' : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`
            }
          >
            Shop All
          </NavLink>

          <div
            className="relative"
            onMouseEnter={() => setMegaOpen(true)}
            onMouseLeave={() => setMegaOpen(false)}
          >
            <button
              type="button"
              onClick={() => setMegaOpen((v) => !v)}
              aria-expanded={megaOpen}
              className="flex items-center gap-1 py-5 text-xs uppercase tracking-[0.16em] text-[var(--muted)] hover:text-[var(--text)] transition-colors"
            >
              Collections
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${megaOpen ? 'rotate-180' : ''}`} />
            </button>

            {megaOpen && (
              <div className="absolute left-1/2 top-full w-[640px] -translate-x-1/2 border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl">
                <div className="grid grid-cols-3 gap-5">
                  <div className="col-span-2 grid grid-cols-2 gap-3">
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                        onClick={() => setMegaOpen(false)}
                        className="group flex items-center gap-3 border border-transparent p-2 hover:border-[var(--border)] hover:bg-[var(--card)] transition-colors"
                      >
                        {cat.imageUrl && (
                          <img
                            src={cat.imageUrl}
                            alt={cat.name}
                            className="h-12 w-12 object-cover bg-[var(--card-elevated)]"
                            loading="lazy"
                          />
                        )}
                        <div>
                          <div className="text-xs font-medium text-[var(--text)] group-hover:text-[var(--accent)]">
                            {cat.name}
                          </div>
                          <div className="text-[11px] text-[var(--muted)]">{cat.productCount} pieces</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                  <div className="border-l border-[var(--border)] pl-5 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--accent)]">Curated Edits</p>
                      <ul className="mt-3 space-y-2.5 text-xs text-[var(--muted)]">
                        <li>
                          <Link
                            to="/shop?badge=NEW"
                            onClick={() => setMegaOpen(false)}
                            className="hover:text-[var(--accent)]"
                          >
                            New Season Arrivals
                          </Link>
                        </li>
                        <li>
                          <Link
                            to="/shop?badge=SALE"
                            onClick={() => setMegaOpen(false)}
                            className="hover:text-[var(--accent)]"
                          >
                            Private Sale Archive
                          </Link>
                        </li>
                        <li>
                          <Link
                            to="/shop?badge=LIMITED"
                            onClick={() => setMegaOpen(false)}
                            className="hover:text-[var(--accent)]"
                          >
                            Limited Atelier Editions
                          </Link>
                        </li>
                      </ul>
                    </div>
                    <Link
                      to="/shop"
                      onClick={() => setMegaOpen(false)}
                      className="mt-4 inline-block text-[11px] uppercase tracking-[0.14em] text-[var(--accent)] underline underline-offset-4"
                    >
                      Explore Complete Catalog
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          <NavLink
            to="/shop?badge=NEW"
            className="text-xs uppercase tracking-[0.16em] text-[var(--muted)] hover:text-[var(--text)] transition-colors"
          >
            New Arrivals
          </NavLink>

          <NavLink
            to="/shop?badge=SALE"
            className="text-xs uppercase tracking-[0.16em] text-[var(--muted)] hover:text-[var(--accent)] transition-colors"
          >
            Sale
          </NavLink>

          {user?.role === 'ADMIN' && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] transition-colors ${
                  isActive ? 'text-[var(--accent)]' : 'text-[var(--accent)]/80 hover:text-[var(--accent)]'
                }`
              }
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </NavLink>
          )}
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            aria-label="Search catalog"
            onClick={() => setSearchOpen((v) => !v)}
            className="p-2 text-[var(--muted)] hover:text-[var(--accent)] transition-colors"
          >
            <Search className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
          </button>

          <button
            type="button"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            onClick={toggleTheme}
            className="p-2 text-[var(--muted)] hover:text-[var(--accent)] transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative p-2 text-[var(--muted)] hover:text-[var(--accent)] transition-colors"
          >
            <Heart className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
            {wishlistCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-[#0a0a08]">
                {wishlistCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            aria-label="Open shopping bag"
            onClick={openCart}
            className="relative p-2 text-[var(--muted)] hover:text-[var(--accent)] transition-colors"
          >
            <ShoppingBag className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
            {cartCount > 0 && (
              <span
                data-testid="cart-badge"
                className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-[#0a0a08]"
              >
                {cartCount}
              </span>
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-1">
              <Link
                to="/account"
                aria-label="My account"
                className="flex items-center gap-2 border border-[var(--border)] px-2.5 py-1.5 text-xs text-[var(--text)] hover:border-[var(--accent)] transition-colors"
              >
                <User className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span className="hidden sm:inline max-w-[90px] truncate">{user.firstName}</span>
              </Link>
              <button
                type="button"
                aria-label="Sign out"
                onClick={handleLogout}
                className="hidden sm:inline-flex p-2 text-[var(--muted)] hover:text-[var(--danger)] transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="border border-[var(--border)] px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Expandable Live Search Bar */}
      {searchOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center gap-3">
              <Search className="h-4 w-4 text-[var(--muted)]" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search watches, cashmere, vetiver, AUREL, MAISON..."
                className="w-full bg-transparent py-1.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
              />
              <button
                type="button"
                aria-label="Close search"
                onClick={() => setSearchOpen(false)}
                className="text-[var(--muted)] hover:text-[var(--text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </form>

            {suggestions.length > 0 && (
              <div className="mt-3 divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--card)]">
                {suggestions.map((item) => (
                  <Link
                    key={item.id}
                    to={`/product/${item.slug}`}
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchTerm('');
                    }}
                    className="flex items-center justify-between px-3 py-2.5 hover:bg-[var(--card-elevated)] transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-10 w-10 object-cover bg-[var(--surface)]"
                        />
                      )}
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--accent)]">{item.brand}</p>
                        <p className="text-sm text-[var(--text)]">{item.name}</p>
                      </div>
                    </div>
                    <span className="font-serif-display text-sm text-[var(--accent)]">
                      {formatINR(item.price)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <div className="fixed inset-0 bg-black/75" onClick={() => toggleMobileNav(false)} />
          <aside className="fixed inset-y-0 left-0 w-80 max-w-[85vw] bg-[var(--surface)] border-r border-[var(--border)] p-6 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
                <span className="font-serif-display text-xl font-bold tracking-[0.25em] text-[var(--accent)]">
                  LUXE
                </span>
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => toggleMobileNav(false)}
                  className="p-1 text-[var(--muted)] hover:text-[var(--text)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-6 flex flex-col gap-4">
                <Link
                  to="/"
                  onClick={() => toggleMobileNav(false)}
                  className="text-sm uppercase tracking-[0.15em] text-[var(--text)]"
                >
                  Home
                </Link>
                <Link
                  to="/shop"
                  onClick={() => toggleMobileNav(false)}
                  className="text-sm uppercase tracking-[0.15em] text-[var(--text)]"
                >
                  Shop All
                </Link>
                <Link
                  to="/shop?badge=NEW"
                  onClick={() => toggleMobileNav(false)}
                  className="text-sm uppercase tracking-[0.15em] text-[var(--text)]"
                >
                  New Arrivals
                </Link>
                <Link
                  to="/shop?badge=SALE"
                  onClick={() => toggleMobileNav(false)}
                  className="text-sm uppercase tracking-[0.15em] text-[var(--accent)]"
                >
                  Sale Archive
                </Link>
                <div className="pt-3 border-t border-[var(--border)]">
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--muted)] mb-3">Categories</p>
                  <div className="space-y-2.5">
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                        onClick={() => toggleMobileNav(false)}
                        className="flex items-center justify-between text-sm text-[var(--muted)] hover:text-[var(--accent)]"
                      >
                        <span>{cat.name}</span>
                        <span className="text-xs">{cat.productCount}</span>
                      </Link>
                    ))}
                  </div>
                </div>
                {user?.role === 'ADMIN' && (
                  <Link
                    to="/admin"
                    onClick={() => toggleMobileNav(false)}
                    className="pt-3 border-t border-[var(--border)] flex items-center gap-2 text-sm uppercase tracking-[0.15em] text-[var(--accent)]"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Admin Console
                  </Link>
                )}
              </div>
            </div>
            <div className="pt-6 border-t border-[var(--border)] flex flex-col gap-2">
              {user ? (
                <>
                  <Link
                    to="/account"
                    onClick={() => toggleMobileNav(false)}
                    className="text-xs uppercase tracking-[0.14em] text-[var(--text)] py-2"
                  >
                    Account ({user.firstName})
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      toggleMobileNav(false);
                      void handleLogout();
                    }}
                    className="text-left text-xs uppercase tracking-[0.14em] text-[var(--danger)] py-2"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={() => toggleMobileNav(false)}
                  className="text-center border border-[var(--accent)] py-2.5 text-xs uppercase tracking-[0.16em] text-[var(--accent)]"
                >
                  Sign In / Register
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
