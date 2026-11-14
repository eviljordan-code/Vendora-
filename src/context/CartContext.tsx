import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { CartItem, ValidateCartResponse } from '../types';

const CART_STORAGE_KEY = 'markethub_guest_cart_v1';

interface CartContextType {
  items: CartItem[];
  itemCount: number;
  addItem: (productId: string, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  clearSellerItems: (sellerId: string, itemProductIds: string[]) => void;
  validationData: ValidateCartResponse | null;
  isValidating: boolean;
  validateCartWithServer: (customerInfo?: {
    name?: string;
    phone?: string;
    address?: string;
    city?: string;
    note?: string;
  }) => Promise<ValidateCartResponse>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const stored = localStorage.getItem(CART_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [validationData, setValidationData] = useState<ValidateCartResponse | null>(null);
  const [isValidating, setIsValidating] = useState(false);

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage quota or disabled
    }
  }, [items]);

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const addItem = (productId: string, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.productId === productId);
      if (existing) {
        return prev.map((item) =>
          item.productId === productId ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [...prev, { productId, quantity }];
    });
  };

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, quantity } : item))
    );
  };

  const clearCart = () => {
    setItems([]);
    setValidationData(null);
  };

  const clearSellerItems = (_sellerId: string, itemProductIds: string[]) => {
    const idSet = new Set(itemProductIds);
    setItems((prev) => prev.filter((item) => !idSet.has(item.productId)));
  };

  const validateCartWithServer = async (customerInfo?: {
    name?: string;
    phone?: string;
    address?: string;
    city?: string;
    note?: string;
  }): Promise<ValidateCartResponse> => {
    if (items.length === 0) {
      const emptyResult: ValidateCartResponse = {
        isValid: true,
        sellerGroups: [],
        totalAmount: 0,
        totalItems: 0,
        warnings: [],
      };
      setValidationData(emptyResult);
      return emptyResult;
    }

    setIsValidating(true);
    try {
      const result = await api.validateCart(items, customerInfo);
      setValidationData(result);
      return result;
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        clearSellerItems,
        validationData,
        isValidating,
        validateCartWithServer,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
