"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import type { Coffee } from "@/types";
import { Plus } from "lucide-react";

import ProductsTable from "@/components/admin/products/ProductsTable";
import ProductFormModal from "@/components/admin/products/ProductFormModal";
import DeleteProductModal from "@/components/admin/products/DeleteProductModal";

export default function ProductsPage() {
  const router = useRouter();

  const [coffees, setCoffees] = useState<Coffee[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showForm, setShowForm] = useState(false);
  const [editCoffee, setEditCoffee] = useState<Coffee | null>(null);
  const [deleteCoffee, setDeleteCoffee] = useState<Coffee | null>(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/products");
      if (res.status === 401) { router.push("/admin/login"); return; }
      const data = await res.json();
      setCoffees(data.coffees ?? []);
    } catch (e) {
      console.error("Fetch products error:", e);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleToggleAvailability = async (variantId: string, available: boolean) => {
    // Optimistic update
    setCoffees((prev) =>
      prev.map((c) => ({
        ...c,
        coffee_variants: c.coffee_variants?.map((v) =>
          v.id === variantId ? { ...v, available, stock: available ? 100 : 0 } : v
        ),
      }))
    );

    try {
      const res = await fetch("/api/admin/stock", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId, available }),
      });
      if (!res.ok) fetchProducts(); // revert on failure
    } catch {
      fetchProducts();
    }
  };

  const refresh = () => {
    setShowForm(false);
    setEditCoffee(null);
    setDeleteCoffee(null);
    fetchProducts();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Products</h1>
        <button
          onClick={() => { setEditCoffee(null); setShowForm(true); }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          New Product
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400 text-sm animate-pulse">
          Loading...
        </div>
      ) : (
        <ProductsTable
          coffees={coffees}
          onEdit={(c) => { setEditCoffee(c); setShowForm(true); }}
          onDelete={(c) => setDeleteCoffee(c)}
          onToggleAvailability={handleToggleAvailability}
          onRecipe={(variantId) => router.push(`/admin/recipes/${variantId}`)}
        />
      )}

      {showForm && (
        <ProductFormModal
          coffee={editCoffee}
          onClose={() => { setShowForm(false); setEditCoffee(null); }}
          onSuccess={refresh}
        />
      )}

      {deleteCoffee && (
        <DeleteProductModal
          coffee={deleteCoffee}
          onClose={() => setDeleteCoffee(null)}
          onSuccess={refresh}
        />
      )}
    </div>
  );
}
