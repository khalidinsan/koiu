"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Save, Store, Phone, MapPin, DollarSign, Map, AlertCircle, CheckCircle } from "lucide-react";

interface ConfigData {
  id: number;
  store_name: string;
  currency: string;
  admin_whatsapp: string;
  pickup_address: string;
  pickup_coordinates: string;
  pickup_map_link: string;
}

export default function ConfigPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [form, setForm] = useState<ConfigData>({
    id: 0,
    store_name: "",
    currency: "",
    admin_whatsapp: "",
    pickup_address: "",
    pickup_coordinates: "",
    pickup_map_link: "",
  });

  const fetchConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/config");
      if (res.status === 401) { router.push("/admin/login"); return; }
      const data = await res.json();
      setForm(data);
    } catch (e) {
      console.error("Fetch config error:", e);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);

    try {
      const res = await fetch("/api/admin/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          store_name: form.store_name,
          currency: form.currency,
          admin_whatsapp: form.admin_whatsapp,
          pickup_address: form.pickup_address,
          pickup_coordinates: form.pickup_coordinates,
          pickup_map_link: form.pickup_map_link,
        }),
      });

      if (res.status === 401) { router.push("/admin/login"); return; }

      if (res.ok) {
        setMessage({ type: "success", text: "Configuration saved successfully!" });
      } else {
        const data = await res.json();
        setMessage({ type: "error", text: data.error || "Failed to save configuration." });
      }
    } catch {
      setMessage({ type: "error", text: "Network error. Please try again." });
    } finally {
      setSaving(false);
    }
  };

  const update = (field: keyof ConfigData, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold">Configuration</h1>
        <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400 text-sm animate-pulse">
          Loading...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Configuration</h1>

      {message && (
        <div className={`flex items-center gap-2 p-3 rounded-xl text-xs font-medium ${
          message.type === "success"
            ? "bg-green-50 text-green-700 border border-green-200"
            : "bg-red-50 text-red-700 border border-red-200"
        }`}>
          {message.type === "success" ? (
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Store Info */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Store className="w-4 h-4 text-blue-600" />
            Store Information
          </h2>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Store Name</label>
            <input
              type="text"
              value={form.store_name}
              onChange={(e) => update("store_name", e.target.value)}
              required
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Currency Symbol</label>
            <input
              type="text"
              value={form.currency}
              onChange={(e) => update("currency", e.target.value)}
              required
              placeholder="Rp"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Contact */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Phone className="w-4 h-4 text-green-600" />
            Contact Information
          </h2>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Admin WhatsApp Number</label>
            <input
              type="text"
              value={form.admin_whatsapp}
              onChange={(e) => update("admin_whatsapp", e.target.value)}
              required
              placeholder="6281234567890"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-[10px] text-gray-400 mt-1">Format: country code + number (e.g. 6281234567890)</p>
          </div>
        </div>

        {/* Pickup Location */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <MapPin className="w-4 h-4 text-red-600" />
            Pickup Location
          </h2>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Pickup Address</label>
            <textarea
              value={form.pickup_address}
              onChange={(e) => update("pickup_address", e.target.value)}
              required
              rows={2}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Pickup Coordinates</label>
            <input
              type="text"
              value={form.pickup_coordinates}
              onChange={(e) => update("pickup_coordinates", e.target.value)}
              placeholder="-6.123456, 106.123456"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1 flex items-center gap-1">
              <Map className="w-3 h-3" />
              Google Maps Link
            </label>
            <input
              type="url"
              value={form.pickup_map_link}
              onChange={(e) => update("pickup_map_link", e.target.value)}
              required
              placeholder="https://maps.google.com/..."
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={saving}
          className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : "Save Configuration"}
        </button>
      </form>
    </div>
  );
}
