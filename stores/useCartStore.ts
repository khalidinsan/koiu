"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { CartItem } from "@/types";

interface CartStore {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">, notes?: string) => void;
  removeItem: (coffeeId: number, variantId: string, itemNotes: string) => void;
  updateQuantity: (
    coffeeId: number,
    variantId: string,
    itemNotes: string,
    quantity: number
  ) => void;
  updateItemNotes: (
    coffeeId: number,
    variantId: string,
    oldNotes: string,
    newNotes: string
  ) => void;
  clearCart: () => void;
  getItemQuantity: (coffeeId: number, variantId: string, itemNotes: string) => number;
  getTotalItems: () => number;
  getTotalPrice: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item, notes = "") => {
        set((state) => {
          const existing = state.items.find(
            (i) =>
              i.coffeeId === item.coffeeId &&
              i.variantId === item.variantId &&
              i.itemNotes === notes
          );
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.coffeeId === item.coffeeId &&
                i.variantId === item.variantId &&
                i.itemNotes === notes
                  ? { ...i, quantity: i.quantity + 1 }
                  : i
              ),
            };
          }
          return {
            items: [...state.items, { ...item, quantity: 1, itemNotes: notes }],
          };
        });
      },

      removeItem: (coffeeId, variantId, itemNotes) => {
        set((state) => ({
          items: state.items.filter(
            (i) =>
              !(
                i.coffeeId === coffeeId &&
                i.variantId === variantId &&
                i.itemNotes === itemNotes
              )
          ),
        }));
      },

      updateQuantity: (coffeeId, variantId, itemNotes, quantity) => {
        if (quantity <= 0) {
          get().removeItem(coffeeId, variantId, itemNotes);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.coffeeId === coffeeId &&
            i.variantId === variantId &&
            i.itemNotes === itemNotes
              ? { ...i, quantity }
              : i
          ),
        }));
      },

      updateItemNotes: (coffeeId, variantId, oldNotes, newNotes) => {
        set((state) => ({
          items: state.items.map((i) =>
            i.coffeeId === coffeeId &&
            i.variantId === variantId &&
            i.itemNotes === oldNotes
              ? { ...i, itemNotes: newNotes }
              : i
          ),
        }));
      },

      clearCart: () => set({ items: [] }),

      getItemQuantity: (coffeeId, variantId, itemNotes) => {
        const item = get().items.find(
          (i) =>
            i.coffeeId === coffeeId &&
            i.variantId === variantId &&
            i.itemNotes === itemNotes
        );
        return item?.quantity ?? 0;
      },

      getTotalItems: () =>
        get().items.reduce((sum, item) => sum + item.quantity, 0),

      getTotalPrice: () =>
        get().items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    }),
    {
      name: "coffee-cart",
    }
  )
);
