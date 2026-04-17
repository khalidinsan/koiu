"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import type { Ingredient } from "@/types";
import { Plus } from "lucide-react";

import StatsCards from "@/components/admin/ingredients/StatsCards";
import IngredientsTable from "@/components/admin/ingredients/IngredientsTable";
import IngredientFormModal from "@/components/admin/ingredients/IngredientFormModal";

interface Category {
  id: number;
  name: string;
  description: string | null;
  color: string | null;
}

export default function IngredientsPage() {
  const router = useRouter();

  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters (client-side)
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<number | "all">("all");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all");

  // Modals
  const [showForm, setShowForm] = useState(false);
  const [editIngredient, setEditIngredient] = useState<Ingredient | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ingredients");
      if (res.status === 401) { router.push("/admin/login"); return; }
      const data = await res.json();
      setIngredients(data.ingredients ?? []);
      setCategories(data.categories ?? []);
    } catch (e) {
      console.error("Fetch ingredients error:", e);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const stats = useMemo(() => {
    const all = ingredients;
    const active = all.filter((i) => i.is_active);
    const low = all.filter(
      (i) => Number(i.current_stock) > 0 && Number(i.current_stock) <= (i.minimum_stock ?? 0)
    );
    const out = all.filter((i) => Number(i.current_stock) <= 0);
    return { total: all.length, active: active.length, lowStock: low.length, outOfStock: out.length };
  }, [ingredients]);

  const filtered = useMemo(() => {
    let list = ingredients;

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          (i.description ?? "").toLowerCase().includes(q)
      );
    }

    if (filterCategory !== "all") {
      list = list.filter((i) => i.category_id === filterCategory);
    }

    if (filterStatus !== "all") {
      list = list.filter((i) =>
        filterStatus === "active" ? i.is_active : !i.is_active
      );
    }

    return list;
  }, [ingredients, search, filterCategory, filterStatus]);

  const handleDelete = async (ingredient: Ingredient) => {
    if (!confirm(`Hapus bahan "${ingredient.name}"?`)) return;
    try {
      const res = await fetch(`/api/admin/ingredients?id=${ingredient.id}`, {
        method: "DELETE",
      });
      if (res.status === 401) { router.push("/admin/login"); return; }
      if (res.ok) fetchData();
    } catch (e) {
      console.error("Delete error:", e);
    }
  };

  const refresh = () => {
    setShowForm(false);
    setEditIngredient(null);
    fetchData();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Ingredients</h1>
        <button
          onClick={() => { setEditIngredient(null); setShowForm(true); }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          New Ingredient
        </button>
      </div>

      {/* Stats */}
      <StatsCards {...stats} />

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 p-3 space-y-3">
        <input
          type="text"
          placeholder="Search by name or description..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div className="flex gap-2 flex-wrap">
          <select
            value={filterCategory === "all" ? "all" : String(filterCategory)}
            onChange={(e) =>
              setFilterCategory(e.target.value === "all" ? "all" : Number(e.target.value))
            }
            className="border border-gray-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as "all" | "active" | "inactive")}
            className="border border-gray-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      <p className="text-xs text-gray-400">
        {filtered.length} ingredient{filtered.length !== 1 ? "s" : ""}
      </p>

      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400 text-sm animate-pulse">
          Loading...
        </div>
      ) : (
        <IngredientsTable
          ingredients={filtered}
          onEdit={(i) => { setEditIngredient(i); setShowForm(true); }}
          onDelete={handleDelete}
        />
      )}

      {showForm && (
        <IngredientFormModal
          ingredient={editIngredient}
          categories={categories}
          onClose={() => { setShowForm(false); setEditIngredient(null); }}
          onSuccess={refresh}
        />
      )}
    </div>
  );
}
