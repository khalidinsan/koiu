import { useState } from "react";
import { X, Sparkles, AlertTriangle, Plus } from "lucide-react";

interface ParsedItem {
  variantId: string | null;
  coffeeId: number | null;
  productName: string;
  size: string;
  price: number;
  quantity: number;
  matched: boolean;
}

interface ParsedOrder {
  customerName: string;
  status?: string;
  paymentMethod?: string;
  items: ParsedItem[];
}

interface AIParseModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function AIParseModal({ onClose, onSuccess }: AIParseModalProps) {
  const [text, setText] = useState("");
  const [step, setStep] = useState<"input" | "preview">("input");
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [parsedOrders, setParsedOrders] = useState<ParsedOrder[]>([]);

  const handleParse = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/orders/parse", {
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
      setParsedOrders(data.orders ?? []);
      setStep("preview");
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAll = async () => {
    const validOrders = parsedOrders.filter((o) =>
      o.items.some((i) => i.matched && i.variantId)
    );

    if (validOrders.length === 0) {
      setError("No valid orders to create");
      return;
    }

    setCreating(true);
    setError("");

    try {
      const results = await Promise.allSettled(
        validOrders.map(async (order) => {
          const res = await fetch("/api/admin/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              customerName: order.customerName || "Unassigned",
              customerPhone: "—",
              status: order.status || "pending",
              paymentMethod: order.paymentMethod || "cash",
              items: order.items
                .filter((i) => i.matched && i.variantId)
                .map((i) => ({
                  coffeeId: i.coffeeId,
                  variantId: i.variantId,
                  coffeeName: i.productName,
                  variantSize: i.size,
                  price: i.price,
                  quantity: i.quantity,
                })),
              fees: [],
            }),
          });
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.error || `HTTP ${res.status}`);
          }
          return res.json();
        })
      );

      const failures = results.filter((r) => r.status === "rejected");
      if (failures.length > 0) {
        const reasons = failures
          .map((r) => (r as PromiseRejectedResult).reason?.message)
          .filter(Boolean)
          .join(", ");
        setError(`${failures.length} order(s) failed: ${reasons}`);
        if (failures.length < validOrders.length) onSuccess();
      } else {
        onSuccess();
      }
    } catch {
      setError("Network error");
    } finally {
      setCreating(false);
    }
  };

  const removeOrder = (index: number) => {
    setParsedOrders((prev) => prev.filter((_, i) => i !== index));
  };

  const updateCustomerName = (index: number, name: string) => {
    setParsedOrders((prev) =>
      prev.map((o, i) => (i === index ? { ...o, customerName: name } : o))
    );
  };

  const updateItemQty = (orderIndex: number, itemIndex: number, qty: number) => {
    setParsedOrders((prev) =>
      prev.map((o, i) =>
        i !== orderIndex
          ? o
          : {
              ...o,
              items: o.items.map((item, j) =>
                j === itemIndex ? { ...item, quantity: qty } : item
              ),
            }
      )
    );
  };

  const hasUnmatched = parsedOrders.some((o) => o.items.some((i) => !i.matched));
  const validCount = parsedOrders.filter((o) =>
    o.items.some((i) => i.matched && i.variantId)
  ).length;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-xl max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-yellow-500" />
            <h2 className="font-semibold">Parse Order with AI</h2>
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
                Ketik atau paste teks order. Format bebas, contoh:
                <br />
                <code className="bg-gray-100 px-1 rounded text-[11px]">
                  palm sugar 1 liter, Teh Euis
                </code>
                <br />
                <code className="bg-gray-100 px-1 rounded text-[11px]">
                  hazelnut 250ml, Rifky, confirmed, transfer
                </code>
              </p>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={8}
                placeholder={`palm sugar 1 liter, Teh Euis\nhazelnut 1L 2 (Rifky, Bu Kiki)\nkaramel 250ml, Ahmad, ready, transfer\nlatte 250ml 1`}
                className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>
          ) : (
            <div className="space-y-3">
              {hasUnmatched && (
                <div className="flex items-start gap-2 bg-yellow-50 border border-yellow-200 rounded-xl px-3 py-2 text-xs text-yellow-700">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>
                    Beberapa item ditandai kuning karena produk/varian tidak ditemukan di database.
                    Item tersebut tidak akan dibuat.
                  </span>
                </div>
              )}

              {parsedOrders.map((order, oi) => (
                <div
                  key={oi}
                  className="border border-gray-200 rounded-xl overflow-hidden"
                >
                  <div className="flex items-center justify-between bg-gray-50 px-3 py-2 gap-2">
                    <input
                      value={order.customerName}
                      onChange={(e) => updateCustomerName(oi, e.target.value)}
                      className="text-sm font-medium bg-transparent focus:outline-none focus:underline flex-1 min-w-0"
                    />
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {order.status && order.status !== "pending" && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 capitalize">
                          {order.status}
                        </span>
                      )}
                      {order.paymentMethod && order.paymentMethod !== "cash" && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 capitalize">
                          {order.paymentMethod}
                        </span>
                      )}
                      <button
                        onClick={() => removeOrder(oi)}
                        className="text-gray-400 hover:text-red-500 p-1 rounded transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="p-3 space-y-1.5">
                    {order.items.map((item, ii) => (
                      <div
                        key={ii}
                        className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
                          item.matched
                            ? "bg-green-50"
                            : "bg-yellow-50 border border-yellow-200"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 flex-1 min-w-0">
                          {!item.matched && (
                            <AlertTriangle className="w-3.5 h-3.5 text-yellow-500 flex-shrink-0" />
                          )}
                          <span className={item.matched ? "text-green-700" : "text-yellow-700"}>
                            {item.productName} {item.size}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 ml-2">
                          <span className="text-gray-400">×</span>
                          <input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) =>
                              updateItemQty(oi, ii, parseInt(e.target.value) || 1)
                            }
                            className="w-10 text-center border border-gray-200 rounded px-1 py-0.5 text-xs focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              <button
                onClick={() => setStep("input")}
                className="text-xs text-blue-600 hover:underline"
              >
                ← Edit teks
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-100 flex gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 rounded-xl border border-gray-200 text-sm hover:bg-gray-50 transition-colors"
          >
            Cancel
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
              onClick={handleCreateAll}
              disabled={creating || validCount === 0}
              className="flex items-center gap-1.5 flex-1 justify-center py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              {creating
                ? "Creating..."
                : `Create ${validCount} Order${validCount !== 1 ? "s" : ""}`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
