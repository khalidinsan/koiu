"use client";

import { useState, useEffect, useCallback, use } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { formatPrice } from "@/lib/utils";

import HPPCards from "@/components/admin/recipes/HPPCards";
import RecipeIngredientsTable from "@/components/admin/recipes/RecipeIngredientsTable";
import AddIngredientPanel from "@/components/admin/recipes/AddIngredientPanel";

interface VariantData {
  id: string;
  size: string;
  price: number;
  original_price: number;
  cost_price: number;
  profit_amount: number;
  profit_percentage: number;
  coffees: { id: number; name: string } | null;
}

interface RecipeData {
  id: number;
  name: string;
  estimated_cost: number | null;
}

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

export default function RecipesPage({
  params,
}: {
  params: Promise<{ variantId: string }>;
}) {
  const { variantId } = use(params);
  const router = useRouter();

  const [variant, setVariant] = useState<VariantData | null>(null);
  const [recipe, setRecipe] = useState<RecipeData | null>(null);
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/recipes?variantId=${variantId}`);
      if (res.status === 401) { router.push("/admin/login"); return; }
      const data = await res.json();
      setVariant(data.variant ?? null);
      setRecipe(data.recipe ?? null);
      setIngredients(data.ingredients ?? []);
    } catch (e) {
      console.error("Fetch recipe error:", e);
    } finally {
      setLoading(false);
    }
  }, [variantId, router]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const ensureRecipe = useCallback(async (): Promise<number | null> => {
    if (recipe) return recipe.id;

    // Create recipe automatically
    try {
      const coffeeName = variant?.coffees?.name ?? "Recipe";
      const res = await fetch("/api/admin/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId,
          name: `${coffeeName} ${variant?.size ?? ""}`.trim(),
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      setRecipe({ id: data.id, name: "", estimated_cost: 0 });
      return data.id;
    } catch {
      return null;
    }
  }, [recipe, variant, variantId]);

  const handleUpdate = async (id: number, quantity: number, notes: string) => {
    try {
      await fetch("/api/admin/recipe-ingredients", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, quantity, notes }),
      });
      fetchData();
    } catch (e) {
      console.error("Update error:", e);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Hapus bahan ini dari resep?")) return;
    try {
      await fetch(`/api/admin/recipe-ingredients?id=${id}`, { method: "DELETE" });
      fetchData();
    } catch (e) {
      console.error("Delete error:", e);
    }
  };

  const handleAddSuccess = () => {
    fetchData();
  };

  const costPrice = Number(variant?.cost_price) || 0;
  const profitAmount = Number(variant?.profit_amount) || 0;
  const profitPercentage = Number(variant?.profit_percentage) || 0;
  const coffeeName = variant?.coffees?.name ?? "—";

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push("/admin/products")}
          className="p-2 rounded-xl hover:bg-gray-100 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold">
            {coffeeName} — {variant?.size ?? ""}
          </h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Recipe Management
          </p>
        </div>
        {variant && (
          <div className="text-right">
            <p className="text-xs text-gray-400">Selling Price</p>
            <p className="font-bold text-blue-600">{formatPrice(variant.price)}</p>
          </div>
        )}
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400 text-sm animate-pulse">
          Loading...
        </div>
      ) : (
        <>
          {/* HPP Cards */}
          <HPPCards
            costPrice={costPrice}
            profitAmount={profitAmount}
            profitPercentage={profitPercentage}
            ingredientCount={ingredients.length}
          />

          {/* Ingredients Table */}
          <RecipeIngredientsTable
            ingredients={ingredients}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
          />

          {/* Add Ingredient Panel */}
          <AddIngredientPanel
            recipeId={recipe?.id ?? 0}
            onSuccess={async () => {
              if (!recipe) {
                const newId = await ensureRecipe();
                if (!newId) return;
              }
              handleAddSuccess();
            }}
          />
        </>
      )}
    </div>
  );
}
