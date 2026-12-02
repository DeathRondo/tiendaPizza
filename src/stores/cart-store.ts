import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import {
  addCartItem,
  updateCartItemQuantity,
  type CartItem,
  type NewCartItem,
} from "@/lib/cart";

export const CART_STORAGE_KEY = "tienda-pizza:carrito";

type CartState = {
  items: CartItem[];
  /** Si el panel lateral del carrito está abierto (no se guarda). */
  isOpen: boolean;
  addItem: (item: NewCartItem) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clear: () => void;
  openCart: () => void;
  closeCart: () => void;
};

/**
 * Carrito global, guardado en localStorage para que sobreviva a recargas.
 *
 * `skipHydration` evita diferencias entre el HTML del servidor (carrito vacío)
 * y el navegador: el carrito guardado se carga después del primer render
 * (ver `<CartHydrator />`).
 */
export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,
      addItem: (item) => set((state) => ({ items: addCartItem(state.items, item) })),
      updateQuantity: (key, quantity) =>
        set((state) => ({ items: updateCartItemQuantity(state.items, key, quantity) })),
      removeItem: (key) =>
        set((state) => ({ items: state.items.filter((item) => item.key !== key) })),
      clear: () => set({ items: [] }),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
    }),
    {
      name: CART_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      skipHydration: true,
    },
  ),
);

const subscribeToHydration = (onChange: () => void) =>
  useCartStore.persist.onFinishHydration(onChange);

/** `true` cuando el carrito guardado ya se cargó en el navegador. */
export function useCartHydrated() {
  return useSyncExternalStore(
    subscribeToHydration,
    () => useCartStore.persist.hasHydrated(),
    () => false,
  );
}
