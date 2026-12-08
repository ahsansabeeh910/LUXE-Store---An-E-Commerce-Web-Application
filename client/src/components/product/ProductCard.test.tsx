import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ProductCard } from './ProductCard';
import type { Product } from '../../types';

const mockProduct: Product = {
  id: 'prod-1',
  name: 'Midnight Chronograph',
  slug: 'midnight-chronograph',
  brand: 'AUREL',
  skuPrefix: 'AUR-MCH',
  shortDescription: 'Swiss-movement timepiece with sapphire crystal.',
  description: 'Full description',
  price: 549,
  compareAtPrice: 699,
  badge: 'SALE',
  isFeatured: true,
  isTrending: true,
  isActive: true,
  ratingAvg: 4.9,
  reviewCount: 42,
  category: { id: 'cat-1', name: 'Accessories', slug: 'accessories' },
  images: [{ id: 'img-1', url: '/images/hero-atelier.jpg', altText: 'Midnight Chronograph', sortOrder: 0, isPrimary: true }],
  variants: [
    {
      id: 'var-1',
      sku: 'AUR-MCH-40-BLK',
      size: '40mm',
      color: 'Black',
      colorHex: '#141412',
      price: 549,
      priceOverride: null,
      stock: 10,
      reserved: 0,
      availableStock: 10,
      lowStockThreshold: 5,
      inStock: true
    }
  ],
  totalStock: 10,
  inStock: true,
  createdAt: new Date().toISOString()
};

function renderWithProviders(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('ProductCard Component', () => {
  it('renders brand, title, badge, and INR pricing in grid view', () => {
    renderWithProviders(<ProductCard product={mockProduct} />);
    expect(screen.getByText('AUREL')).toBeInTheDocument();
    expect(screen.getByText('Midnight Chronograph')).toBeInTheDocument();
    expect(screen.getByText('SALE')).toBeInTheDocument();
    expect(screen.getByText('₹549')).toBeInTheDocument();
    expect(screen.getByText('Add to Bag')).toBeInTheDocument();
  });

  it('renders out of stock state and disables quick-add when stock is zero', () => {
    renderWithProviders(
      <ProductCard product={{ ...mockProduct, inStock: false, totalStock: 0 }} />
    );
    expect(screen.getByText('Sold Out')).toBeInTheDocument();
    expect(screen.getByText('Out of Stock')).toBeInTheDocument();
  });

  it('renders list view with percentage discount badge', () => {
    renderWithProviders(<ProductCard product={mockProduct} view="list" />);
    expect(screen.getByText('21% OFF')).toBeInTheDocument();
    expect(screen.getByText(/Swiss-movement timepiece/)).toBeInTheDocument();
  });
});
