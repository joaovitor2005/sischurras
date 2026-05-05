import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { multiplyCents, addCents } from "@/lib/money";
import type { CartItem, CartState } from "@/types";
import { OrderType } from "@prisma/client";

interface PDVStore extends CartState {
  addItem: (product: { id: string; nome: string; precoCentavos: number }) => void;
  addItemWithOptions: (product: { id: string; nome: string; precoCentavos: number }, quantity: number, observation?: string) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  updateItemObservation: (productId: string, observation: string) => void;
  setOrderType: (type: OrderType) => void;
  setTableNumber: (table: number | undefined) => void;
  setClient: (clientId: string | undefined, clientName: string | undefined) => void;
  setDeliveryFee: (cents: number) => void;
  setGeneralObservation: (obs: string) => void;
  clearCart: () => void;
  totalItemsCents: () => number;
  totalCents: () => number;
  itemCount: () => number;
}

const initialState: CartState = {
  items: [],
  orderType: OrderType.BALCAO,
  tableNumber: undefined,
  clientId: undefined,
  clientName: undefined,
  deliveryFeeCents: 0,
  generalObservation: "",
};

export const usePDVStore = create<PDVStore>()(
  devtools(
    (set, get) => ({
      ...initialState,

      addItem(product) {
        set((state) => {
          const existing = state.items.find((i) => i.productId === product.id);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.productId === product.id
                  ? {
                      ...i,
                      quantity: i.quantity + 1,
                      subtotalCents: multiplyCents(i.unitPriceCents, i.quantity + 1),
                    }
                  : i
              ),
            };
          }
          const newItem: CartItem = {
            productId: product.id,
            productName: product.nome,
            quantity: 1,
            unitPriceCents: product.precoCentavos,
            subtotalCents: product.precoCentavos,
          };
          return { items: [...state.items, newItem] };
        });
      },

      addItemWithOptions(product, quantity, observation) {
        set((state) => {
          const existing = state.items.find((i) => i.productId === product.id);
          if (existing) {
            const newQty = existing.quantity + quantity;
            return {
              items: state.items.map((i) =>
                i.productId === product.id
                  ? {
                      ...i,
                      quantity: newQty,
                      subtotalCents: multiplyCents(i.unitPriceCents, newQty),
                      observation: observation ?? i.observation,
                    }
                  : i
              ),
            };
          }
          const newItem: CartItem = {
            productId: product.id,
            productName: product.nome,
            quantity,
            unitPriceCents: product.precoCentavos,
            subtotalCents: multiplyCents(product.precoCentavos, quantity),
            observation,
          };
          return { items: [...state.items, newItem] };
        });
      },

      removeItem(productId) {
        set((state) => ({ items: state.items.filter((i) => i.productId !== productId) }));
      },

      updateQuantity(productId, quantity) {
        if (quantity <= 0) {
          get().removeItem(productId);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.productId === productId
              ? { ...i, quantity, subtotalCents: multiplyCents(i.unitPriceCents, quantity) }
              : i
          ),
        }));
      },

      updateItemObservation(productId, observation) {
        set((state) => ({
          items: state.items.map((i) =>
            i.productId === productId ? { ...i, observation } : i
          ),
        }));
      },

      setOrderType(type) {
        set({ orderType: type, tableNumber: undefined, clientId: undefined, clientName: undefined, deliveryFeeCents: 0 });
      },

      setTableNumber(table) {
        set({ tableNumber: table });
      },

      setClient(clientId, clientName) {
        set({ clientId, clientName });
      },

      setDeliveryFee(cents) {
        set({ deliveryFeeCents: cents });
      },

      setGeneralObservation(obs) {
        set({ generalObservation: obs });
      },

      clearCart() {
        set(initialState);
      },

      totalItemsCents() {
        return addCents(...get().items.map((i) => i.subtotalCents));
      },

      totalCents() {
        return get().totalItemsCents() + get().deliveryFeeCents;
      },

      itemCount() {
        return get().items.reduce((acc, i) => acc + i.quantity, 0);
      },
    }),
    { name: "sischurras-pdv" }
  )
);
