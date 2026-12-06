import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  addToCart as addToCartApi,
  clearCart as clearCartApi,
  fetchCart as fetchCartApi,
  removeCartItem as removeCartItemApi,
  updateCartItem as updateCartItemApi,
} from '../api/cart';
import { useAuth } from './AuthContext';

const EMPTY_CART = { id: null, items: [], total: 0 };

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    }
    setLoading(true);
    try {
      const data = await fetchCartApi();
      setCart(data);
      return data;
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      refreshCart().catch(() => {
        // Error handling is surfaced on explicit cart actions
      });
    } else {
      setCart(EMPTY_CART);
    }
  }, [isAuthenticated, refreshCart]);

  const addItem = useCallback(async (productId, quantity = 1) => {
    const updatedCart = await addToCartApi(productId, quantity);
    setCart(updatedCart);
    return updatedCart;
  }, []);

  const updateItem = useCallback(async (itemId, quantity) => {
    const updatedCart = await updateCartItemApi(itemId, quantity);
    setCart(updatedCart);
    return updatedCart;
  }, []);

  const removeItem = useCallback(async (itemId) => {
    const updatedCart = await removeCartItemApi(itemId);
    setCart(updatedCart);
    return updatedCart;
  }, []);

  const clearAll = useCallback(async () => {
    await clearCartApi();
    setCart((prev) => ({ id: prev?.id || null, items: [], total: 0 }));
  }, []);

  const resetCartLocal = useCallback(() => {
    setCart(EMPTY_CART);
  }, []);

  const itemCount = useMemo(() => {
    return (cart?.items || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  }, [cart]);

  const value = {
    cart,
    itemCount,
    loading,
    refreshCart,
    addItem,
    updateItem,
    removeItem,
    clearAll,
    resetCartLocal,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}

