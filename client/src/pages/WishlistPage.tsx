import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useWishlist } from '../hooks/useStoreData';
import { ProductCard } from '../components/product/ProductCard';
import { Button } from '../components/ui/Button';
import { SeoHead } from '../components/ui/SeoHead';

export default function WishlistPage() {
  const user = useAuthStore((s) => s.user);
  const { data: wishlist, isLoading } = useWishlist();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <SeoHead title="Saved Wishlist" />
      <div className="border-b border-[var(--border)] pb-6 mb-10">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Curated Favorites</p>
        <h1 className="mt-2 font-serif-display text-3xl sm:text-4xl">Your Wishlist</h1>
      </div>

      {!user ? (
        <div className="border border-[var(--border)] bg-[var(--surface)] p-16 text-center">
          <Heart className="mx-auto h-10 w-10 text-[var(--accent)] mb-4" />
          <h2 className="font-serif-display text-2xl">Sign in to access your saved pieces</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">Your wishlist syncs securely across devices.</p>
          <Link to="/login?redirect=/wishlist" className="mt-6 inline-block">
            <Button>Sign In</Button>
          </Link>
        </div>
      ) : isLoading ? (
        <p className="text-sm text-[var(--muted)]">Loading wishlist...</p>
      ) : !wishlist || wishlist.items.length === 0 ? (
        <div className="border border-[var(--border)] bg-[var(--surface)] p-16 text-center">
          <Heart className="mx-auto h-10 w-10 text-[var(--muted)]/50 mb-4" />
          <h2 className="font-serif-display text-2xl">No saved items yet</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">Tap the heart on any piece to build your private shortlist.</p>
          <Link to="/shop" className="mt-6 inline-block">
            <Button variant="outline">Explore Collection</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {wishlist.items.map((item) => (
            <ProductCard key={item.id} product={item.product} />
          ))}
        </div>
      )}
    </div>
  );
}
