import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cartApi, wishlistApi } from '../api/endpoints';
import { useAuthStore } from '../store/useAuthStore';
import { useUiStore } from '../store/useUiStore';

export function useCart() {
  return useQuery({
    queryKey: ['cart'],
    queryFn: () => cartApi.get(),
    staleTime: 15_000
  });
}

export function useCartMutations() {
  const qc = useQueryClient();
  const addToast = useUiStore((s) => s.addToast);

  const addItem = useMutation({
    mutationFn: ({ variantId, quantity = 1 }: { variantId: string; quantity?: number; label?: string }) =>
      cartApi.addItem(variantId, quantity),
    onSuccess: (data, vars) => {
      qc.setQueryData(['cart'], data);
      addToast(vars.label ? `${vars.label} added to bag` : 'Added to bag', 'success');
    },
    onError: (err: Error) => addToast(err.message, 'error')
  });

  const updateItem = useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: string; quantity: number }) =>
      cartApi.updateItem(itemId, quantity),
    onSuccess: (data) => qc.setQueryData(['cart'], data),
    onError: (err: Error) => addToast(err.message, 'error')
  });

  const removeItem = useMutation({
    mutationFn: (itemId: string) => cartApi.removeItem(itemId),
    onSuccess: (data) => {
      qc.setQueryData(['cart'], data);
      addToast('Removed from bag', 'info');
    },
    onError: (err: Error) => addToast(err.message, 'error')
  });

  const clearCart = useMutation({
    mutationFn: () => cartApi.clear(),
    onSuccess: (data) => qc.setQueryData(['cart'], data)
  });

  return { addItem, updateItem, removeItem, clearCart };
}

export function useWishlist() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['wishlist', user?.id],
    queryFn: () => wishlistApi.get(),
    enabled: Boolean(user),
    staleTime: 30_000
  });
}

export function useWishlistMutations() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const addToast = useUiStore((s) => s.addToast);

  const toggle = useMutation({
    mutationFn: async ({ productId, isSaved }: { productId: string; isSaved: boolean; name?: string }) => {
      if (!user) {
        throw new Error('Sign in to save items to your wishlist');
      }
      return isSaved ? wishlistApi.remove(productId) : wishlistApi.add(productId);
    },
    onSuccess: (data, vars) => {
      qc.setQueryData(['wishlist', user?.id], data);
      addToast(
        vars.isSaved
          ? `${vars.name || 'Item'} removed from wishlist`
          : `${vars.name || 'Item'} saved to wishlist`,
        vars.isSaved ? 'info' : 'success'
      );
    },
    onError: (err: Error) => addToast(err.message, 'info')
  });

  return { toggle };
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}
