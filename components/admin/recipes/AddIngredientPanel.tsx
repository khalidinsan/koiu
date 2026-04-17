import { useState, useEffect, useCallback } from "react";
import { Plus, X } from "lucide-react";
import { formatPrice } from "@/lib/utils";

interface IngredientOption {
  id: number;
  name: string;
  unit: string;
  cost_per_unit: number;
  current_stock: number;
}

interface AddIngredientPanelProps {
  recipeId: number;
  onSuccess: () => void;
}

export default function AddIngredientPanel({
  recipeId,
  onSuccess,
}: AddIngredientPanelProps) {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<IngredientOption[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(0);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchIngredients = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/ingredients");
      if (!res.ok) return;
      const data = await res.json();
      setOptions(
        (data.ingredients ?? []).map((i: IngredientOption) => ({
          id: i.id,
          name: i.name,
          unit: i.unit,
          cost_per_unit: Number(i.cost_per_unit) || 0,
          current_stock: Number(i.current_stock) || 0,
        }))
      );
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    if (open) fetchIngredients();
  }, [open, fetchIngredients]);

  const selected = options.find((o) => o.id === selectedId);
  const costPreview = selected ? quantity * selected.cost_per_unit : 0;

  const handleAdd = async () => {
    if (!selectedId || !quantity) {
      setError("Bahan harus dipilih dan qty > 0");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/recipe-ingredients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipeId,
          ingredientId: selectedId,
          quantity,
          notes: notes.trim() || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Failed to add");
        return;
      }

      // Reset
      setSelectedId(null);
      setQuantity(0);
      setNotes("");
      setOpen(false);
      onSuccess();
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 text-xs text-blue-600 hover:bg-blue-50 px-3 py-2 rounded-xl transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        Add Ingredient
      </button>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-blue-200 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-blue-600 uppercase tracking-wide">
          Add Ingredient
        </h3>
        <button
          onClick={() => setOpen(false)}
          className="p-1 hover:bg-gray-100 rounded-lg"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {error && (
        <p className="text-xs text-red-600 bg-red-50 px-2 py-1.5 rounded-lg">{error}</p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <label className="block text-xs font-medium text-gray-600 mb-1">Ingredient</label>
          <select
            value={selectedId ?? ""}
            onChange={(e) => setSelectedId(Number(e.target.value) || null)}
            className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">-- Select Ingredient --</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} ({o.unit})
              </option>
            ))}
          </select>
        </div>

        {selected && (
          <div className="col-span-2 bg-blue-50 rounded-xl px-3 py-2 text-xs text-blue-700 space-y-0.5">
            <p>Unit: {selected.unit}</p>
            <p>Cost/unit: {formatPrice(selected.cost_per_unit)}</p>
            <p>Stock: {selected.current_stock} {selected.unit}</p>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Quantity</label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={quantity || ""}
            onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
            className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-end">
          <div className="bg-gray-50 rounded-xl px-3 py-2 w-full">
            <span className="text-xs text-gray-500">Cost: </span>
            <span className="text-sm font-medium">{formatPrice(costPreview)}</span>
          </div>
        </div>

        <div className="col-span-2">
          <label className="block text-xs font-medium text-gray-600 mb-1">Notes (optional)</label>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setOpen(false)}
          className="flex-1 py-2 rounded-xl border border-gray-200 text-xs hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleAdd}
          disabled={loading || !selectedId || !quantity}
          className="flex-1 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {loading ? "Adding..." : "Add"}
        </button>
      </div>
    </div>
  );
}
