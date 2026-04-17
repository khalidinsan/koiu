import { useState, useEffect } from "react";
import type { Ingredient } from "@/types";
import { X } from "lucide-react";
import { formatPrice } from "@/lib/utils";

interface Category {
  id: number;
  name: string;
}

interface IngredientFormModalProps {
  ingredient?: Ingredient | null;
  categories: Category[];
  onClose: () => void;
  onSuccess: () => void;
}

const UNITS = ["ml", "g", "kg", "L", "pcs", "tbsp", "tsp", "cup", "sachet", "pack"];

export default function IngredientFormModal({
  ingredient,
  categories,
  onClose,
  onSuccess,
}: IngredientFormModalProps) {
  const isEdit = !!ingredient;

  const [name, setName] = useState(ingredient?.name ?? "");
  const [description, setDescription] = useState(ingredient?.description ?? "");
  const [unit, setUnit] = useState(ingredient?.unit ?? "g");
  const [costPerUnit, setCostPerUnit] = useState(Number(ingredient?.cost_per_unit) || 0);
  const [supplier, setSupplier] = useState(ingredient?.supplier ?? "");
  const [minimumStock, setMinimumStock] = useState(ingredient?.minimum_stock ?? 0);
  const [currentStock, setCurrentStock] = useState(Number(ingredient?.current_stock) || 0);
  const [isActive, setIsActive] = useState(ingredient?.is_active ?? true);
  const [categoryId, setCategoryId] = useState<number | null>(ingredient?.category_id ?? null);

  const [autoCalc, setAutoCalc] = useState(false);
  const [packageSize, setPackageSize] = useState(Number(ingredient?.package_size) || 0);
  const [packagePrice, setPackagePrice] = useState(Number(ingredient?.package_price) || 0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Auto-enable if pre-existing pkg data
  useEffect(() => {
    if (ingredient?.package_size && ingredient?.package_price) {
      setAutoCalc(true);
    }
  }, [ingredient]);

  // Auto-calculate cost_per_unit
  useEffect(() => {
    if (autoCalc && packageSize > 0 && packagePrice > 0) {
      setCostPerUnit(Math.round((packagePrice / packageSize) * 100) / 100);
    }
  }, [autoCalc, packageSize, packagePrice]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !unit.trim()) {
      setError("Nama dan unit wajib diisi");
      return;
    }

    setLoading(true);
    setError("");

    const payload = {
      ...(isEdit ? { id: ingredient!.id } : {}),
      name,
      description,
      unit,
      costPerUnit,
      supplier,
      minimumStock,
      currentStock,
      isActive,
      categoryId,
      packageSize: autoCalc ? packageSize : null,
      packagePrice: autoCalc ? packagePrice : null,
    };

    try {
      const res = await fetch("/api/admin/ingredients", {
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
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
          <h2 className="font-semibold">{isEdit ? "Edit Ingredient" : "Add Ingredient"}</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4 flex-1">
          {error && (
            <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-gray-600 mb-1">Name *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Unit *</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Category</label>
              <select
                value={categoryId ?? ""}
                onChange={(e) => setCategoryId(Number(e.target.value) || null)}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">—</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Auto calculate toggle */}
          <div className="bg-gray-50 rounded-xl p-3 space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={autoCalc}
                onChange={(e) => setAutoCalc(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-blue-500 focus:ring-blue-500"
              />
              <span className="text-xs font-medium text-gray-600">Auto Calculate from Package</span>
            </label>

            {autoCalc && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-gray-500 mb-0.5">Package Size ({unit})</label>
                  <input
                    type="number"
                    step="0.01"
                    value={packageSize || ""}
                    onChange={(e) => setPackageSize(parseFloat(e.target.value) || 0)}
                    className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-0.5">Package Price</label>
                  <input
                    type="number"
                    value={packagePrice || ""}
                    onChange={(e) => setPackagePrice(parseFloat(e.target.value) || 0)}
                    className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Cost per Unit {autoCalc && <span className="text-gray-400">(auto)</span>}
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  value={costPerUnit || ""}
                  onChange={(e) => setCostPerUnit(parseFloat(e.target.value) || 0)}
                  disabled={autoCalc}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50"
                />
                {costPerUnit > 0 && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    {formatPrice(costPerUnit)}
                  </span>
                )}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Supplier</label>
              <input
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Current Stock</label>
              <input
                type="number"
                step="0.01"
                value={currentStock || ""}
                onChange={(e) => setCurrentStock(parseFloat(e.target.value) || 0)}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Minimum Stock</label>
              <input
                type="number"
                value={minimumStock || ""}
                onChange={(e) => setMinimumStock(parseInt(e.target.value) || 0)}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded border-gray-300 text-green-500 focus:ring-green-500"
            />
            <span className="text-sm">Active</span>
          </label>
        </form>

        <div className="px-5 py-4 border-t border-gray-100 flex gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 rounded-xl border border-gray-200 text-sm hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60 transition-colors"
          >
            {loading ? "Saving..." : isEdit ? "Save" : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}
