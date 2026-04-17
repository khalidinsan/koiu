"use client";

import { useState, useEffect } from "react";
import { Coffee } from "@/types";
import { useCartStore } from "@/stores/useCartStore";
import { formatPrice } from "@/lib/utils";
import { Search, ShoppingCart, Plus, Minus, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

interface StoreConfigData {
  storeName: string;
  currency: string;
  adminWhatsapp: string;
  pickupAddress: string;
  pickupCoordinates: string | null;
  pickupMapLink: string;
}

interface ApiResponse {
  coffees: Coffee[];
  config: StoreConfigData | null;
}

// ─── Skeleton ────────────────────────────────────────────────────────────────
function ProductSkeleton() {
  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 animate-pulse">
      <div className="aspect-square bg-gray-200" />
      <div className="p-3 space-y-2">
        <div className="h-4 bg-gray-200 rounded w-3/4" />
        <div className="h-3 bg-gray-200 rounded w-full" />
        <div className="h-3 bg-gray-200 rounded w-1/2" />
        <div className="h-8 bg-gray-200 rounded w-full mt-2" />
      </div>
    </div>
  );
}

// ─── Item Notes Modal ─────────────────────────────────────────────────────────
function ItemNotesModal({
  productName,
  onClose,
  onConfirm,
}: {
  productName: string;
  onClose: () => void;
  onConfirm: (notes: string) => void;
}) {
  const [notes, setNotes] = useState("");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl w-full max-w-sm p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Catatan Item</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-sm text-gray-600">{productName}</p>
        <input
          type="text"
          placeholder="Contoh: less sugar, extra hot..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          autoFocus
        />
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 border border-gray-300 rounded-xl text-sm font-medium hover:bg-gray-50 transition-all duration-200"
          >
            Batal
          </button>
          <button
            onClick={() => onConfirm(notes)}
            className="flex-1 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-all duration-200"
          >
            Tambah ke Keranjang
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Product Card ────────────────────────────────────────────────────────────
function ProductCard({ coffee }: { coffee: Coffee }) {
  const variants = coffee.coffee_variants ?? [];
  const [selectedVariantId, setSelectedVariantId] = useState<string>(() => {
    const available = variants.find(
      (v) => v.available !== false && (v.stock ?? 0) > 0
    );
    return available?.id ?? variants[0]?.id ?? "";
  });
  const [showNotesModal, setShowNotesModal] = useState(false);

  const { items, addItem, updateQuantity } = useCartStore();

  const selectedVariant =
    variants.find((v) => v.id === selectedVariantId) ?? variants[0];
  if (!selectedVariant) return null;

  const isOutOfStock =
    selectedVariant.available === false || (selectedVariant.stock ?? 0) <= 0;
  const hasDiscount = selectedVariant.original_price > selectedVariant.price;
  const discountPercent = hasDiscount
    ? Math.round(
        ((selectedVariant.original_price - selectedVariant.price) /
          selectedVariant.original_price) *
          100
      )
    : 0;

  const cartItems = items.filter(
    (i) => i.coffeeId === coffee.id && i.variantId === selectedVariant.id
  );
  const totalQty = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  const handleAdd = () => {
    setShowNotesModal(true);
  };

  const handleConfirmAdd = (notes: string) => {
    addItem(
      {
        coffeeId: coffee.id,
        variantId: selectedVariant.id,
        name: coffee.name,
        size: selectedVariant.size,
        price: selectedVariant.price,
        originalPrice: selectedVariant.original_price,
        image: coffee.image,
        itemNotes: notes,
      },
      notes
    );
    setShowNotesModal(false);
  };

  const handleIncrement = () => {
    if ((selectedVariant.stock ?? 0) > totalQty) {
      if (cartItems.length > 0) {
        const first = cartItems[0];
        updateQuantity(
          first.coffeeId,
          first.variantId,
          first.itemNotes,
          first.quantity + 1
        );
      } else {
        handleAdd();
      }
    }
  };

  const handleDecrement = () => {
    if (cartItems.length > 0) {
      const last = cartItems[cartItems.length - 1];
      updateQuantity(
        last.coffeeId,
        last.variantId,
        last.itemNotes,
        last.quantity - 1
      );
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 flex flex-col">
        {/* Image */}
        <div className="relative aspect-square">
          <Image
            src={coffee.image}
            alt={coffee.name}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 50vw, 33vw"
          />
          <div className="absolute top-2 left-2 flex flex-col gap-1">
            {coffee.best_seller && (
              <span className="bg-yellow-400 text-yellow-900 text-[10px] font-bold px-2 py-0.5 rounded-full">
                Best Seller
              </span>
            )}
            {hasDiscount && (
              <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                -{discountPercent}%
              </span>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-3 flex flex-col flex-1">
          <h3 className="font-semibold text-sm leading-tight">{coffee.name}</h3>
          <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
            {coffee.description}
          </p>

          {/* Variant pills */}
          {variants.length > 1 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {variants.map((v) => {
                const vOutOfStock =
                  v.available === false || (v.stock ?? 0) <= 0;
                return (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVariantId(v.id)}
                    disabled={vOutOfStock}
                    className={`text-[10px] px-2 py-1 rounded-full border transition-all duration-200 ${
                      v.id === selectedVariantId
                        ? "bg-blue-600 text-white border-blue-600"
                        : vOutOfStock
                          ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
                          : "bg-white text-gray-700 border-gray-300 hover:border-blue-400"
                    }`}
                  >
                    {v.size}
                    {vOutOfStock ? " (Habis)" : ""}
                  </button>
                );
              })}
            </div>
          )}

          {/* Price */}
          <div className="mt-auto pt-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-blue-600 font-bold text-sm">
                {formatPrice(selectedVariant.price)}
              </span>
              {hasDiscount && (
                <span className="text-gray-400 text-xs line-through">
                  {formatPrice(selectedVariant.original_price)}
                </span>
              )}
            </div>
          </div>

          {/* Cart controls */}
          <div className="mt-2">
            {totalQty === 0 ? (
              <button
                onClick={handleAdd}
                disabled={isOutOfStock}
                className={`w-full py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isOutOfStock
                    ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                    : "bg-blue-600 text-white hover:bg-blue-700 active:scale-95"
                }`}
              >
                {isOutOfStock ? "Habis" : "Add"}
              </button>
            ) : (
              <div className="flex items-center justify-between bg-blue-50 rounded-xl px-1">
                <button
                  onClick={handleDecrement}
                  className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-all duration-200"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-sm font-semibold text-blue-600 min-w-[24px] text-center">
                  {totalQty}
                </span>
                <button
                  onClick={handleIncrement}
                  disabled={(selectedVariant.stock ?? 0) <= totalQty}
                  className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-all duration-200 disabled:text-gray-400 disabled:hover:bg-transparent"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {showNotesModal && (
        <ItemNotesModal
          productName={`${coffee.name} — ${selectedVariant.size}`}
          onClose={() => setShowNotesModal(false)}
          onConfirm={handleConfirmAdd}
        />
      )}
    </>
  );
}

// ─── Floating Cart Bar ──────────────────────────────────────────────────────
function FloatingCartBar() {
  const { items, getTotalItems, getTotalPrice } = useCartStore();

  if (items.length === 0) return null;

  return (
    <Link
      href="/checkout"
      className="fixed bottom-4 left-4 right-4 z-40 bg-blue-600 text-white rounded-2xl px-5 py-3.5 flex items-center justify-between shadow-lg hover:bg-blue-700 transition-all duration-200 active:scale-[0.98] max-w-lg mx-auto"
    >
      <div className="flex items-center gap-2">
        <ShoppingCart className="w-5 h-5" />
        <span className="font-medium text-sm">{getTotalItems()} item</span>
      </div>
      <span className="font-bold">{formatPrice(getTotalPrice())}</span>
    </Link>
  );
}

// ─── Main Menu Page ─────────────────────────────────────────────────────────
export default function MenuPage() {
  const [coffees, setCoffees] = useState<Coffee[]>([]);
  const [config, setConfig] = useState<StoreConfigData | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("/api/coffees");
        if (!res.ok) throw new Error("Failed to fetch");
        const data: ApiResponse = await res.json();
        setCoffees(data.coffees);
        setConfig(data.config);
      } catch (err) {
        console.error("Error fetching menu:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const categories = [
    "All",
    ...Array.from(new Set(coffees.map((c) => c.category).filter(Boolean))),
  ];

  const filtered = coffees.filter((c) => {
    const matchesCategory =
      activeCategory === "All" || c.category === activeCategory;
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white sticky top-0 z-30 border-b border-gray-100">
        <div className="max-w-lg mx-auto flex items-center justify-between px-4 py-3">
          <Image
            src="/logo.svg"
            alt="KOIU Coffee"
            width={80}
            height={32}
            priority
          />
          <a
            href="https://www.instagram.com/koiucoffee"
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 text-gray-600 hover:text-pink-500 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
            </svg>
          </a>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pb-24">
        {/* Hero */}
        <section className="py-6">
          <h1 className="text-2xl font-bold">
            {config?.storeName ?? "KOIU Coffee"}
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Home brewed, taste approved
          </p>
        </section>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Cari menu..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Categories */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-4 scrollbar-hide">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${
                activeCategory === cat
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-600 border border-gray-200 hover:border-blue-300"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Products grid */}
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <ProductSkeleton key={i} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-lg">Tidak ada produk ditemukan</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filtered.map((coffee) => (
              <ProductCard key={coffee.id} coffee={coffee} />
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="text-center py-4 text-xs text-gray-400 border-t border-gray-100">
        &copy; {new Date().getFullYear()} KOIU Coffee. All rights reserved.
      </footer>

      <FloatingCartBar />
    </div>
  );
}
