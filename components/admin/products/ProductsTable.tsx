import type { Coffee } from "@/types";
import { formatPrice } from "@/lib/utils";
import { Eye, EyeOff, Edit2, Trash2, ChefHat } from "lucide-react";
import Image from "next/image";

interface ProductsTableProps {
  coffees: Coffee[];
  onEdit: (coffee: Coffee) => void;
  onDelete: (coffee: Coffee) => void;
  onToggleAvailability: (variantId: string, available: boolean) => void;
  onRecipe: (variantId: string) => void;
}

function getMarginColor(margin: number) {
  if (margin >= 60) return "text-green-600";
  if (margin >= 40) return "text-blue-600";
  if (margin >= 20) return "text-yellow-600";
  if (margin > 0) return "text-orange-600";
  return "text-red-600";
}

function getMarginBadge(margin: number) {
  if (margin >= 60) return { label: "Excellent", cls: "bg-green-100 text-green-700" };
  if (margin >= 40) return { label: "Good", cls: "bg-blue-100 text-blue-700" };
  if (margin >= 20) return { label: "Average", cls: "bg-yellow-100 text-yellow-700" };
  if (margin > 0) return { label: "Poor", cls: "bg-orange-100 text-orange-700" };
  return { label: "Loss", cls: "bg-red-100 text-red-700" };
}

export default function ProductsTable({
  coffees,
  onEdit,
  onDelete,
  onToggleAvailability,
  onRecipe,
}: ProductsTableProps) {
  if (coffees.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center text-gray-400 text-sm">
        No products found
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {coffees.map((coffee) => {
        const allAvailable = coffee.coffee_variants?.every((v) => v.available);
        const noneAvailable = coffee.coffee_variants?.every((v) => !v.available);

        return (
          <div
            key={coffee.id}
            className="bg-white rounded-2xl border border-gray-100 overflow-hidden"
          >
            {/* Product header */}
            <div className="flex items-start gap-3 p-4 border-b border-gray-50">
              {coffee.image && (
                <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 bg-gray-100">
                  <Image
                    src={coffee.image}
                    alt={coffee.name}
                    width={56}
                    height={56}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-sm truncate">{coffee.name}</h3>
                  {coffee.best_seller && (
                    <span className="px-1.5 py-0.5 bg-yellow-100 text-yellow-700 text-[10px] font-medium rounded-full">
                      Best Seller
                    </span>
                  )}
                  {coffee.category && (
                    <span className="px-1.5 py-0.5 bg-blue-50 text-blue-600 text-[10px] font-medium rounded-full">
                      {coffee.category}
                    </span>
                  )}
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-medium rounded-full ${
                      noneAvailable
                        ? "bg-red-50 text-red-600"
                        : allAvailable
                        ? "bg-green-50 text-green-600"
                        : "bg-yellow-50 text-yellow-600"
                    }`}
                  >
                    {noneAvailable ? "Unavailable" : allAvailable ? "Available" : "Partial"}
                  </span>
                </div>
                {coffee.description && (
                  <p className="text-xs text-gray-400 mt-0.5 truncate">
                    {coffee.description}
                  </p>
                )}
              </div>
              <div className="flex gap-1 flex-shrink-0">
                <button
                  onClick={() => onEdit(coffee)}
                  title="Edit"
                  className="p-1.5 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onDelete(coffee)}
                  title="Delete"
                  className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Variants */}
            <div className="divide-y divide-gray-50">
              {(coffee.coffee_variants ?? []).map((variant) => {
                const costPrice = Number(variant.cost_price) || 0;
                const profit = Number(variant.profit_amount) || 0;
                const margin = Number(variant.profit_percentage) || 0;
                const marginBadge = getMarginBadge(margin);

                return (
                  <div
                    key={variant.id}
                    className="flex items-center gap-3 px-4 py-2.5 text-xs"
                  >
                    <button
                      onClick={() => onToggleAvailability(variant.id, !variant.available)}
                      title={variant.available ? "Mark unavailable" : "Mark available"}
                      className={`p-1 rounded-lg transition-colors ${
                        variant.available
                          ? "text-green-500 hover:bg-green-50"
                          : "text-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      {variant.available ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <span className="font-medium w-16">{variant.size}</span>
                    <span className="text-gray-700 w-20">{formatPrice(variant.price)}</span>

                    <div className="flex-1 flex items-center gap-2 text-[11px]">
                      <span className="text-gray-400">
                        HPP: {formatPrice(costPrice)}
                      </span>
                      <span className={getMarginColor(margin)}>
                        Profit: {formatPrice(profit)}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full ${marginBadge.cls}`}
                      >
                        {margin.toFixed(0)}% — {marginBadge.label}
                      </span>
                    </div>

                    <button
                      onClick={() => onRecipe(variant.id)}
                      title="Manage Recipe"
                      className="p-1 rounded-lg text-purple-400 hover:bg-purple-50 hover:text-purple-600 transition-colors"
                    >
                      <ChefHat className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
