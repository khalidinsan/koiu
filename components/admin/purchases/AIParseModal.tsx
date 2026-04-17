import { useState } from "react";
import { X, Sparkles, AlertTriangle, Plus } from "lucide-react";

interface ParsedItem {
  ingredientId: number | null;
  ingredientName: string;
  quantity: number;
  packageSize: number | null;
  unitPrice: number;
  subtotal: number;
  matched: boolean;
}

interface AIParseModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function PurchaseAIParseModal({ onClose, onSuccess }: AIParseModalProps) {
  const [text, setText] = useState("");
  const [step, setStep] = useState<"input" | "preview">("input");
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [parsedItems, setParsedItems] = useState<ParsedItem[]>([]);
  const [supplierName, setSupplierName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");

  const handleParse = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/purchases/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      if (res.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Parsing failed");
        return;
      }

      const data = await res.json();
      setParsedItems(data.items ?? []);
      setSupplierName(data.supplierName ?? "");
      setPaymentMethod(data.paymentMethod ?? "cash");
      setStep("preview");
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    const validItems = parsedItems.filter((i) => i.matched && i.ingredientId);

    if (validItems.length === 0) {
      setError("Tidak ada item valid untuk disimpan");
      return;
    }

    setCreating(true);
    setError("");

    try {
      const res = await fetch("/api/admin/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplierName: supplierName || null,
          paymentMethod,
          items: validItems.map((i) => ({
            ingredientId: i.ingredientId,
            ingredientName: i.ingredientName,
            quantity: i.quantity,
            packageSize: i.packageSize,
            unitPrice: i.unitPrice,
          })),
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || `HTTP ${res.status}`);
        return;
      }

      onSuccess();
    } catch {
      setError("Network error");
    } finally {
      setCreating(false);
    }
  };

  const removeItem = (index: number) => {
    setParsedItems((prev) => prev.filter((_, i) => i !== index));
  };

  const updateItemQty = (index: number, qty: number) => {
    setParsedItems((prev) =>
      prev.map((item, i) =>
        i !== index
          ? item
          : { ...item, quantity: qty, subtotal: qty * item.unitPrice }
      )
    );
  };

  const updateItemPrice = (index: number, price: number) => {
    setParsedItems((prev) =>
      prev.map((item, i) =>
        i !== index
          ? item
          : { ...item, unitPrice: price, subtotal: item.quantity * price }
      )
    );
  };

  const hasUnmatched = parsedItems.some((i) => !i.matched);
  const validCount = parsedItems.filter((i) => i.matched && i.ingredientId).length;
  const totalAmount = parsedItems
    .filter((i) => i.matched && i.ingredientId)
    .reduce((sum, i) => sum + i.subtotal, 0);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-xl max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-yellow-500" />
            <h2 className="font-semibold">Parse Pembelian dengan AI</h2>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 flex-1">
          {error && (
            <div className="mb-4 text-sm text-red-600 bg-red-50 px-3 py-2 rounded-xl">
              {error}
            </div>
          )}

          {step === "input" ? (
            <div className="space-y-3">
              <p className="text-xs text-gray-500">
                Ketik atau paste teks pembelian. Format bebas, contoh:
                <br />
                <code className="bg-gray-100 px-1 rounded text-[11px]">
                  fresh milk 5, 16700
                </code>
                <br />
                <code className="bg-gray-100 px-1 rounded text-[11px]">
                  sirup hazelnut 2 @ 46000, transfer
                </code>
              </p>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={8}
                placeholder={`fresh milk 5, 16700\nsirup hazelnut 2, 46000\nbiji kopi 3, 200000\nbotol 250ml 50\ncreamer 4, 30000`}
                className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>
          ) : (
            <div className="space-y-3">
              {hasUnmatched && (
                <div className="flex items-start gap-2 bg-yellow-50 border border-yellow-200 rounded-xl px-3 py-2 text-xs text-yellow-700">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>
                    Beberapa item ditandai kuning karena bahan tidak ditemukan di database.
                    Item tersebut tidak akan disimpan.
                  </span>
                </div>
              )}

              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-[10px] text-gray-400 uppercase tracking-wider">Supplier</label>
                  <input
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    placeholder="Opsional"
                    className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div className="w-28">
                  <label className="text-[10px] text-gray-400 uppercase tracking-wider">Payment</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="cash">Cash</option>
                    <option value="transfer">Transfer</option>
                  </select>
                </div>
              </div>

              <div className="border border-gray-200 rounded-xl overflow-hidden">
                <div className="bg-gray-50 px-3 py-2 text-[10px] text-gray-500 uppercase tracking-wider flex">
                  <span className="flex-1">Item</span>
                  <span className="w-16 text-center">Qty</span>
                  <span className="w-24 text-right">Harga/pkg</span>
                  <span className="w-24 text-right">Subtotal</span>
                  <span className="w-8" />
                </div>
                {parsedItems.map((item, i) => (
                  <div
                    key={i}
                    className={`flex items-center px-3 py-2 text-xs border-t border-gray-100 ${
                      item.matched
                        ? "bg-white"
                        : "bg-yellow-50"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 flex-1 min-w-0">
                      {!item.matched && (
                        <AlertTriangle className="w-3.5 h-3.5 text-yellow-500 flex-shrink-0" />
                      )}
                      <span className={item.matched ? "text-gray-900" : "text-yellow-700"}>
                        {item.ingredientName}
                      </span>
                    </div>
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) => updateItemQty(i, parseInt(e.target.value) || 1)}
                      className="w-16 text-center border border-gray-200 rounded px-1 py-0.5 text-xs focus:outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      value={item.unitPrice}
                      onChange={(e) => updateItemPrice(i, parseInt(e.target.value) || 0)}
                      className="w-24 text-right border border-gray-200 rounded px-1 py-0.5 text-xs focus:outline-none ml-1"
                    />
                    <span className="w-24 text-right text-gray-600">
                      {(item.subtotal).toLocaleString("id-ID")}
                    </span>
                    <button
                      onClick={() => removeItem(i)}
                      className="w-8 flex justify-center text-gray-400 hover:text-red-500 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {validCount > 0 && (
                  <div className="flex items-center px-3 py-2 bg-gray-50 border-t border-gray-200 text-xs font-medium">
                    <span className="flex-1">Total</span>
                    <span className="text-right">
                      Rp {totalAmount.toLocaleString("id-ID")}
                    </span>
                    <span className="w-8" />
                  </div>
                )}
              </div>

              <button
                onClick={() => setStep("input")}
                className="text-xs text-blue-600 hover:underline"
              >
                ← Edit teks
              </button>
            </div>
          )}
        </div>

        <div className="px-5 py-4 border-t border-gray-100 flex gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 rounded-xl border border-gray-200 text-sm hover:bg-gray-50 transition-colors"
          >
            Batal
          </button>

          {step === "input" ? (
            <button
              onClick={handleParse}
              disabled={!text.trim() || loading}
              className="flex-1 py-2 rounded-xl bg-yellow-500 text-white text-sm font-medium hover:bg-yellow-600 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {loading ? "Parsing..." : "Parse"}
            </button>
          ) : (
            <button
              onClick={handleCreate}
              disabled={creating || validCount === 0}
              className="flex items-center gap-1.5 flex-1 justify-center py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              {creating
                ? "Menyimpan..."
                : `Simpan ${validCount} Item`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
