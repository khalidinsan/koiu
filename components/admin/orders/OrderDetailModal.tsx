import type { Order } from "@/types";
import { formatPrice, formatDate } from "@/lib/utils";
import { X, ChefHat } from "lucide-react";
import StatusBadge from "./StatusBadge";

interface OrderDetailModalProps {
  order: Order;
  onClose: () => void;
  onViewRecipe: (variantId: string, itemName: string) => void;
}

export default function OrderDetailModal({
  order,
  onClose,
  onViewRecipe,
}: OrderDetailModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="font-semibold text-base">Order Detail</h2>
            <p className="text-xs text-blue-600 font-medium">{order.order_number}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-5 space-y-5 flex-1">
          {/* Status & Time */}
          <div className="flex items-center justify-between">
            <StatusBadge status={order.status} />
            <span className="text-xs text-gray-400">
              {order.created_at ? formatDate(order.created_at) : "—"}
            </span>
          </div>

          {/* Customer info */}
          <section>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Customer
            </h3>
            <div className="bg-gray-50 rounded-xl p-3 space-y-1 text-sm">
              <p>
                <span className="text-gray-500">Name: </span>
                <span className="font-medium">{order.customer_name}</span>
              </p>
              <p>
                <span className="text-gray-500">Phone: </span>
                {order.customer_phone}
              </p>
              {order.customer_notes && (
                <p>
                  <span className="text-gray-500">Notes: </span>
                  {order.customer_notes}
                </p>
              )}
            </div>
          </section>

          {/* Items */}
          <section>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Items
            </h3>
            <div className="space-y-2">
              {(order.order_items ?? []).map((item) => (
                <div
                  key={item.id}
                  className="bg-gray-50 rounded-xl p-3"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">
                        {item.coffee_name}{" "}
                        <span className="text-blue-600">{item.variant_size}</span>
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {formatPrice(item.price)} × {item.quantity} ={" "}
                        <span className="font-medium text-gray-700">
                          {formatPrice(item.subtotal)}
                        </span>
                      </p>
                      {item.item_notes && (
                        <p className="text-xs italic text-gray-500 mt-0.5">
                          "{item.item_notes}"
                        </p>
                      )}
                    </div>
                    {item.variant_id && (
                      <button
                        onClick={() =>
                          onViewRecipe(
                            item.variant_id!,
                            `${item.coffee_name} ${item.variant_size}`
                          )
                        }
                        className="ml-2 flex items-center gap-1 text-xs text-purple-600 hover:bg-purple-50 px-2 py-1 rounded-lg transition-colors flex-shrink-0"
                      >
                        <ChefHat className="w-3 h-3" />
                        Resep
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Fees */}
          {(order.order_additional_fees ?? []).length > 0 && (
            <section>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Additional Fees
              </h3>
              <div className="space-y-1">
                {order.order_additional_fees!.map((fee) => (
                  <div key={fee.id} className="flex justify-between text-sm">
                    <span className="text-gray-600">{fee.fee_name}</span>
                    <span>{formatPrice(fee.fee_amount)}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Total & Payment */}
          <section className="border-t border-gray-100 pt-4">
            <div className="flex justify-between items-center">
              <span className="font-semibold">Total</span>
              <span className="font-bold text-lg text-blue-600">
                {formatPrice(order.total_amount)}
              </span>
            </div>
            <div className="flex justify-between text-sm text-gray-500 mt-1">
              <span>Payment</span>
              <span className="capitalize">{order.payment_method ?? "—"}</span>
            </div>
            {order.pickup_time && (
              <div className="flex justify-between text-sm text-gray-500 mt-1">
                <span>Pickup</span>
                <span>{formatDate(order.pickup_time)}</span>
              </div>
            )}
          </section>
        </div>

        <div className="px-5 py-4 border-t border-gray-100">
          <button
            onClick={onClose}
            className="w-full py-2 rounded-xl border border-gray-200 text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
