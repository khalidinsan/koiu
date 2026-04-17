"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import type { Order, OrderStatus } from "@/types";
import {
  Plus,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Bell,
  BellOff,
  Trash2,
  CheckSquare,
  X,
} from "lucide-react";

import OrdersTable from "@/components/admin/orders/OrdersTable";
import OrderDetailModal from "@/components/admin/orders/OrderDetailModal";
import OrderStatusModal from "@/components/admin/orders/OrderStatusModal";
import OrderFormModal from "@/components/admin/orders/OrderFormModal";
import ReceiptModal from "@/components/admin/orders/ReceiptModal";
import RecipeModal from "@/components/admin/orders/RecipeModal";
import AIParseModal from "@/components/admin/orders/AIParseModal";

const STATUS_OPTIONS: { value: "all" | OrderStatus; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "preparing", label: "Preparing" },
  { value: "ready", label: "Ready" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

type ModalType = "detail" | "status" | "form" | "receipt" | null;

interface Toast {
  id: string;
  message: string;
  type: "info" | "success" | "warning";
  undoFn?: () => void;
}

// ─── Audio beep helper ────────────────────────────────────────────────────────
function playBeep() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.4);
  } catch {
    // AudioContext not supported or blocked
  }
}

export default function OrdersPage() {
  const router = useRouter();

  // List state
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [storeName, setStoreName] = useState("KOIU Coffee");

  // Status counts
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});

  // Modal state
  const [modal, setModal] = useState<ModalType>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editOrder, setEditOrder] = useState<Order | null>(null);
  const [showAI, setShowAI] = useState(false);

  // Recipe modal
  const [recipeVariantId, setRecipeVariantId] = useState<string | null>(null);
  const [recipeItemName, setRecipeItemName] = useState("");

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);

  // Live polling
  const [liveMode, setLiveMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("koiu-sound-notif") !== "false";
    }
    return true;
  });
  const latestOrderIdRef = useRef<string | null>(null);
  const pollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<Toast[]>([]);
  const pendingDeletesRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // ─── Toast helpers ──────────────────────────────────────────────────────────
  const addToast = useCallback((toast: Omit<Toast, "id">) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
    return id;
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // ─── Fetch orders ───────────────────────────────────────────────────────────
  const fetchOrders = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const params = new URLSearchParams({
          status: statusFilter,
          search,
          page: String(page),
        });
        const res = await fetch(`/api/admin/orders?${params}`);
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        const data = await res.json();
        const newOrders: Order[] = data.orders ?? [];

        // Live polling: detect new orders
        if (silent && newOrders.length > 0) {
          const latestId = newOrders[0].id;
          if (latestOrderIdRef.current && latestId !== latestOrderIdRef.current) {
            const newCount = newOrders.filter(
              (o) => !latestOrderIdRef.current || o.id > latestOrderIdRef.current
            ).length;
            if (newCount > 0) {
              addToast({
                type: "info",
                message: `${newCount} new order${newCount > 1 ? "s" : ""} arrived`,
              });
              if (soundEnabled && !document.hidden) playBeep();
            }
          }
          latestOrderIdRef.current = latestId;
        } else if (newOrders.length > 0 && !latestOrderIdRef.current) {
          latestOrderIdRef.current = newOrders[0].id;
        }

        setOrders(newOrders);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
      } catch (e) {
        console.error("Fetch orders error:", e);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [statusFilter, search, page, router, addToast, soundEnabled]
  );

  // ─── Fetch status counts ────────────────────────────────────────────────────
  const fetchStatusCounts = useCallback(async () => {
    try {
      const statuses: OrderStatus[] = [
        "pending",
        "confirmed",
        "preparing",
        "ready",
        "completed",
        "cancelled",
      ];
      const results = await Promise.all(
        statuses.map((s) =>
          fetch(`/api/admin/orders?status=${s}&page=1`)
            .then((r) => r.json())
            .then((d) => ({ status: s, count: d.total ?? 0 }))
            .catch(() => ({ status: s, count: 0 }))
        )
      );
      const counts: Record<string, number> = {};
      results.forEach(({ status, count }) => { counts[status] = count; });
      setStatusCounts(counts);
    } catch (e) {
      console.error("Status counts error:", e);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(fetchOrders, search ? 400 : 0);
    return () => clearTimeout(t);
  }, [fetchOrders, search]);

  useEffect(() => {
    fetchStatusCounts();
  }, [fetchStatusCounts]);

  // Live polling interval
  useEffect(() => {
    if (liveMode) {
      pollingIntervalRef.current = setInterval(() => {
        fetchOrders(true);
      }, 30000);
    } else {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    }
    return () => {
      if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
    };
  }, [liveMode, fetchOrders]);

  // Fetch store name for receipt
  useEffect(() => {
    fetch("/api/coffees")
      .then((r) => r.json())
      .then((d) => { if (d.storeName) setStoreName(d.storeName); })
      .catch(() => {});
  }, []);

  // ─── Selection helpers ──────────────────────────────────────────────────────
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (orders.every((o) => selectedIds.has(o.id))) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(orders.map((o) => o.id)));
    }
  };

  // ─── Inline status change (optimistic) ─────────────────────────────────────
  const handleInlineStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    const prev = orders.find((o) => o.id === orderId);
    // Optimistic update
    setOrders((cur) =>
      cur.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    );
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, status: newStatus }),
      });
      if (!res.ok) throw new Error("Failed");
      fetchStatusCounts();
    } catch {
      // Rollback
      if (prev) {
        setOrders((cur) =>
          cur.map((o) => (o.id === orderId ? prev : o))
        );
      }
      addToast({ type: "warning", message: "Failed to update status" });
    }
  };

  // ─── Bulk actions ───────────────────────────────────────────────────────────
  const handleBulkAction = async (action: string) => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setBulkLoading(true);
    try {
      const res = await fetch("/api/admin/orders/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ids }),
      });
      if (res.status === 401) { router.push("/admin/login"); return; }
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setSelectedIds(new Set());
      addToast({ type: "success", message: `${data.affected} orders updated` });
      fetchOrders();
      fetchStatusCounts();
    } catch {
      addToast({ type: "warning", message: "Bulk action failed" });
    } finally {
      setBulkLoading(false);
    }
  };

  // ─── Delete with undo ───────────────────────────────────────────────────────
  const handleDelete = (order: Order) => {
    // Optimistically remove from list
    setOrders((cur) => cur.filter((o) => o.id !== order.id));
    setTotal((t) => t - 1);

    const toastId = addToast({
      type: "warning",
      message: `Order ${order.order_number} deleted`,
      undoFn: () => {
        // Cancel the pending delete
        const timer = pendingDeletesRef.current.get(order.id);
        if (timer) {
          clearTimeout(timer);
          pendingDeletesRef.current.delete(order.id);
        }
        // Restore order in-place
        setOrders((cur) => {
          const restored = [...cur, order].sort(
            (a, b) =>
              new Date(b.created_at ?? 0).getTime() -
              new Date(a.created_at ?? 0).getTime()
          );
          return restored;
        });
        setTotal((t) => t + 1);
        removeToast(toastId);
      },
    });

    const timer = setTimeout(async () => {
      pendingDeletesRef.current.delete(order.id);
      try {
        const res = await fetch(`/api/admin/orders?id=${order.id}`, {
          method: "DELETE",
        });
        if (res.status === 401) { router.push("/admin/login"); return; }
        if (!res.ok) throw new Error("Failed");
        fetchStatusCounts();
      } catch {
        // Restore if actual delete failed
        setOrders((cur) => {
          const restored = [...cur, order].sort(
            (a, b) =>
              new Date(b.created_at ?? 0).getTime() -
              new Date(a.created_at ?? 0).getTime()
          );
          return restored;
        });
        setTotal((t) => t + 1);
        addToast({ type: "warning", message: "Failed to delete order" });
      }
    }, 5000);

    pendingDeletesRef.current.set(order.id, timer);
  };

  // Cleanup pending deletes on unmount
  useEffect(() => {
    return () => {
      pendingDeletesRef.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  const handleStatusFilterChange = (value: "all" | OrderStatus) => {
    setStatusFilter(value);
    setPage(1);
  };

  const closeModal = () => {
    setModal(null);
    setSelectedOrder(null);
  };

  const refresh = () => {
    closeModal();
    setShowForm(false);
    setEditOrder(null);
    setShowAI(false);
    fetchOrders();
    fetchStatusCounts();
  };

  const handleViewRecipe = (variantId: string, name: string) => {
    setRecipeVariantId(variantId);
    setRecipeItemName(name);
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    localStorage.setItem("koiu-sound-notif", String(next));
  };

  return (
    <div className="space-y-4">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Orders</h1>
        <div className="flex items-center gap-2">
          {/* Sound + Live grouped */}
          <div className="flex items-center rounded-xl border border-gray-200 divide-x divide-gray-200 overflow-hidden">
            <button
              onClick={toggleSound}
              title={soundEnabled ? "Sound on" : "Sound off"}
              className="p-2 hover:bg-gray-50 transition-colors"
            >
              {soundEnabled
                ? <Bell className="w-3.5 h-3.5 text-gray-500" />
                : <BellOff className="w-3.5 h-3.5 text-gray-300" />
              }
            </button>
            <button
              onClick={() => setLiveMode((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors ${
                liveMode ? "bg-green-50 text-green-600" : "text-gray-500 hover:bg-gray-50"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full transition-colors ${
                liveMode ? "bg-green-500 animate-pulse" : "bg-gray-300"
              }`} />
              Live
            </button>
          </div>

          <div className="w-px h-5 bg-gray-200" />

          <button
            onClick={() => setShowAI(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Parse AI
          </button>
          <button
            onClick={() => { setEditOrder(null); setShowForm(true); }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New Order
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 p-3 space-y-3">
        {/* Status pills with counts */}
        <div className="flex gap-1.5 flex-wrap">
          {STATUS_OPTIONS.map((opt) => {
            const count = opt.value !== "all" ? (statusCounts[opt.value] ?? 0) : undefined;
            return (
              <button
                key={opt.value}
                onClick={() => handleStatusFilterChange(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 flex items-center gap-1.5 ${
                  statusFilter === opt.value
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                }`}
              >
                {opt.label}
                {count !== undefined && count > 0 && (
                  <span
                    className={`text-[10px] font-bold px-1 min-w-[16px] rounded text-center leading-4 ${
                      statusFilter === opt.value
                        ? "bg-white/20 text-white"
                        : "bg-white text-gray-500 ring-1 ring-gray-200"
                    }`}
                  >
                    {count > 99 ? "99+" : count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {/* Search */}
        <input
          type="text"
          placeholder="Cari nama, HP, nomor order..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Bulk action bar */}
      {selectedIds.size > 0 && (
        <div className="border border-blue-100 bg-blue-50/60 rounded-2xl px-4 py-2.5 flex items-center gap-3 flex-wrap">
          <span className="text-xs font-semibold text-blue-700 shrink-0">{selectedIds.size} dipilih</span>
          <div className="w-px h-4 bg-blue-200 shrink-0" />
          <div className="flex items-center gap-1.5 flex-1 flex-wrap">
            <button
              onClick={() => handleBulkAction("mark_confirmed")}
              disabled={bulkLoading}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white border border-blue-200 text-blue-700 hover:bg-blue-50 transition-colors disabled:opacity-50"
            >
              <CheckSquare className="w-3 h-3" />
              Confirmed
            </button>
            <button
              onClick={() => handleBulkAction("mark_preparing")}
              disabled={bulkLoading}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white border border-orange-200 text-orange-700 hover:bg-orange-50 transition-colors disabled:opacity-50"
            >
              Preparing
            </button>
            <button
              onClick={() => handleBulkAction("delete")}
              disabled={bulkLoading}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white border border-red-200 text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
            >
              <Trash2 className="w-3 h-3" />
              Delete
            </button>
          </div>
          <button
            onClick={() => setSelectedIds(new Set())}
            className="text-gray-300 hover:text-gray-500 transition-colors"
            title="Clear selection"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Total info */}
      <p className="text-xs text-gray-400">
        {total} order ditemukan
      </p>

      {/* Table */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400 text-sm animate-pulse">
          Loading...
        </div>
      ) : (
        <OrdersTable
          orders={orders}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
          onDetail={(o) => { setSelectedOrder(o); setModal("detail"); }}
          onEdit={(o) => { setEditOrder(o); setShowForm(true); }}
          onStatus={(o) => { setSelectedOrder(o); setModal("status"); }}
          onReceipt={(o) => { setSelectedOrder(o); setModal("receipt"); }}
          onDelete={handleDelete}
          onInlineStatusChange={handleInlineStatusChange}
        />
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-gray-500">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-40 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Prev
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-40 transition-colors"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Modals */}
      {modal === "detail" && selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={closeModal}
          onViewRecipe={handleViewRecipe}
        />
      )}

      {modal === "status" && selectedOrder && (
        <OrderStatusModal
          order={selectedOrder}
          onClose={closeModal}
          onSuccess={refresh}
        />
      )}

      {modal === "receipt" && selectedOrder && (
        <ReceiptModal
          order={selectedOrder}
          storeName={storeName}
          onClose={closeModal}
        />
      )}

      {showForm && (
        <OrderFormModal
          order={editOrder}
          onClose={() => { setShowForm(false); setEditOrder(null); }}
          onSuccess={refresh}
        />
      )}

      {showAI && (
        <AIParseModal
          onClose={() => setShowAI(false)}
          onSuccess={refresh}
        />
      )}

      {recipeVariantId && (
        <RecipeModal
          variantId={recipeVariantId}
          itemName={recipeItemName}
          onClose={() => { setRecipeVariantId(null); setRecipeItemName(""); }}
        />
      )}

      {/* Toast notifications */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 items-end pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-sm font-medium pointer-events-auto w-80 ${
              toast.type === "success"
                ? "bg-green-600 text-white"
                : toast.type === "warning"
                ? "bg-orange-500 text-white"
                : "bg-gray-800 text-white"
            }`}
          >
            <span className="flex-1">{toast.message}</span>
            {toast.undoFn && (
              <button
                onClick={toast.undoFn}
                className="text-white/80 hover:text-white font-bold underline text-xs transition-colors"
              >
                Undo
              </button>
            )}
            <button
              onClick={() => removeToast(toast.id)}
              className="text-white/60 hover:text-white transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

