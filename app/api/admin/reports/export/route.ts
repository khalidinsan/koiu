import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase-server";

export async function POST(request: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { startDate, endDate } = body;

    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: "startDate and endDate required" },
        { status: 400 }
      );
    }

    const supabase = await createServiceClient();

    // Fetch completed orders in date range with items
    const { data: orders, error: ordersErr } = await supabase
      .from("orders")
      .select("id, order_number, customer_name, customer_phone, total_amount, status, payment_method, customer_notes, created_at, order_items(coffee_name, variant_size, quantity, price, subtotal, item_notes)")
      .gte("created_at", `${startDate}T00:00:00`)
      .lte("created_at", `${endDate}T23:59:59`)
      .order("created_at");

    if (ordersErr) {
      console.error("Export orders error:", ordersErr);
      return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
    }

    // Build CSV
    const headers = [
      "order_id",
      "order_number",
      "order_date",
      "customer_name",
      "customer_phone",
      "product_name",
      "variant_size",
      "quantity",
      "unit_price",
      "subtotal",
      "order_total",
      "payment_method",
      "status",
      "notes",
    ];

    const rows: string[][] = [];
    for (const order of orders ?? []) {
      const items = order.order_items ?? [];
      if (items.length === 0) {
        rows.push([
          order.id,
          order.order_number,
          new Date(order.created_at).toISOString(),
          order.customer_name,
          order.customer_phone,
          "",
          "",
          "",
          "",
          "",
          String(order.total_amount || 0),
          order.payment_method || "",
          order.status || "",
          order.customer_notes || "",
        ]);
      } else {
        for (const item of items) {
          rows.push([
            order.id,
            order.order_number,
            new Date(order.created_at).toISOString(),
            order.customer_name,
            order.customer_phone,
            item.coffee_name,
            item.variant_size,
            String(item.quantity),
            String(item.price),
            String(item.subtotal),
            String(order.total_amount || 0),
            order.payment_method || "",
            order.status || "",
            item.item_notes || order.customer_notes || "",
          ]);
        }
      }
    }

    const escapeCsv = (val: string) => {
      if (val.includes(",") || val.includes('"') || val.includes("\n")) {
        return `"${val.replace(/"/g, '""')}"`;
      }
      return val;
    };

    const csv = [
      headers.join(","),
      ...rows.map((row) => row.map(escapeCsv).join(",")),
    ].join("\n");

    const filename = `sales-report-${startDate}-to-${endDate}.csv`;

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Export error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
