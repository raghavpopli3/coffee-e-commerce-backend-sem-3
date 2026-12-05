import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { apiRequest } from '../services/api';
import type { Product } from '../types/store';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

interface WishlistContextValue {
  items: Product[];
  loading: boolean;
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string) => Promise<boolean>;
  removeFromWishlist: (productId: string) => Promise<void>;
  refreshWishlist: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  const refreshWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setItems([]);
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest<{ success: boolean; items: Product[] }>('/wishlist');
      setItems(data.items || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!authLoading) {
      void refreshWishlist();
    }
  }, [authLoading, refreshWishlist]);

  const wishlistIdSet = useMemo(
    () => new Set(items.map((item) => item._id)),
    [items]
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlistIdSet.has(productId),
    [wishlistIdSet]
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!isAuthenticated) {
        showToast('Please sign in to save items to your wishlist.', 'info');
        return false;
      }
      const data = await apiRequest<{
        success: boolean;
        added: boolean;
        message: string;
        items: Product[];
      }>('/wishlist/toggle', {
        method: 'POST',
        body: JSON.stringify({ productId }),
      });
      setItems(data.items || []);
      showToast(data.message, data.added ? 'success' : 'info');
      return data.added;
    },
    [isAuthenticated, showToast]
  );

  const removeFromWishlist = useCallback(
    async (productId: string) => {
      const data = await apiRequest<{
        success: boolean;
        message: string;
        items: Product[];
      }>(`/wishlist/${productId}`, {
        method: 'DELETE',
      });
      setItems(data.items || []);
      showToast(data.message || 'Removed from wishlist.', 'info');
    },
    [showToast]
  );

  const value = useMemo<WishlistContextValue>(
    () => ({
      items,
      loading,
      isWishlisted,
      toggleWishlist,
      removeFromWishlist,
      refreshWishlist,
    }),
    [items, loading, isWishlisted, toggleWishlist, removeFromWishlist, refreshWishlist]
  );

  return (
    <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within WishlistProvider');
  }
  return ctx;
}
