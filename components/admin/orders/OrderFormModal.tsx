'use client';

import { useState, useEffect, useCallback } from "react";
import type { Order, OrderStatus, PaymentMethod } from "@/types";
import {
  X,
  Plus,
  Trash2,
  Minus,
  User,
  ClipboardList,
  ShoppingCart,
  Receipt,
  Banknote,
  CreditCard,
} from "lucide-react";
import { formatPrice } from "@/lib/utils";

interface CoffeeVariant {
  id: string;
  size: string;
  price: number;
  available: boolean | null;
  stock: number | null;
}

interface CoffeeOption {
  id: number;
  name: string;
  coffee_variants: CoffeeVariant[];
}

interface ItemRow {
  coffeeId: number | null;
  variantId: string;
  coffeeName: string;
  variantSize: string;
  price: number;
  quantity: number;
  itemNotes: string;
}

interface FeeRow {
  name: string;
  amount: number;
}

interface FormErrors {
  name?: string;
  phone?: string;
  items?: string;
}

const STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
];

const STATUS_STYLES: Record<OrderStatus, { inactive: string; active: string }> = {
  pending: {
    inactive: "bg-gray-100 text-gray-600",
    active: "bg-gray-600 text-white",
  },
  confirmed: {
    inactive: "bg-blue-100 text-blue-700",
    active: "bg-blue-600 text-white",
  },
  preparing: {
    inactive: "bg-orange-100 text-orange-700",
    active: "bg-orange-500 text-white",
  },
  ready: {
    inactive: "bg-teal-100 text-teal-700",
    active: "bg-teal-500 text-white",
  },
  completed: {
    inactive: "bg-green-100 text-green-700",
    active: "bg-green-600 text-white",
  },
  cancelled: {
    inactive: "bg-red-100 text-red-600",
    active: "bg-red-500 text-white",
  },
};

interface OrderFormModalProps {
  order?: Order | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function OrderFormModal({
  order,
  onClose,
  onSuccess,
}: OrderFormModalProps) {
  const isEdit = !!order;

  const [customerName, setCustomerName] = useState(order?.customer_name ?? "");
  const [customerPhone, setCustomerPhone] = useState(order?.customer_phone ?? "");
  const [customerNotes, setCustomerNotes] = useState(order?.customer_notes ?? "");
  const [status, setStatus] = useState<OrderStatus>(order?.status ?? "pending");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    order?.payment_method ?? "cash"
  );
  const [pickupTime, setPickupTime] = useState(
    order?.pickup_time
      ? new Date(order.pickup_time).toISOString().slice(0, 16)
      : ""
  );

  const [items, setItems] = useState<ItemRow[]>(() => {
    if (order?.order_items && order.order_items.length > 0) {
      return order.order_items.map((i) => ({
        coffeeId: i.coffee_id,
        variantId: i.variant_id ?? "",
        coffeeName: i.coffee_name,
        variantSize: i.variant_size,
        price: i.price,
        quantity: i.quantity,
        itemNotes: i.item_notes ?? "",
      }));
    }
    return [{ coffeeId: null, variantId: "", coffeeName: "", variantSize: "", price: 0, quantity: 1, itemNotes: "" }];
  });

  const [fees, setFees] = useState<FeeRow[]>(() => {
    if (order?.order_additional_fees && order.order_additional_fees.length > 0) {
      return order.order_additional_fees.map((f) => ({
        name: f.fee_name,
        amount: f.fee_amount,
      }));
    }
    return [];
  });

  const [coffees, setCoffees] = useState<CoffeeOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [expandedNoteIndices, setExpandedNoteIndices] = useState<Set<number>>(
    new Set()
  );

  const fetchProducts = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/products");
      if (!res.ok) return;
      const data = await res.json();
      setCoffees(data.coffees ?? []);
    } catch {
      // silently fail — user can still type
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const getVariants = (coffeeId: number | null): CoffeeVariant[] => {
    if (!coffeeId) return [];
    return coffees.find((c) => c.id === coffeeId)?.coffee_variants ?? [];
  };

  const updateItem = (index: number, field: keyof ItemRow, value: string | number | null) => {
    setItems((prev) => {
      const updated = [...prev];
      if (field === "coffeeId") {
        const coffee = coffees.find((c) => c.id === Number(value));
        const firstVariant = coffee?.coffee_variants?.[0];
        updated[index] = {
          ...updated[index],
          coffeeId: Number(value),
          coffeeName: coffee?.name ?? "",
          variantId: firstVariant?.id ?? "",
          variantSize: firstVariant?.size ?? "",
          price: firstVariant?.price ?? 0,
        };
      } else if (field === "variantId") {
        const variant = getVariants(updated[index].coffeeId).find(
          (v) => v.id === value
        );
        updated[index] = {
          ...updated[index],
          variantId: String(value),
          variantSize: variant?.size ?? "",
          price: variant?.price ?? 0,
        };
      } else {
        updated[index] = { ...updated[index], [field]: value };
      }
      return updated;
    });
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { coffeeId: null, variantId: "", coffeeName: "", variantSize: "", price: 0, quantity: 1, itemNotes: "" },
    ]);
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
    setExpandedNoteIndices((prev) => {
      const next = new Set(prev);
      next.delete(index);
      return next;
    });
  };

  const toggleNoteExpanded = (index: number) => {
    setExpandedNoteIndices((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const addFee = () => {
    setFees((prev) => [...prev, { name: "", amount: 0 }]);
  };

  const removeFee = (index: number) => {
    setFees((prev) => prev.filter((_, i) => i !== index));
  };

  const updateFee = (index: number, field: "name" | "amount", value: string | number) => {
    setFees((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const itemsTotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const feesTotal = fees.reduce((s, f) => s + (f.amount || 0), 0);
  const total = itemsTotal + feesTotal;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: FormErrors = {};
    if (!customerName.trim()) newErrors.name = "Nama wajib diisi";
    if (!customerPhone.trim()) newErrors.phone = "No. HP wajib diisi";
    if (items.length === 0 || items.some((i) => !i.variantId)) {
      newErrors.items = "Semua item harus pilih produk dan varian";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    setError("");
    setErrors({});

    const payload = {
      ...(isEdit ? { orderId: order!.id } : {}),
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerNotes: customerNotes.trim() || null,
      status,
      paymentMethod,
      pickupTime: pickupTime || null,
      items,
      fees: fees.filter((f) => f.name && f.amount > 0),
    };

    try {
      const res = await fetch("/api/admin/orders", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Failed");
        return;
      }

      onSuccess();
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              {isEdit ? `Edit Order #${order.order_number}` : "New Order"}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Fill in customer and item details
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="overflow-y-auto p-5 space-y-6 flex-1"
        >
          <fieldset disabled={loading} className="space-y-6">
            {error && (
              <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-xl">
                {error}
              </p>
            )}

            {/* ── Customer Info ─────────────── */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <User className="w-3.5 h-3.5 text-gray-400" />
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Customer
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (errors.name)
                        setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                    placeholder="e.g. Pak Arif"
                    className={`w-full border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${
                      errors.name
                        ? "border-red-400 ring-1 ring-red-300"
                        : "border-gray-300"
                    }`}
                  />
                  {errors.name && (
                    <p className="text-xs text-red-500 mt-1">{errors.name}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Phone <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => {
                      setCustomerPhone(e.target.value);
                      if (errors.phone)
                        setErrors((prev) => ({ ...prev, phone: undefined }));
                    }}
                    placeholder="e.g. 081234567890"
                    className={`w-full border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${
                      errors.phone
                        ? "border-red-400 ring-1 ring-red-300"
                        : "border-gray-300"
                    }`}
                  />
                  {errors.phone && (
                    <p className="text-xs text-red-500 mt-1">{errors.phone}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Optional delivery or special notes..."
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none transition-colors"
                />
              </div>
            </section>

            {/* ── Order Info ────────────────── */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-3.5 h-3.5 text-gray-400" />
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Order Info
                </h3>
              </div>

              {/* Status pills */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-2">
                  Status
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {STATUSES.map((s) => {
                    const style = STATUS_STYLES[s];
                    const isActive = status === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStatus(s)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                          isActive ? style.active : style.inactive
                        }`}
                      >
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Payment method toggle */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-2">
                  Payment
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cash")}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-sm font-medium transition-colors ${
                      paymentMethod === "cash"
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    <Banknote className="w-4 h-4" />
                    Cash
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("transfer")}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-sm font-medium transition-colors ${
                      paymentMethod === "transfer"
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    Transfer
                  </button>
                </div>
              </div>

              {/* Pickup time */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Pickup Time
                </label>
                <input
                  type="datetime-local"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                />
              </div>
            </section>

            {/* ── Items ──────────────────────── */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-3.5 h-3.5 text-gray-400" />
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Items
                </h3>
                <span className="ml-auto text-xs bg-gray-100 text-gray-600 rounded-full px-2 py-0.5 font-medium">
                  {items.length} {items.length === 1 ? "item" : "items"}
                </span>
              </div>

              {errors.items && (
                <p className="text-xs text-red-500">{errors.items}</p>
              )}

              {items.map((item, i) => (
                <div
                  key={i}
                  className="bg-white border border-gray-100 rounded-xl shadow-sm p-3 space-y-2.5"
                >
                  {/* Top row: badge + subtotal + delete */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs bg-gray-100 text-gray-500 rounded-full px-2.5 py-0.5 font-medium">
                      Item {i + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      {item.price > 0 && (
                        <span className="text-xs font-semibold text-gray-800">
                          {formatPrice(item.price * item.quantity)}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => removeItem(i)}
                        disabled={items.length === 1}
                        className="p-1 rounded-lg hover:bg-red-50 hover:text-red-500 text-gray-300 transition-colors disabled:opacity-20"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Product select */}
                  <select
                    value={item.coffeeId ?? ""}
                    onChange={(e) => updateItem(i, "coffeeId", e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-700"
                  >
                    <option value="">— Select product —</option>
                    {coffees.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>

                  {/* Variant chips */}
                  {item.coffeeId ? (
                    <div className="flex flex-wrap gap-2">
                      {getVariants(item.coffeeId).map((v) => {
                        const isSelected = item.variantId === v.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => updateItem(i, "variantId", v.id)}
                            className={`rounded-lg px-3 py-1.5 text-xs transition-colors ${
                              isSelected
                                ? "border-2 border-blue-500 bg-blue-50 text-blue-700 font-medium"
                                : "border border-gray-200 text-gray-600 hover:border-blue-400"
                            }`}
                          >
                            {v.size} · {formatPrice(v.price)}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-300 italic">
                      Select a product first
                    </p>
                  )}

                  {/* Qty stepper */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500 font-medium">Qty</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateItem(i, "quantity", Math.max(1, item.quantity - 1))
                      }
                      disabled={item.quantity <= 1}
                      className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-100 text-gray-600 disabled:opacity-30 transition-colors"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(i, "quantity", parseInt(e.target.value) || 1)
                      }
                      className="w-12 text-center border border-gray-200 rounded-lg py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => updateItem(i, "quantity", item.quantity + 1)}
                      className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-100 text-gray-600 transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Note toggle */}
                  {!expandedNoteIndices.has(i) ? (
                    <button
                      type="button"
                      onClick={() => toggleNoteExpanded(i)}
                      className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      + Add note
                    </button>
                  ) : (
                    <input
                      autoFocus
                      placeholder="Item note..."
                      value={item.itemNotes}
                      onChange={(e) => updateItem(i, "itemNotes", e.target.value)}
                      className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  )}
                </div>
              ))}

              {/* Add Item — dashed card */}
              <button
                type="button"
                onClick={addItem}
                className="w-full border-2 border-dashed border-gray-200 rounded-xl py-3 text-xs text-gray-400 hover:border-blue-400 hover:text-blue-500 flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Item
              </button>
            </section>

            {/* ── Additional Fees ────────────── */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-3.5 h-3.5 text-gray-400" />
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Additional Fees
                </h3>
              </div>

              {fees.map((fee, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <input
                    placeholder="Fee name"
                    value={fee.name}
                    onChange={(e) => updateFee(i, "name", e.target.value)}
                    className="flex-1 border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 pointer-events-none select-none">
                      Rp
                    </span>
                    <input
                      type="number"
                      placeholder="0"
                      value={fee.amount || ""}
                      onChange={(e) =>
                        updateFee(i, "amount", parseInt(e.target.value) || 0)
                      }
                      className="w-32 border border-gray-300 rounded-xl pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFee(i)}
                    className="p-2 rounded-xl hover:bg-red-50 hover:text-red-500 text-gray-300 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {/* Add Fee — dashed card */}
              <button
                type="button"
                onClick={addFee}
                className="w-full border-2 border-dashed border-gray-200 rounded-xl py-2 text-xs text-gray-400 hover:border-blue-400 hover:text-blue-500 flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-3 h-3" />
                Add Fee
              </button>
            </section>

            {/* ── Order Summary ─────────────── */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 space-y-1.5">
              <div className="flex justify-between items-center text-sm text-gray-600">
                <span>Items subtotal</span>
                <span>{formatPrice(itemsTotal)}</span>
              </div>
              {fees.length > 0 && (
                <div className="flex justify-between items-center text-sm text-gray-600">
                  <span>Additional fees</span>
                  <span>{formatPrice(feesTotal)}</span>
                </div>
              )}
              <div className="border-t border-blue-100 pt-1.5 flex justify-between items-center">
                <span className="text-base font-bold text-blue-700">Total</span>
                <span className="text-base font-bold text-blue-700">
                  {formatPrice(total)}
                </span>
              </div>
            </div>
          </fieldset>
        </form>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-100 flex gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex-1 py-2 rounded-xl border border-gray-200 text-sm hover:bg-gray-50 transition-colors disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60 transition-colors"
          >
            {loading ? "Saving..." : isEdit ? "Save Changes" : "Create Order"}
          </button>
        </div>
      </div>
    </div>
  );
}
