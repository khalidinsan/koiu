import type { Ingredient } from "@/types";
import { formatPrice } from "@/lib/utils";
import { Edit2, Trash2 } from "lucide-react";

interface Category {
  id: number;
  name: string;
  color: string | null;
}

interface IngredientsTableProps {
  ingredients: (Ingredient & { ingredient_categories?: Category | null })[];
  onEdit: (ingredient: Ingredient) => void;
  onDelete: (ingredient: Ingredient) => void;
}

function StockIndicator({ current, minimum }: { current: number; minimum: number }) {
  const isLow = current > 0 && current <= minimum;
  const isOut = current <= 0;

  return (
    <span
      className={`text-xs ${
        isOut
          ? "text-red-600 font-medium"
          : isLow
          ? "text-yellow-600 font-medium"
          : "text-gray-700"
      }`}
    >
      {current}{" "}
      <span className="text-gray-400">/ min {minimum}</span>
    </span>
  );
}

export default function IngredientsTable({
  ingredients,
  onEdit,
  onDelete,
}: IngredientsTableProps) {
  if (ingredients.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400 text-sm">
        No ingredients found
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b border-gray-100 text-xs text-gray-500">
          <tr>
            <th className="text-left px-4 py-3 font-medium">Name</th>
            <th className="text-left px-4 py-3 font-medium">Category</th>
            <th className="text-right px-4 py-3 font-medium">Unit Price</th>
            <th className="text-right px-4 py-3 font-medium">Stock</th>
            <th className="text-left px-4 py-3 font-medium">Supplier</th>
            <th className="text-center px-4 py-3 font-medium">Status</th>
            <th className="text-right px-4 py-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {ingredients.map((ing) => {
            const cat = ing.ingredient_categories;
            const currentStock = Number(ing.current_stock) || 0;
            const minStock = ing.minimum_stock ?? 0;
            const costPerUnit = Number(ing.cost_per_unit) || 0;
            const hasPackage = ing.package_size && ing.package_price;

            return (
              <tr
                key={ing.id}
                className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors"
              >
                <td className="px-4 py-3">
                  <p className="font-medium">{ing.name}</p>
                  {ing.description && (
                    <p className="text-xs text-gray-400 truncate max-w-[200px]">
                      {ing.description}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3">
                  {cat ? (
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                      style={{
                        backgroundColor: `${cat.color}20` || "#6B728020",
                        color: cat.color || "#6B7280",
                      }}
                    >
                      {cat.name}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <p className="text-xs">{formatPrice(costPerUnit)}/{ing.unit}</p>
                  {hasPackage && (
                    <p className="text-[10px] text-gray-400">
                      Pkg: {Number(ing.package_size)} @ {formatPrice(Number(ing.package_price))}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <StockIndicator current={currentStock} minimum={minStock} />
                </td>
                <td className="px-4 py-3 text-xs text-gray-500">
                  {ing.supplier || "—"}
                </td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                      ing.is_active
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {ing.is_active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => onEdit(ing)}
                      className="p-1.5 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDelete(ing)}
                      className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
