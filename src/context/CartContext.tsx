import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { apiRequest } from '../services/api';
import type { CartData, CartItem, CartItemVariant, Product } from '../types/store';
import { calculateOrderTotals, getVariantPrice, roundMoney } from '../utils/pricing';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const GUEST_CART_KEY = 'tb_guest_cart';

const EMPTY_CART: CartData = {
  items: [],
  totals: { subtotal: 0, tax: 0, shippingFee: 0, totalAmount: 0 },
  itemCount: 0,
};

function readGuestCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items: CartItem[]): void {
  try {
    if (items.length === 0) {
      localStorage.removeItem(GUEST_CART_KEY);
    } else {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
    }
  } catch {
    // Ignore storage errors
  }
}

function buildGuestCartData(items: CartItem[]): CartData {
  const normalized = items.map((item) => ({
    ...item,
    lineTotal: roundMoney(item.unitPrice * item.quantity),
  }));
  return {
    items: normalized,
    totals: calculateOrderTotals(normalized),
    itemCount: normalized.reduce((sum, item) => sum + item.quantity, 0),
  };
}

interface CartContextValue {
  cart: CartData;
  loading: boolean;
  addItem: (
    product: Product,
    variant?: Partial<CartItemVariant>,
    quantity?: number
  ) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState<CartData>(() =>
    buildGuestCartData(readGuestCart())
  );
  const [loading, setLoading] = useState(false);
  const syncedUserRef = useRef<string | null>(null);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(buildGuestCartData(readGuestCart()));
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest<{ success: boolean; cart: CartData }>('/cart');
      setCart(data.cart);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load cart';
      showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, showToast]);

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated || !user) {
      syncedUserRef.current = null;
      setCart(buildGuestCartData(readGuestCart()));
      return;
    }

    // Sync guest cart items upon login once per session user change
    const runSyncAndLoad = async () => {
      const guestItems = readGuestCart();
      setLoading(true);
      try {
        if (guestItems.length > 0 && syncedUserRef.current !== user._id) {
          const payload = guestItems.map((item) => ({
            productId: item.productId,
            name: item.name,
            variant: item.variant,
            quantity: item.quantity,
          }));
          const data = await apiRequest<{
            success: boolean;
            cart: CartData;
            skipped?: string[];
          }>('/cart/sync', {
            method: 'POST',
            body: JSON.stringify({ items: payload }),
          });
          writeGuestCart([]);
          setCart(data.cart);
          syncedUserRef.current = user._id;
          showToast('Saved guest bag items synced to your account.', 'info');
        } else {
          syncedUserRef.current = user._id;
          const data = await apiRequest<{ success: boolean; cart: CartData }>('/cart');
          setCart(data.cart);
        }
      } catch {
        setCart(EMPTY_CART);
      } finally {
        setLoading(false);
      }
    };

    void runSyncAndLoad();
  }, [authLoading, isAuthenticated, user, showToast]);

  const addItem = useCallback(
    async (
      product: Product,
      variant: Partial<CartItemVariant> = {},
      quantity = 1
    ) => {
      if (product.stock < 1) {
        showToast(`"${product.name}" is out of stock.`, 'error');
        return;
      }

      const resolvedVariant: CartItemVariant = {
        grindType:
          variant.grindType || product.variants?.grindTypes?.[0] || 'Whole Bean',
        bagSize: variant.bagSize || product.variants?.bagSizes?.[0] || '250g',
      };

      if (!isAuthenticated) {
        const guestItems = readGuestCart();
        const existingIndex = guestItems.findIndex(
          (item) =>
            item.productId === product._id &&
            item.variant.grindType === resolvedVariant.grindType &&
            item.variant.bagSize === resolvedVariant.bagSize
        );
        const unitPrice = getVariantPrice(product.price, resolvedVariant.bagSize);

        if (existingIndex >= 0) {
          const nextQty = guestItems[existingIndex].quantity + quantity;
          if (nextQty > product.stock) {
            showToast(
              `Only ${product.stock} unit(s) of "${product.name}" available.`,
              'error'
            );
            return;
          }
          guestItems[existingIndex] = {
            ...guestItems[existingIndex],
            quantity: nextQty,
            unitPrice,
            stock: product.stock,
            lineTotal: roundMoney(unitPrice * nextQty),
          };
        } else {
          if (quantity > product.stock) {
            showToast(
              `Only ${product.stock} unit(s) of "${product.name}" available.`,
              'error'
            );
            return;
          }
          guestItems.push({
            _id: `${product._id}-${resolvedVariant.grindType}-${resolvedVariant.bagSize}`,
            productId: product._id,
            name: product.name,
            slug: product.slug,
            image: product.images?.[0] || '/images/products/espresso-blend.jpg',
            roastLevel: product.roastLevel,
            origin: product.origin,
            stock: product.stock,
            variant: resolvedVariant,
            quantity,
            unitPrice,
            lineTotal: roundMoney(unitPrice * quantity),
          });
        }

        writeGuestCart(guestItems);
        setCart(buildGuestCartData(guestItems));
        showToast(`Added "${product.name}" to bag.`, 'success');
        return;
      }

      const data = await apiRequest<{
        success: boolean;
        message: string;
        cart: CartData;
      }>('/cart/items', {
        method: 'POST',
        body: JSON.stringify({
          productId: product._id,
          variant: resolvedVariant,
          quantity,
        }),
      });
      setCart(data.cart);
      showToast(data.message || `Added "${product.name}" to bag.`, 'success');
    },
    [isAuthenticated, showToast]
  );

  const updateQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      if (!isAuthenticated) {
        const guestItems = readGuestCart();
        const target = guestItems.find((item) => item._id === itemId);
        if (!target) return;

        if (quantity <= 0) {
          const next = guestItems.filter((item) => item._id !== itemId);
          writeGuestCart(next);
          setCart(buildGuestCartData(next));
          showToast('Item removed from bag.', 'info');
          return;
        }

        if (quantity > target.stock) {
          showToast(`Only ${target.stock} available in stock.`, 'error');
          return;
        }

        const next = guestItems.map((item) =>
          item._id === itemId
            ? {
                ...item,
                quantity,
                lineTotal: roundMoney(item.unitPrice * quantity),
              }
            : item
        );
        writeGuestCart(next);
        setCart(buildGuestCartData(next));
        return;
      }

      const data = await apiRequest<{
        success: boolean;
        message: string;
        cart: CartData;
      }>(`/cart/items/${itemId}`, {
        method: 'PUT',
        body: JSON.stringify({ quantity }),
      });
      setCart(data.cart);
      if (quantity <= 0) {
        showToast('Item removed from bag.', 'info');
      }
    },
    [isAuthenticated, showToast]
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      if (!isAuthenticated) {
        const next = readGuestCart().filter((item) => item._id !== itemId);
        writeGuestCart(next);
        setCart(buildGuestCartData(next));
        showToast('Item removed from bag.', 'info');
        return;
      }

      const data = await apiRequest<{
        success: boolean;
        message: string;
        cart: CartData;
      }>(`/cart/items/${itemId}`, {
        method: 'DELETE',
      });
      setCart(data.cart);
      showToast('Item removed from bag.', 'info');
    },
    [isAuthenticated, showToast]
  );

  const clearCart = useCallback(async () => {
    if (!isAuthenticated) {
      writeGuestCart([]);
      setCart(EMPTY_CART);
      return;
    }

    const data = await apiRequest<{ success: boolean; cart: CartData }>('/cart', {
      method: 'DELETE',
    });
    setCart(data.cart);
  }, [isAuthenticated]);

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      loading,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      refreshCart,
    }),
    [cart, loading, addItem, updateQuantity, removeItem, clearCart, refreshCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
