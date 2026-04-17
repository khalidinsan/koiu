import { useState } from "react";
import { formatPrice } from "@/lib/utils";
import { Edit2, Trash2, Check, X } from "lucide-react";

interface RecipeIngredient {
  id: number;
  quantity: number;
  notes: string | null;
  cost: number;
  ingredient: {
    id: number;
    name: string;
    unit: string;
    cost_per_unit: number;
    current_stock: number;
  } | null;
}

interface RecipeIngredientsTableProps {
  ingredients: RecipeIngredient[];
  onUpdate: (id: number, quantity: number, notes: string) => Promise<void>;
  onDelete: (id: number) => void;
}

export default function RecipeIngredientsTable({
  ingredients,
  onUpdate,
  onDelete,
}: RecipeIngredientsTableProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editQty, setEditQty] = useState(0);
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const startEdit = (item: RecipeIngredient) => {
    setEditingId(item.id);
    setEditQty(item.quantity);
    setEditNotes(item.notes ?? "");
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const saveEdit = async () => {
    if (editingId === null) return;
    setSaving(true);
    await onUpdate(editingId, editQty, editNotes);
    setSaving(false);
    setEditingId(null);
  };

  if (ingredients.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400 text-sm">
        Belum ada bahan. Tambahkan bahan di bawah.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="border-b border-gray-100 text-xs text-gray-500">
          <tr>
            <th className="text-left px-4 py-3 font-medium">Ingredient</th>
            <th className="text-right px-4 py-3 font-medium">Quantity</th>
            <th className="text-right px-4 py-3 font-medium">Unit Cost</th>
            <th className="text-right px-4 py-3 font-medium">Total Cost</th>
            <th className="text-left px-4 py-3 font-medium">Notes</th>
            <th className="text-right px-4 py-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {ingredients.map((item) => {
            const isEditing = editingId === item.id;
            const unit = item.ingredient?.unit ?? "";
            const costPerUnit = Number(item.ingredient?.cost_per_unit) || 0;
            const displayCost = isEditing ? editQty * costPerUnit : item.cost;

            return (
              <tr
                key={item.id}
                className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors"
              >
                <td className="px-4 py-3 font-medium">
                  {item.ingredient?.name ?? "Unknown"}
                  <span className="text-xs text-gray-400 ml-1">({unit})</span>
                </td>
                <td className="px-4 py-3 text-right">
                  {isEditing ? (
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={editQty}
                      onChange={(e) => setEditQty(parseFloat(e.target.value) || 0)}
                      className="w-20 text-right border border-gray-300 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  ) : (
                    <>
                      {item.quantity} <span className="text-gray-400">{unit}</span>
                    </>
                  )}
                </td>
                <td className="px-4 py-3 text-right text-gray-500">
                  {formatPrice(costPerUnit)}/{unit}
                </td>
                <td className="px-4 py-3 text-right font-medium">
                  {formatPrice(displayCost)}
                </td>
                <td className="px-4 py-3 text-gray-500">
                  {isEditing ? (
                    <textarea
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      rows={1}
                      className="w-full border border-gray-300 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  ) : (
                    <span className="text-xs">{item.notes || "—"}</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    {isEditing ? (
                      <>
                        <button
                          onClick={saveEdit}
                          disabled={saving}
                          className="p-1.5 rounded-lg text-green-500 hover:bg-green-50 transition-colors disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => startEdit(item)}
                          className="p-1.5 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDelete(item.id)}
                          className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
