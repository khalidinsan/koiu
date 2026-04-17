import type { OrderStatus } from "@/types";

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  pending: { label: "Pending", className: "bg-yellow-100 text-yellow-700" },
  confirmed: { label: "Confirmed", className: "bg-blue-100 text-blue-700" },
  preparing: { label: "Preparing", className: "bg-orange-100 text-orange-700" },
  ready: { label: "Ready", className: "bg-green-100 text-green-700" },
  completed: { label: "Completed", className: "bg-gray-100 text-gray-600" },
  cancelled: { label: "Cancelled", className: "bg-red-100 text-red-600" },
};

export default function StatusBadge({ status }: { status: OrderStatus | null }) {
  const cfg = STATUS_CONFIG[status ?? "pending"] ?? STATUS_CONFIG.pending;
  return (
    <span
      className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}
