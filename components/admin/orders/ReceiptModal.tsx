"use client";

import { useRef, useState, useEffect } from "react";
import type { Order } from "@/types";
import { formatPrice, formatDate } from "@/lib/utils";
import { X, Printer, ImageIcon, FileText } from "lucide-react";

interface ReceiptModalProps {
  order: Order;
  storeName: string;
  onClose: () => void;
}

export default function ReceiptModal({
  order,
  storeName,
  onClose,
}: ReceiptModalProps) {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState<"png" | "pdf" | null>(null);

  // Inject print styles once
  useEffect(() => {
    const id = "receipt-print-style";
    if (!document.getElementById(id)) {
      const style = document.createElement("style");
      style.id = id;
      style.textContent = `
        @media print {
          body > * { display: none !important; }
          #receipt-print-target { display: block !important; }
        }
      `;
      document.head.appendChild(style);
    }
  }, []);

  const handlePrint = () => {
    const el = receiptRef.current;
    if (!el) return;

    // Clone receipt into a dedicated print target
    let target = document.getElementById("receipt-print-target");
    if (!target) {
      target = document.createElement("div");
      target.id = "receipt-print-target";
      target.style.display = "none";
      document.body.appendChild(target);
    }
    target.innerHTML = el.outerHTML;
    window.print();
  };

  const handleDownloadPng = async () => {
    if (!receiptRef.current) return;
    setExporting("png");
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(receiptRef.current, { scale: 2 });
      const link = document.createElement("a");
      link.download = `receipt-${order.order_number}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (e) {
      console.error("PNG export error:", e);
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!receiptRef.current) return;
    setExporting("pdf");
    try {
      const html2canvas = (await import("html2canvas")).default;
      const { jsPDF } = await import("jspdf");

      const canvas = await html2canvas(receiptRef.current, { scale: 2 });
      const imgData = canvas.toDataURL("image/png");

      const pxToMm = 0.2645833;
      const widthMm = 80;
      const heightMm = canvas.height * pxToMm * (widthMm / (canvas.width * pxToMm));

      const pdf = new jsPDF({ unit: "mm", format: [widthMm, heightMm] });
      pdf.addImage(imgData, "PNG", 0, 0, widthMm, heightMm);
      pdf.save(`receipt-${order.order_number}.pdf`);
    } catch (e) {
      console.error("PDF export error:", e);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 flex-shrink-0">
          <h2 className="font-semibold text-sm">Receipt</h2>
          <div className="flex items-center gap-1">
            <button
              title="Print"
              onClick={handlePrint}
              className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              title="Download PNG"
              onClick={handleDownloadPng}
              disabled={!!exporting}
              className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
            >
              <ImageIcon className="w-4 h-4" />
            </button>
            <button
              title="Download PDF"
              onClick={handleDownloadPdf}
              disabled={!!exporting}
              className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
            >
              <FileText className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Receipt content */}
        <div className="overflow-y-auto p-4 flex-1">
          {exporting && (
            <p className="text-xs text-center text-gray-400 mb-3">
              Exporting {exporting}...
            </p>
          )}

          <div
            ref={receiptRef}
            className="bg-white font-mono text-xs"
            style={{ width: "100%", maxWidth: 302 }}
          >
            {/* Header */}
            <div className="text-center py-2 border-b border-dashed border-gray-300">
              <p className="font-bold text-base">{storeName}</p>
              <p className="text-gray-500 text-[10px] mt-0.5">Struk Pembelian</p>
            </div>

            {/* Order info */}
            <div className="py-2 border-b border-dashed border-gray-300 space-y-0.5">
              <Row label="No. Order" value={order.order_number} />
              <Row
                label="Tanggal"
                value={order.created_at ? formatDate(order.created_at) : "—"}
              />
              <Row label="Pelanggan" value={order.customer_name} />
              <Row label="HP" value={order.customer_phone} />
            </div>

            {/* Items */}
            <div className="py-2 border-b border-dashed border-gray-300">
              {(order.order_items ?? []).map((item) => (
                <div key={item.id} className="mb-1">
                  <p className="font-medium">
                    {item.coffee_name} {item.variant_size}
                  </p>
                  <div className="flex justify-between pl-2">
                    <span className="text-gray-500">
                      {item.quantity} x {formatPrice(item.price)}
                    </span>
                    <span>{formatPrice(item.subtotal)}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Fees */}
            {(order.order_additional_fees ?? []).length > 0 && (
              <div className="py-2 border-b border-dashed border-gray-300 space-y-0.5">
                {order.order_additional_fees!.map((fee) => (
                  <Row
                    key={fee.id}
                    label={fee.fee_name}
                    value={formatPrice(fee.fee_amount)}
                  />
                ))}
              </div>
            )}

            {/* Total */}
            <div className="py-2 border-b border-dashed border-gray-300">
              <div className="flex justify-between font-bold">
                <span>TOTAL</span>
                <span>{formatPrice(order.total_amount)}</span>
              </div>
            </div>

            {/* Footer */}
            <div className="py-2 space-y-0.5">
              <Row
                label="Pembayaran"
                value={(order.payment_method ?? "—").toUpperCase()}
              />
              <Row label="Status" value={(order.status ?? "—").toUpperCase()} />
              {order.pickup_time && (
                <Row label="Pickup" value={formatDate(order.pickup_time)} />
              )}
            </div>

            <div className="text-center py-2 text-[10px] text-gray-400 border-t border-dashed border-gray-300">
              Terima kasih sudah memesan!
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-500">{label}</span>
      <span className="text-right ml-2">{value}</span>
    </div>
  );
}
