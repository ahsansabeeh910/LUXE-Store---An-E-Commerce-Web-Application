import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { newsletterApi } from '../../api/endpoints';
import { useUiStore } from '../../store/useUiStore';

export function Footer() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const addToast = useUiStore((s) => s.addToast);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      await newsletterApi.subscribe(email.trim());
      addToast('Subscribed to the LUXE Private Dispatch', 'success');
      setEmail('');
    } catch (err) {
      addToast((err as Error).message || 'Could not subscribe', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)] mt-24">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="font-serif-display text-2xl font-bold tracking-[0.26em] text-[var(--accent)]">
              LUXE
            </Link>
            <p className="text-sm leading-relaxed text-[var(--muted)] max-w-sm">
              Curated horology, Italian tailoring, artisanal parfumerie, and botanical rituals crafted for enduring
              ownership.
            </p>
            <p className="text-xs text-[var(--muted)]">Complimentary insured shipping across India on orders ₹500+.</p>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[var(--text)]">
              Collections
            </h3>
            <ul className="space-y-2.5 text-sm text-[var(--muted)]">
              <li><Link to="/shop?category=accessories" className="hover:text-[var(--accent)]">Accessories</Link></li>
              <li><Link to="/shop?category=apparel" className="hover:text-[var(--accent)]">Apparel</Link></li>
              <li><Link to="/shop?category=fragrance" className="hover:text-[var(--accent)]">Fragrance</Link></li>
              <li><Link to="/shop?category=footwear" className="hover:text-[var(--accent)]">Footwear</Link></li>
              <li><Link to="/shop?category=wellness" className="hover:text-[var(--accent)]">Wellness</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[var(--text)]">
              Client Care
            </h3>
            <ul className="space-y-2.5 text-sm text-[var(--muted)]">
              <li><Link to="/account" className="hover:text-[var(--accent)]">My Account</Link></li>
              <li><Link to="/wishlist" className="hover:text-[var(--accent)]">Saved Wishlist</Link></li>
              <li><Link to="/cart" className="hover:text-[var(--accent)]">Shopping Bag</Link></li>
              <li><Link to="/shop?badge=SALE" className="hover:text-[var(--accent)]">Private Sale</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[var(--text)]">
              Private Dispatch
            </h3>
            <p className="text-sm text-[var(--muted)]">
              Receive early access to numbered atelier releases, seasonal previews, and private client privileges.
            </p>
            <form onSubmit={handleSubscribe} className="flex border border-[var(--border)] bg-[var(--bg)]">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Newsletter email address"
                className="flex-1 bg-transparent px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                aria-label="Subscribe to newsletter"
                className="bg-[var(--accent)] px-4 text-[#0a0a08] hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-[var(--border)] pt-8 text-xs text-[var(--muted)] sm:flex-row">
          <p>© {new Date().getFullYear()} LUXE Store. Crafted by Sabeeh Ahsan.</p>
          <div className="flex items-center gap-6">
            <span>Razorpay Secured</span>
            <span>18% GST Compliant</span>
            <span>MIT Licensed</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
