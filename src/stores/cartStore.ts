import { create } from 'zustand';
import type { Product } from '@/db/schema';

export interface CartItem {
  productId: string;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  availableStock: number;
}

interface CartState {
  items: CartItem[];
  customerId: string | null;
  customerName: string;
  discountType: 'amount' | 'percent';
  discountValue: number;
  addProduct: (product: Product) => void;
  incrementItem: (productId: string) => void;
  decrementItem: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  setCustomer: (id: string | null, name: string) => void;
  setDiscount: (type: 'amount' | 'percent', value: number) => void;
  clear: () => void;
  subtotal: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  customerId: null,
  customerName: 'Walk-in',
  discountType: 'amount',
  discountValue: 0,

  addProduct: (product) =>
    set((state) => {
      const existing = state.items.find((i) => i.productId === product.id);
      if (existing) {
        return {
          items: state.items.map((i) =>
            i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i,
          ),
        };
      }
      return {
        items: [
          ...state.items,
          {
            productId: product.id,
            productName: product.name,
            unit: product.unit,
            quantity: 1,
            unitPrice: product.sellingPrice,
            costPrice: product.costPrice,
            availableStock: product.stockQuantity,
          },
        ],
      };
    }),

  incrementItem: (productId) =>
    set((state) => ({
      items: state.items.map((i) =>
        i.productId === productId ? { ...i, quantity: i.quantity + 1 } : i,
      ),
    })),

  decrementItem: (productId) =>
    set((state) => ({
      items: state.items
        .map((i) => (i.productId === productId ? { ...i, quantity: i.quantity - 1 } : i))
        .filter((i) => i.quantity > 0),
    })),

  setQuantity: (productId, quantity) =>
    set((state) => ({
      items:
        quantity <= 0
          ? state.items.filter((i) => i.productId !== productId)
          : state.items.map((i) => (i.productId === productId ? { ...i, quantity } : i)),
    })),

  removeItem: (productId) =>
    set((state) => ({ items: state.items.filter((i) => i.productId !== productId) })),

  setCustomer: (id, name) => set({ customerId: id, customerName: name }),

  setDiscount: (type, value) => set({ discountType: type, discountValue: value }),

  clear: () =>
    set({ items: [], customerId: null, customerName: 'Walk-in', discountType: 'amount', discountValue: 0 }),

  subtotal: () => get().items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
}));
