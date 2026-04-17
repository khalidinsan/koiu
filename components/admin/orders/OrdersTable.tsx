"use client";

import { useState, useRef, useEffect } from "react";
import type { Order, OrderStatus } from "@/types";
import { formatPrice, formatDate } from "@/lib/utils";
import { Eye, Edit2, Printer, Trash2, ChevronDown } from "lucide-react";
import StatusBadge from "./StatusBadge";

const STATUS_OPTIONS: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
];

interface OrdersTableProps {
  orders: Order[];
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onDetail: (order: Order) => void;
  onEdit: (order: Order) => void;
  onStatus: (order: Order) => void;
  onReceipt: (order: Order) => void;
  onDelete: (order: Order) => void;
  onInlineStatusChange: (orderId: string, newStatus: OrderStatus) => void;
}

export default function OrdersTable({
  orders,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onDetail,
  onEdit,
  onStatus,
  onReceipt,
  onDelete,
  onInlineStatusChange,
}: OrdersTableProps) {
  if (orders.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center text-gray-400 text-sm">
        No orders found
      </div>
    );
  }

  const allSelected = orders.length > 0 && orders.every((o) => selectedIds.has(o.id));

  return (
    <>
      {/* Desktop Table */}
      <div className="hidden md:block bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={onToggleSelectAll}
                    className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Order</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Customer</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Status</th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Total</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Payment</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr
                  key={order.id}
                  className={`border-b border-gray-50 last:border-0 transition-colors ${
                    selectedIds.has(order.id) ? "bg-blue-50/40" : "hover:bg-gray-50/50"
                  }`}
                >
                  <td className="px-4 py-3.5">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(order.id)}
                      onChange={() => onToggleSelect(order.id)}
                      className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer"
                    />
                  </td>
                  <td className="px-4 py-3.5">
                    <button onClick={() => onDetail(order)} className="text-left group">
                      <p className="text-[13px] font-semibold text-blue-600 group-hover:text-blue-700 transition-colors">{order.order_number}</p>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {order.created_at ? formatDate(order.created_at) : "—"}
                      </p>
                    </button>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-[13px] font-medium text-gray-800">{order.customer_name}</p>
                    <p className="text-[11px] text-gray-400">{order.customer_phone}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <InlineStatusDropdown order={order} onChange={onInlineStatusChange} />
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <span className="text-[13px] font-semibold text-gray-800">{formatPrice(order.total_amount)}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`text-[11px] capitalize px-2 py-0.5 rounded-md font-medium ${
                      order.payment_method === "transfer"
                        ? "bg-violet-50 text-violet-600"
                        : order.payment_method === "cash"
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-gray-100 text-gray-400"
                    }`}>
                      {order.payment_method ?? "—"}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-0.5">
                      <ActionBtn icon={<Eye className="w-3.5 h-3.5" />} title="Detail" onClick={() => onDetail(order)} color="blue" />
                      <ActionBtn icon={<Edit2 className="w-3.5 h-3.5" />} title="Edit" onClick={() => onEdit(order)} color="gray" disabled={order.status === "completed"} />
                      <ActionBtn icon={<Printer className="w-3.5 h-3.5" />} title="Receipt" onClick={() => onReceipt(order)} color="purple" />
                      <ActionBtn icon={<Trash2 className="w-3.5 h-3.5" />} title="Delete" onClick={() => onDelete(order)} color="red" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-2">
        {orders.map((order) => (
          <div
            key={order.id}
            className={`bg-white rounded-2xl border transition-colors ${
              selectedIds.has(order.id) ? "border-blue-200 bg-blue-50/20" : "border-gray-100"
            }`}
          >
            <div className="p-3.5">
              <div className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={selectedIds.has(order.id)}
                  onChange={() => onToggleSelect(order.id)}
                  className="w-4 h-4 rounded accent-blue-600 cursor-pointer mt-0.5 flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <button
                      onClick={() => onDetail(order)}
                      className="text-[13px] font-semibold text-blue-600 hover:text-blue-700 transition-colors truncate"
                    >
                      {order.order_number}
                    </button>
                    <InlineStatusDropdown order={order} onChange={onInlineStatusChange} />
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-[13px] font-medium text-gray-800 leading-tight">{order.customer_name}</p>
                      <p className="text-[11px] text-gray-400">{order.customer_phone}</p>
                    </div>
                    <div className="text-right shrink-0 ml-2">
                      <p className="text-[13px] font-semibold text-gray-800">{formatPrice(order.total_amount)}</p>
                      <p className="text-[11px] text-gray-400">
                        {order.created_at ? formatDate(order.created_at) : "—"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-gray-50">
                <MobileBtn onClick={() => onDetail(order)} label="Detail" color="blue" />
                <MobileBtn onClick={() => onStatus(order)} label="Notes" color="gray" />
                <MobileBtn onClick={() => onReceipt(order)} label="Struk" color="purple" />
                <button
                  onClick={() => onDelete(order)}
                  className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// ─── Inline Status Dropdown ──────────────────────────────────────────────────

function InlineStatusDropdown({
  order,
  onChange,
}: {
  order: Order;
  onChange: (orderId: string, newStatus: OrderStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1 group"
        title="Click to change status"
      >
        <StatusBadge status={order.status} />
        <ChevronDown className={`w-3 h-3 text-gray-300 group-hover:text-gray-500 transition-all duration-150 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1 w-36 bg-white border border-gray-100 rounded-xl shadow-md z-20 py-1 overflow-hidden">
          {STATUS_OPTIONS.map((s) => (
            <button
              key={s}
              onClick={() => {
                setOpen(false);
                if (s !== order.status) onChange(order.id, s);
              }}
              className={`w-full text-left px-3 py-1.5 text-xs transition-colors capitalize flex items-center gap-2 ${
                s === order.status ? "font-semibold text-blue-600 bg-blue-50/60" : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              {s === order.status && <span className="w-1 h-1 rounded-full bg-blue-500 shrink-0" />}
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Reusable Buttons ────────────────────────────────────────────────────────

function MobileBtn({
  onClick,
  label,
  color,
}: {
  onClick: () => void;
  label: string;
  color: "blue" | "gray" | "purple";
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-600 hover:bg-blue-100",
    gray: "bg-gray-100 text-gray-600 hover:bg-gray-200",
    purple: "bg-purple-50 text-purple-600 hover:bg-purple-100",
  };
  return (
    <button
      onClick={onClick}
      className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${colors[color]}`}
    >
      {label}
    </button>
  );
}

function ActionBtn({
  icon,
  title,
  onClick,
  color,
  disabled,
}: {
  icon: React.ReactNode;
  title: string;
  onClick: () => void;
  color: "blue" | "gray" | "purple" | "red";
  disabled?: boolean;
}) {
  const colors = {
    blue: "hover:bg-blue-50 hover:text-blue-600",
    gray: "hover:bg-gray-100 hover:text-gray-700",
    purple: "hover:bg-purple-50 hover:text-purple-600",
    red: "hover:bg-red-50 hover:text-red-500",
  };

  return (
    <button
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`p-1.5 rounded-lg text-gray-300 transition-all duration-150 ${
        disabled ? "opacity-30 cursor-not-allowed" : colors[color]
      }`}
    >
      {icon}
    </button>
  );
}
