"use client";

import { create } from "zustand";
import { OrderStatus } from "@/types";

interface AdminStore {
  // Orders filter & pagination
  orderStatusFilter: OrderStatus | "all";
  orderSearch: string;
  orderPage: number;

  // Modal state
  activeModal:
    | "orderDetail"
    | "orderCreate"
    | "orderEdit"
    | "orderStatus"
    | "orderReceipt"
    | "orderParse"
    | "itemRecipe"
    | null;
  selectedOrderId: string | null;
  selectedVariantId: string | null;

  // Actions
  setOrderStatusFilter: (status: OrderStatus | "all") => void;
  setOrderSearch: (search: string) => void;
  setOrderPage: (page: number) => void;
  openModal: (
    modal: AdminStore["activeModal"],
    orderId?: string,
    variantId?: string
  ) => void;
  closeModal: () => void;
}

export const useAdminStore = create<AdminStore>((set) => ({
  orderStatusFilter: "all",
  orderSearch: "",
  orderPage: 1,

  activeModal: null,
  selectedOrderId: null,
  selectedVariantId: null,

  setOrderStatusFilter: (status) =>
    set({ orderStatusFilter: status, orderPage: 1 }),

  setOrderSearch: (search) => set({ orderSearch: search, orderPage: 1 }),

  setOrderPage: (page) => set({ orderPage: page }),

  openModal: (modal, orderId, variantId) =>
    set({
      activeModal: modal,
      selectedOrderId: orderId ?? null,
      selectedVariantId: variantId ?? null,
    }),

  closeModal: () =>
    set({
      activeModal: null,
      selectedOrderId: null,
      selectedVariantId: null,
    }),
}));
