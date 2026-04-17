import { useState, useRef } from "react";
import type { Coffee } from "@/types";
import { X, Plus, Trash2, Upload } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import Image from "next/image";

interface VariantRow {
  id: string;
  size: string;
  price: number;
  originalPrice: number;
  available: boolean;
  isNew?: boolean;
}

interface ProductFormModalProps {
  coffee?: Coffee | null;
  onClose: () => void;
  onSuccess: () => void;
}

const DEFAULT_VARIANTS: VariantRow[] = [
  { id: "", size: "250ml", price: 13000, originalPrice: 13000, available: true, isNew: true },
  { id: "", size: "1 Liter", price: 50000, originalPrice: 50000, available: true, isNew: true },
];

export default function ProductFormModal({
  coffee,
  onClose,
  onSuccess,
}: ProductFormModalProps) {
  const isEdit = !!coffee;
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(coffee?.name ?? "");
  const [description, setDescription] = useState(coffee?.description ?? "");
  const [category, setCategory] = useState(coffee?.category ?? "Coffee");
  const [bestSeller, setBestSeller] = useState(coffee?.best_seller ?? false);
  const [imageUrl, setImageUrl] = useState(coffee?.image ?? "");
  const [uploading, setUploading] = useState(false);

  const [variants, setVariants] = useState<VariantRow[]>(() => {
    if (coffee?.coffee_variants && coffee.coffee_variants.length > 0) {
      return coffee.coffee_variants.map((v) => ({
        id: v.id,
        size: v.size,
        price: v.price,
        originalPrice: v.original_price,
        available: v.available ?? true,
      }));
    }
    return DEFAULT_VARIANTS;
  });

  const [deletedVariantIds, setDeletedVariantIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Only image files allowed");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be < 5MB");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const form = new FormData();
      form.append("file", file);

      const res = await fetch("/api/admin/upload", { method: "POST", body: form });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Upload failed");
        return;
      }

      setImageUrl(data.url);
    } catch {
      setError("Upload error");
    } finally {
      setUploading(false);
    }
  };

  const addVariant = () => {
    setVariants((prev) => [
      ...prev,
      { id: "", size: "", price: 0, originalPrice: 0, available: true, isNew: true },
    ]);
  };

  const removeVariant = (index: number) => {
    const v = variants[index];
    if (v.id && !v.isNew) {
      setDeletedVariantIds((prev) => [...prev, v.id]);
    }
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const updateVariant = (index: number, field: keyof VariantRow, value: string | number | boolean) => {
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, [field]: value } : v))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Nama produk wajib diisi");
      return;
    }
    if (variants.length === 0) {
      setError("Minimal 1 varian");
      return;
    }

    setLoading(true);
    setError("");

    const payload = {
      ...(isEdit ? { id: coffee!.id } : {}),
      name,
      description,
      image: imageUrl,
      category,
      bestSeller,
      variants: variants.map((v) => ({
        id: v.isNew ? undefined : v.id,
        size: v.size,
        price: v.price,
        originalPrice: v.originalPrice,
        available: v.available,
      })),
      ...(isEdit ? { deletedVariantIds } : {}),
    };

    try {
      const res = await fetch("/api/admin/products", {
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
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
          <h2 className="font-semibold">{isEdit ? "Edit Product" : "Add Product"}</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-5 flex-1">
          {error && (
            <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>
          )}

          {/* Name, description, category */}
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
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Category</label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bestSeller}
                  onChange={(e) => setBestSeller(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-yellow-500 focus:ring-yellow-500"
                />
                <span className="text-sm">Best Seller</span>
              </label>
            </div>
          </div>

          {/* Image */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Image</label>
            <div className="flex items-center gap-3">
              {imageUrl && (
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                  <Image
                    src={imageUrl}
                    alt="Preview"
                    width={64}
                    height={64}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-300 text-xs hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                {uploading ? "Uploading..." : "Upload Image"}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUpload(f);
                }}
              />
            </div>
          </div>

          {/* Variants */}
          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Variants
            </h3>
            {variants.map((v, i) => (
              <div key={i} className="flex gap-2 items-center bg-gray-50 rounded-xl p-3">
                <input
                  placeholder="Size"
                  value={v.size}
                  onChange={(e) => updateVariant(i, "size", e.target.value)}
                  className="w-24 border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <div className="flex items-center gap-1">
                  <span className="text-xs text-gray-400">Price:</span>
                  <input
                    type="number"
                    value={v.price || ""}
                    onChange={(e) => updateVariant(i, "price", parseInt(e.target.value) || 0)}
                    className="w-20 border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-gray-400">Original:</span>
                  <input
                    type="number"
                    value={v.originalPrice || ""}
                    onChange={(e) => updateVariant(i, "originalPrice", parseInt(e.target.value) || 0)}
                    className="w-20 border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <label className="flex items-center gap-1 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={v.available}
                    onChange={(e) => updateVariant(i, "available", e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-gray-300"
                  />
                  Avail
                </label>
                {v.price > 0 && (
                  <span className="text-xs text-gray-400 ml-auto mr-1">
                    {formatPrice(v.price)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removeVariant(i)}
                  disabled={variants.length === 1}
                  className="p-1 rounded-lg hover:bg-red-50 hover:text-red-500 text-gray-300 transition-colors disabled:opacity-20"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addVariant}
              className="flex items-center gap-1 text-xs text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Variant
            </button>
          </section>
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
            {loading ? "Saving..." : isEdit ? "Save Changes" : "Create Product"}
          </button>
        </div>
      </div>
    </div>
  );
}
