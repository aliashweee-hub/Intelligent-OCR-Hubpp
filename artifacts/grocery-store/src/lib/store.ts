import { create } from 'zustand';
import { Product } from '@workspace/api-client-react';

export interface CartItem {
  product: Product;
  quantity: number;
  discount: number;
}

interface CartStore {
  items: CartItem[];
  addItem: (product: Product) => void;
  removeItem: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  updateDiscount: (productId: number, discount: number) => void;
  clearCart: () => void;
  getTotal: () => number;
  getSubtotal: () => number;
}

export const useCart = create<CartStore>((set, get) => ({
  items: [],
  addItem: (product) => set((state) => {
    const existing = state.items.find(i => i.product.id === product.id);
    if (existing) {
      return {
        items: state.items.map(i => 
          i.product.id === product.id 
            ? { ...i, quantity: i.quantity + 1 }
            : i
        )
      };
    }
    return { items: [...state.items, { product, quantity: 1, discount: 0 }] };
  }),
  removeItem: (productId) => set((state) => ({
    items: state.items.filter(i => i.product.id !== productId)
  })),
  updateQuantity: (productId, quantity) => set((state) => ({
    items: state.items.map(i => 
      i.product.id === productId ? { ...i, quantity: Math.max(1, quantity) } : i
    )
  })),
  updateDiscount: (productId, discount) => set((state) => ({
    items: state.items.map(i => 
      i.product.id === productId ? { ...i, discount: Math.max(0, discount) } : i
    )
  })),
  clearCart: () => set({ items: [] }),
  getSubtotal: () => {
    return get().items.reduce((total, item) => total + (item.product.sellPrice * item.quantity), 0);
  },
  getTotal: () => {
    return get().items.reduce((total, item) => {
      const lineTotal = (item.product.sellPrice * item.quantity) - item.discount;
      return total + Math.max(0, lineTotal);
    }, 0);
  }
}));
