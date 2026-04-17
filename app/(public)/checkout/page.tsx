"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/stores/useCartStore";
import { formatPrice } from "@/lib/utils";
import {
  ArrowLeft,
  Minus,
  Plus,
  Trash2,
  MapPin,
  ExternalLink,
  ShoppingBag,
} from "lucide-react";
import Image from "next/image";

interface StoreConfigData {
  storeName: string;
  currency: string;
  adminWhatsapp: string;
  pickupAddress: string;
  pickupCoordinates: string | null;
  pickupMapLink: string;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, updateQuantity, removeItem, updateItemNotes, clearCart, getTotalPrice } =
    useCartStore();

  const [config, setConfig] = useState<StoreConfigData | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function fetchConfig() {
      try {
        const res = await fetch("/api/coffees");
        if (!res.ok) return;
        const data = await res.json();
        setConfig(data.config);
      } catch (err) {
        console.error("Error fetching config:", err);
      }
    }
    fetchConfig();
  }, []);

  // Empty cart guard
  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
        <ShoppingBag className="w-16 h-16 text-gray-300 mb-4" />
        <h2 className="text-lg font-semibold text-gray-700 mb-1">
          Keranjang Kosong
        </h2>
        <p className="text-sm text-gray-400 mb-6">
          Belum ada item di keranjang kamu
        </p>
        <button
          onClick={() => router.push("/")}
          className="bg-blue-600 text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 transition-all duration-200"
        >
          Kembali Belanja
        </button>
      </div>
    );
  }

  const handleSubmit = async () => {
    if (!customerName.trim() || !customerPhone.trim()) {
      alert("Nama dan nomor HP wajib diisi");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerNotes: customerNotes.trim() || undefined,
          items: items.map((item) => ({
            coffeeId: item.coffeeId,
            variantId: item.variantId,
            coffeeName: item.name,
            variantSize: item.size,
            price: item.price,
            quantity: item.quantity,
            itemNotes: item.itemNotes || undefined,
          })),
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        alert(errorData.error || "Gagal membuat pesanan. Silakan coba lagi.");
        return;
      }

      const data = await res.json();

      // Build WhatsApp message
      const total = getTotalPrice();
      let waMessage = `🛒 *Pesanan Baru — ${data.orderNumber}*\n\n`;
      waMessage += `👤 *Nama:* ${customerName.trim()}\n`;
      waMessage += `📱 *No. HP:* ${customerPhone.trim()}\n`;
      if (customerNotes.trim()) {
        waMessage += `📝 *Catatan:* ${customerNotes.trim()}\n`;
      }
      waMessage += `\n*Detail Pesanan:*\n`;
      waMessage += `─────────────────\n`;
      items.forEach((item) => {
        waMessage += `• ${item.name} (${item.size}) × ${item.quantity} = ${formatPrice(item.price * item.quantity)}\n`;
        if (item.itemNotes) {
          waMessage += `  📌 ${item.itemNotes}\n`;
        }
      });
      waMessage += `─────────────────\n`;
      waMessage += `*Total: ${formatPrice(total)}*\n`;

      // Open WhatsApp
      const whatsappNumber = config?.adminWhatsapp?.replace(/\D/g, "") ?? "";
      if (whatsappNumber) {
        const waUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(waMessage)}`;
        window.open(waUrl, "_blank");
      }

      clearCart();
      alert(`Pesanan berhasil dibuat! Nomor pesanan: ${data.orderNumber}`);

      setTimeout(() => {
        router.push("/");
      }, 2000);
    } catch {
      alert("Gagal membuat pesanan. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white sticky top-0 z-30 border-b border-gray-100">
        <div className="max-w-lg mx-auto flex items-center gap-3 px-4 py-3">
          <button
            onClick={() => router.push("/")}
            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold">Konfirmasi Pesanan</h1>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-4 pb-32 space-y-4">
        {/* Order Summary */}
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <h2 className="font-semibold mb-3">Ringkasan Pesanan</h2>
          <div className="space-y-4">
            {items.map((item) => {
              const key = `${item.coffeeId}-${item.variantId}-${item.itemNotes}`;
              const hasDiscount = item.originalPrice > item.price;
              return (
                <div key={key} className="flex gap-3">
                  <div className="relative w-20 h-20 flex-shrink-0 rounded-xl overflow-hidden">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      className="object-cover"
                      sizes="80px"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-medium text-sm">{item.name}</h3>
                        <p className="text-xs text-blue-600">{item.size}</p>
                      </div>
                      <button
                        onClick={() =>
                          removeItem(
                            item.coffeeId,
                            item.variantId,
                            item.itemNotes
                          )
                        }
                        className="p-1 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span className="text-sm font-medium">
                        {formatPrice(item.price)}
                      </span>
                      {hasDiscount && (
                        <span className="text-xs text-gray-400 line-through">
                          {formatPrice(item.originalPrice)}
                        </span>
                      )}
                    </div>

                    {/* Qty controls */}
                    <div className="flex items-center gap-2 mt-1.5">
                      <button
                        onClick={() =>
                          updateQuantity(
                            item.coffeeId,
                            item.variantId,
                            item.itemNotes,
                            item.quantity - 1
                          )
                        }
                        className="w-7 h-7 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-sm font-medium min-w-[20px] text-center">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() =>
                          updateQuantity(
                            item.coffeeId,
                            item.variantId,
                            item.itemNotes,
                            item.quantity + 1
                          )
                        }
                        className="w-7 h-7 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Item notes */}
                    <input
                      type="text"
                      placeholder="Catatan item..."
                      value={item.itemNotes}
                      onChange={(e) =>
                        updateItemNotes(
                          item.coffeeId,
                          item.variantId,
                          item.itemNotes,
                          e.target.value
                        )
                      }
                      className="mt-2 w-full text-xs border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Total */}
          <div className="border-t border-gray-100 mt-4 pt-3 flex items-center justify-between">
            <span className="font-semibold text-sm">Total</span>
            <span className="font-bold text-blue-600 text-lg">
              {formatPrice(getTotalPrice())}
            </span>
          </div>
        </section>

        {/* Pickup Location */}
        {config?.pickupAddress && (
          <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <h2 className="font-semibold mb-2 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-600" />
              Lokasi Pengambilan
            </h2>
            <p className="text-sm text-gray-600 mb-2">{config.pickupAddress}</p>
            {config.pickupMapLink && (
              <a
                href={config.pickupMapLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                Buka di Google Maps
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </section>
        )}

        {/* Customer Form */}
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-3">
          <h2 className="font-semibold">Data Pemesan</h2>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Nama <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Nama lengkap"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              No. HP <span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              placeholder="08xxxxxxxxxx"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Catatan Umum
            </label>
            <textarea
              placeholder="Catatan tambahan untuk pesanan..."
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value)}
              rows={3}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            />
          </div>
        </section>
      </main>

      {/* Submit button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4 z-40">
        <div className="max-w-lg mx-auto">
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full bg-green-600 text-white py-3.5 rounded-2xl font-semibold text-sm hover:bg-green-700 transition-all duration-200 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {submitting ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <Image
                  src="/whatsapp.svg"
                  alt=""
                  width={20}
                  height={20}
                  className="brightness-0 invert"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
                Pesan via WhatsApp
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}