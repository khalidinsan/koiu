import { useState, useEffect } from "react";
import { X, Plus, Trash2 } from "lucide-react";
import type { Ingredient } from "@/types";

interface FormItem {
  ingredientId: number | null;
  ingredientName: string;
  quantity: number;
  packageSize: number | null;
  unitPrice: number;
}

interface PurchaseFormModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function PurchaseFormModal({ onClose, onSuccess }: PurchaseFormModalProps) {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [supplierName, setSupplierName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<FormItem[]>([
    { ingredientId: null, ingredientName: "", quantity: 1, packageSize: null, unitPrice: 0 },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/ingredients")
      .then((r) => r.json())
      .then((d) => setIngredients(d.ingredients ?? []))
      .catch(() => {});
  }, []);

  const handleIngredientChange = (index: number, ingredientId: number) => {
    const ing = ingredients.find((i) => i.id === ingredientId);
    if (!ing) return;
    setItems((prev) =>
      prev.map((item, i) =>
        i !== index
          ? item
          : {
              ...item,
              ingredientId: ing.id,
              ingredientName: ing.name,
              packageSize: ing.package_size ? Number(ing.package_size) : null,
              unitPrice: ing.package_price ? Number(ing.package_price) : 0,
            }
      )
    );
  };

  const updateItem = (index: number, field: keyof FormItem, value: number) => {
    setItems((prev) =>
      prev.map((item, i) => (i !== index ? item : { ...item, [field]: value }))
    );
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { ingredientId: null, ingredientName: "", quantity: 1, packageSize: null, unitPrice: 0 },
    ]);
  };

  const removeItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const totalAmount = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  const handleSubmit = async () => {
    const validItems = items.filter((i) => i.ingredientId && i.unitPrice > 0);
    if (validItems.length === 0) {
      setError("Minimal 1 item dengan bahan dan harga valid");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplierName: supplierName || null,
          paymentMethod,
          notes: notes || null,
          items: validItems,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || `HTTP ${res.status}`);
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
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
          <h2 className="font-semibold">Tambah Pembelian</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 flex-1 space-y-4">
          {error && (
            <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-xl">
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs text-gray-500 mb-1 block">Supplier</label>
              <input
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="Opsional"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="w-32">
              <label className="text-xs text-gray-500 mb-1 block">Pembayaran</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="cash">Cash</option>
                <option value="transfer">Transfer</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Catatan</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Opsional"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs text-gray-500 uppercase tracking-wider">Items</label>
              <button
                onClick={addItem}
                className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Tambah
              </button>
            </div>

            {items.map((item, i) => (
              <div key={i} className="border border-gray-200 rounded-xl p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <select
                    value={item.ingredientId || ""}
                    onChange={(e) =>
                      handleIngredientChange(i, parseInt(e.target.value))
                    }
                    className="flex-1 border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">Pilih bahan...</option>
                    {ingredients.map((ing) => (
                      <option key={ing.id} value={ing.id}>
                        {ing.name} ({ing.unit})
                      </option>
                    ))}
                  </select>
                  {items.length > 1 && (
                    <button
                      onClick={() => removeItem(i)}
                      className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="text-[10px] text-gray-400">Jumlah (pkg)</label>
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(i, "quantity", parseInt(e.target.value) || 1)
                      }
                      className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="text-[10px] text-gray-400">Harga/pkg (Rp)</label>
                    <input
                      type="number"
                      min={0}
                      value={item.unitPrice}
                      onChange={(e) =>
                        updateItem(i, "unitPrice", parseInt(e.target.value) || 0)
                      }
                      className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="w-24">
                    <label className="text-[10px] text-gray-400">Subtotal</label>
                    <div className="px-2.5 py-1.5 text-sm text-gray-600 bg-gray-50 rounded-lg">
                      {(item.unitPrice * item.quantity).toLocaleString("id-ID")}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
            <span className="text-sm text-gray-500">Total</span>
            <span className="text-lg font-semibold">
              Rp {totalAmount.toLocaleString("id-ID")}
            </span>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-gray-100 flex gap-2 flex-shrink-0">
          <button
            onClick={onClose}
            className="flex-1 py-2 rounded-xl border border-gray-200 text-sm hover:bg-gray-50 transition-colors"
          >
            Batal
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {loading ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </div>
    </div>
  );
}
