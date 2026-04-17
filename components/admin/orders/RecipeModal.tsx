import { useState, useEffect, useCallback } from "react";
import { X, ChefHat } from "lucide-react";
import { formatPrice } from "@/lib/utils";

interface RecipeIngredient {
  name: string;
  quantity: number;
  unit: string;
  costPerUnit: number;
  totalCost: number;
}

interface RecipeData {
  variantId: string;
  name: string;
  price: number;
  costPrice: number;
  totalHPP: number;
  ingredients: RecipeIngredient[];
}

interface RecipeModalProps {
  variantId: string;
  itemName: string;
  onClose: () => void;
}

export default function RecipeModal({
  variantId,
  itemName,
  onClose,
}: RecipeModalProps) {
  const [data, setData] = useState<RecipeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchRecipe = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/variants/${variantId}`);
      if (!res.ok) {
        setError("Failed to load recipe");
        return;
      }
      const json = await res.json();
      setData(json);
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }, [variantId]);

  useEffect(() => {
    fetchRecipe();
  }, [fetchRecipe]);

  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-2">
            <ChefHat className="w-4 h-4 text-purple-600" />
            <div>
              <h2 className="font-semibold text-sm">Resep</h2>
              <p className="text-xs text-gray-400">{itemName}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 flex-1">
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-10 bg-gray-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <p className="text-sm text-red-600 text-center py-6">{error}</p>
          ) : !data || data.ingredients.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">
              Belum ada resep untuk varian ini
            </p>
          ) : (
            <>
              <div className="overflow-x-auto mb-4">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-gray-500">
                      <th className="text-left pb-2 font-medium">Bahan</th>
                      <th className="text-right pb-2 font-medium">Qty</th>
                      <th className="text-right pb-2 font-medium">Satuan</th>
                      <th className="text-right pb-2 font-medium">Biaya</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.ingredients.map((ing, i) => (
                      <tr key={i} className="border-b border-gray-50">
                        <td className="py-2 font-medium">{ing.name}</td>
                        <td className="py-2 text-right">{ing.quantity}</td>
                        <td className="py-2 text-right text-gray-400">{ing.unit}</td>
                        <td className="py-2 text-right">{formatPrice(ing.totalCost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-purple-50 rounded-xl p-3 space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-purple-700">Total HPP</span>
                  <span className="font-bold text-purple-700">
                    {formatPrice(data.totalHPP)}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-purple-500">
                  <span>Harga Jual</span>
                  <span>{formatPrice(data.price)}</span>
                </div>
                <div className="flex justify-between text-xs text-green-600">
                  <span>Profit</span>
                  <span>{formatPrice(data.price - data.totalHPP)}</span>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="px-5 py-4 border-t border-gray-100 flex-shrink-0">
          <button
            onClick={onClose}
            className="w-full py-2 rounded-xl border border-gray-200 text-sm hover:bg-gray-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
